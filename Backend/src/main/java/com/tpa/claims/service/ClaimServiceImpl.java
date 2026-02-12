package com.tpa.claims.service;

import com.tpa.claims.carrier.CarrierSubmissionService;
import com.tpa.claims.dto.ClaimRequest;
import com.tpa.claims.dto.ClaimResponse;
import com.tpa.claims.dto.TpaCallbackRequest;
import com.tpa.claims.model.Claim;
import com.tpa.claims.model.Document;
import com.tpa.claims.model.Policy;
import com.tpa.claims.model.RuleResult;
import com.tpa.claims.processing.PythonIntegrationService;
import com.tpa.claims.repository.AuditLogRepository;
import com.tpa.claims.repository.ClaimRepository;
import com.tpa.claims.repository.DocumentRepository;
import com.tpa.claims.rules.RuleEngineService;
import com.tpa.claims.storage.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
// import org.springframework.scheduling.annotation.Async; // Requires @EnableAsync in main app
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Base64;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import com.tpa.claims.dto.PaginatedResponse;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ClaimServiceImpl implements ClaimService {

    private final ClaimRepository claimRepository;
    private final DocumentRepository documentRepository;
    private final AuditLogRepository auditLogRepository;
    private final PolicyValidationService policyValidationService;
    private final RuleEngineService ruleEngineService;
    private final StorageService storageService;
    private final CarrierSubmissionService carrierSubmissionService;
    private final PdfExportService pdfExportService;
    private final PythonIntegrationService pythonIntegrationService;

    // ==============================
    // CREATE CLAIM (TRIGGER FLOW)
    // ==============================
    @Override
    @Transactional
    public ClaimResponse createClaim(ClaimRequest request) {

        log.info("Creating claim for submission: {}", request.getSubmissionId());

        // 1. Create base claim (Status: PENDING)
        Claim claim = Claim.builder()
                .claimId("CLM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .submissionId(request.getSubmissionId())
                .policy(null) // Unknown until OCR
                .patientName("PENDING_OCR")
                .status(Claim.ClaimStatus.PENDING)
                .build();

        claim = claimRepository.save(claim);

        // 2. Save uploaded documents
        if (request.getDocuments() != null) {
            for (ClaimRequest.DocumentDto docDto : request.getDocuments()) {

                byte[] content = Base64.getDecoder().decode(docDto.getBase64Content());
                String path = storageService.store(
                        content,
                        docDto.getFilename(),
                        "claims/" + claim.getClaimId());

                Document document = Document.builder()
                        .claim(claim)
                        .submissionId(request.getSubmissionId())
                        .documentType(docDto.getType())
                        .originalFilename(docDto.getFilename())
                        .storagePath(path)
                        .processingStatus(Document.ProcessingStatus.PENDING)
                        .build();

                documentRepository.save(document);
            }
        }

        // 3. Audit log
        createAuditLog(claim, "CLAIM_CREATED", "Claim submitted. Starting processing workflow.");

        // 4. Trigger Processing (Synchronous for now to ensure consistency, can be
        // @Async)
        processClaim(claim.getId());

        // 5. Refetch to get updated status/data
        return mapToResponse(claimRepository.findById(claim.getId()).orElse(claim));
    }

    // ==============================
    // CORE PROCESSING LOGIC
    // ==============================
    // @Async // Uncomment if async processing is preferred
    @Transactional
    public void processClaim(Long claimId) {
        Claim claim = claimRepository.findById(claimId).orElseThrow();
        log.info("Processing workflow started for Claim: {}", claim.getClaimId());

        try {
            claim.setStatus(Claim.ClaimStatus.PROCESSING);

            // A. OCR Extraction
            Map<String, Object> extractedData = pythonIntegrationService.extractData(claim);
            log.info("OCR Data extracted: {}", extractedData);

            // B. Map Data to Claim
            if (extractedData != null && !extractedData.isEmpty()) {
                if (extractedData.containsKey("patient_name")) {
                    claim.setPatientName((String) extractedData.get("patient_name"));
                }
                // Support consistent mapping
                if (extractedData.containsKey("bill_amount")) {
                    Object amt = extractedData.get("bill_amount");
                    claim.setBillAmount(new BigDecimal(amt.toString()));
                } else if (extractedData.containsKey("final_bill_amount")) {
                    Object amt = extractedData.get("final_bill_amount");
                    claim.setBillAmount(new BigDecimal(amt.toString()));
                }
                if (extractedData.containsKey("claimed_amount")) {
                    Object amt = extractedData.get("claimed_amount");
                    claim.setClaimedAmount(new BigDecimal(amt.toString()));
                }
            }

            // C. Resolve Policy
            String policyNumber = (String) extractedData.get("policy_number");
            if (policyNumber != null) {
                try {
                    Policy policy = policyValidationService.validatePolicy(policyNumber);
                    claim.setPolicy(policy);
                } catch (Exception e) {
                    log.warn("Policy validation failed: {}", e.getMessage());
                    claim.setManualReviewReason("Policy validation failed: " + e.getMessage());
                    // Fallback to manual review, don't stop entirely if we want to save OCR data
                }
            } else {
                claim.setManualReviewReason("OCR failed to extract Policy Number");
            }

            // D. Rules Engine
            if (claim.getPolicy() != null) {
                List<RuleResult> ruleResults = ruleEngineService.executeRules(claim);
                boolean hasViolations = ruleResults.stream().anyMatch(RuleResult::isViolated);

                if (hasViolations) {
                    claim.setStatus(Claim.ClaimStatus.MANUAL_REVIEW);
                    // Reason is set in rule results, but we can summarize
                    claim.setManualReviewReason("Rule violations detected");
                } else {
                    claim.setStatus(Claim.ClaimStatus.APPROVED);
                    claim.setRecommendedPayableAmount(claim.getClaimedAmount());

                    // E. Carrier Submission
                    carrierSubmissionService.submitToCarrier(claim);
                }
            } else {
                claim.setStatus(Claim.ClaimStatus.MANUAL_REVIEW);
            }

            createAuditLog(claim, "PROCESSING_COMPLETED", "Workflow finished. Status: " + claim.getStatus());

        } catch (Exception e) {
            log.error("Processing failed for claim {}", claim.getClaimId(), e);
            claim.setStatus(Claim.ClaimStatus.MANUAL_REVIEW); // Or FAILED
            claim.setManualReviewReason("System Error: " + e.getMessage());
        }

        claimRepository.save(claim);
    }

    // ==============================
    // FETCH ALL CLAIMS
    // ==============================
    @Override
    public List<ClaimResponse> getAllClaims() {
        return claimRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ==============================
    // PAGINATED CLAIMS
    // ==============================
    @Override
    public PaginatedResponse<ClaimResponse> getClaims(int page, int size, String status, String searchTerm) {
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by("createdAt").descending());
        Page<Claim> claimPage;

        if (searchTerm != null && !searchTerm.isEmpty()) {
            claimPage = claimRepository.searchByClaim(searchTerm, searchTerm, pageable);
        } else if (status != null && !status.equalsIgnoreCase("All")) {
            String statusEnum = status.toUpperCase().replace(" ", "_");
            if (statusEnum.equals("NEEDS_MANUAL_REVIEW")) {
                statusEnum = "MANUAL_REVIEW";
            }
            try {
                claimPage = claimRepository.findByStatus(Claim.ClaimStatus.valueOf(statusEnum), pageable);
            } catch (IllegalArgumentException e) {
                claimPage = claimRepository.findAll(pageable);
            }
        } else {
            claimPage = claimRepository.findAll(pageable);
        }

        List<ClaimResponse> data = claimPage.getContent().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return PaginatedResponse.<ClaimResponse>builder()
                .data(data)
                .total(claimPage.getTotalElements())
                .page(page)
                .size(size)
                .build();
    }

    // ==============================
    // GET BY ID
    // ==============================
    @Override
    public ClaimResponse getClaimById(Long id) {
        Claim claim = claimRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Claim not found: " + id));
        return mapToResponse(claim);
    }

    // ==============================
    // EXPORT PDF
    // ==============================
    @Override
    public byte[] exportClaim(Long id) {
        Claim claim = claimRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Claim not found: " + id));
        return pdfExportService.generateClaimReport(claim);
    }

    // ==============================
    // CARRIER CALLBACK
    // ==============================
    @Override
    @Transactional
    public void processCarrierCallback(TpaCallbackRequest request) {
        log.info("Processing callback for submission: {}", request.getSubmissionId());
        Claim claim = claimRepository.findBySubmissionId(request.getSubmissionId())
                .orElseThrow(() -> new RuntimeException("Claim not found: " + request.getSubmissionId()));

        claim.setCarrierReferenceId(request.getCarrierReferenceId());
        claim.setCarrierDecision(request.getDecision());
        claim.setCarrierDecisionDate(request.getDecisionDate());

        if ("APPROVED".equalsIgnoreCase(request.getDecision())) {
            claim.setStatus(Claim.ClaimStatus.APPROVED);
            claim.setRecommendedPayableAmount(request.getApprovedAmount());
        } else {
            claim.setStatus(Claim.ClaimStatus.REJECTED);
            claim.setRejectionReason(request.getReason());
        }

        claimRepository.save(claim);
        createAuditLog(claim, "CARRIER_CALLBACK", "Carrier decision: " + request.getDecision());
    }

    // ==============================
    // HELPER METHODS
    // ==============================
    private void createAuditLog(Claim claim, String action, String message) {
        com.tpa.claims.model.AuditLog logEntry = com.tpa.claims.model.AuditLog.builder()
                .claim(claim)
                .action(action)
                .actionType("SYSTEM")
                .newValue(message)
                .build();
        auditLogRepository.save(logEntry);
    }

    private ClaimResponse mapToResponse(Claim claim) {
        return ClaimResponse.builder()
                .id(claim.getId())
                .claimId(claim.getClaimId())
                .submissionId(claim.getSubmissionId())
                .policyNumber(claim.getPolicy() != null ? claim.getPolicy().getPolicyNumber() : null)
                .status(claim.getStatus())
                .patientName(claim.getPatientName())
                .billAmount(claim.getBillAmount())
                .claimedAmount(claim.getClaimedAmount())
                .recommendedPayableAmount(claim.getRecommendedPayableAmount())
                .carrierName(claim.getPolicy() != null ? claim.getPolicy().getCarrierName() : null)
                .policyName(claim.getPolicy() != null ? claim.getPolicy().getPolicyType() : null)
                .rejectionReason(claim.getRejectionReason())
                .createdAt(claim.getCreatedAt())
                .updatedAt(claim.getUpdatedAt())
                .build();
    }
}
