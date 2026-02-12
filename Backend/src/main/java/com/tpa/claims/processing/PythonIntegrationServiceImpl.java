package com.tpa.claims.processing;

import com.tpa.claims.model.Document;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import com.tpa.claims.storage.StorageService;
import java.util.stream.Collectors;
import java.nio.file.Paths;

@Service
@Slf4j
@RequiredArgsConstructor
public class PythonIntegrationServiceImpl implements PythonIntegrationService {

    private final WebClient.Builder webClientBuilder;
    private final com.tpa.claims.repository.DocumentRepository documentRepository;
    private final com.tpa.claims.storage.StorageService storageService;

    @Value("${app.python-service.url:http://localhost:5000}")
    private String pythonServiceUrl;

    @Override
    public Map<String, Object> extractData(com.tpa.claims.model.Claim claim) {
        log.info("Requesting data extraction for claim: {}", claim.getClaimId());

        try {
            List<Document> documents = documentRepository.findByClaimId(claim.getId());

            List<Map<String, Object>> docList = documents.stream()
                    .map(doc -> {
                        Map<String, Object> map = new HashMap<>();
                        map.put("type", doc.getDocumentType());
                        map.put("path", storageService.load(doc.getStoragePath()).toAbsolutePath().toString());
                        return map;
                    })
                    .collect(Collectors.toList());

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("claim_id", claim.getClaimId());
            requestBody.put("documents", docList);
            Map<String, Object> response = webClientBuilder.build().post()
                    .uri(pythonServiceUrl + "/extract")
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (response != null && "SUCCESS".equals(response.get("status"))) {
                return (Map<String, Object>) response.get("data");
            } else if (response != null) {
                log.warn("Python extraction failed. Status: {}, Warnings: {}",
                        response.get("status"), response.get("warnings"));
            }

            return new HashMap<>();
        } catch (Exception e) {
            log.error("Error communicating with Python service", e);
            // Fallback to mock for development if service is down, or throw exception
            log.warn("Falling back to empty result due to Python service error");
            return new HashMap<>();
        }
    }
}
