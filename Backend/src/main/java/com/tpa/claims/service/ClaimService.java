package com.tpa.claims.service;

import com.tpa.claims.dto.ClaimRequest;
import com.tpa.claims.dto.ClaimResponse;
import com.tpa.claims.dto.TpaCallbackRequest;
import java.util.List;

public interface ClaimService {
    ClaimResponse createClaim(ClaimRequest request);

    List<ClaimResponse> getAllClaims();

    com.tpa.claims.dto.PaginatedResponse<ClaimResponse> getClaims(int page, int size, String status, String searchTerm);

    ClaimResponse getClaimById(Long id);

    byte[] exportClaim(Long id);

    void processCarrierCallback(TpaCallbackRequest request);
}
