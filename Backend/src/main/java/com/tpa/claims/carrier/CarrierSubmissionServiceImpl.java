package com.tpa.claims.carrier;

import com.tpa.claims.model.CarrierSubmission;
import com.tpa.claims.model.Claim;
import com.tpa.claims.repository.CarrierSubmissionRepository;
import com.tpa.claims.repository.ClaimRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class CarrierSubmissionServiceImpl implements CarrierSubmissionService {

    private final CarrierSubmissionRepository carrierSubmissionRepository;
    private final ClaimRepository claimRepository;

    @Override
    public void submitToCarrier(Claim claim) {
        log.info("Submitting claim {} to carrier {}", claim.getClaimId(), claim.getPolicy().getCarrierName());

        CarrierSubmission submission = CarrierSubmission.builder()
                .claim(claim)
                .carrierName(claim.getPolicy().getCarrierName())
                .submissionPayload("Generated payload for claim: " + claim.getClaimId())
                .submissionStatus(CarrierSubmission.SubmissionStatus.SUBMITTED)
                .submittedAt(LocalDateTime.now())
                .build();

        carrierSubmissionRepository.save(submission);

        claim.setStatus(Claim.ClaimStatus.SUBMITTED_TO_CARRIER);
        claim.setCarrierReferenceId("EXT-" + UUID.randomUUID().toString().substring(0, 8));
        claimRepository.save(claim);

        log.info("Claim {} submitted successfully", claim.getClaimId());
    }
}
