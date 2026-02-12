package com.tpa.claims.repository;

import com.tpa.claims.model.Claim;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {
    Optional<Claim> findByClaimId(String claimId);
    Optional<Claim> findBySubmissionId(String submissionId);
    
    @Query("SELECT c FROM Claim c WHERE c.claimId = :claimId OR c.policy.policyNumber = :searchTerm")
    Page<Claim> searchByClaim(String claimId, String searchTerm, Pageable pageable);
    
    Page<Claim> findByStatus(Claim.ClaimStatus status, Pageable pageable);
    
    Page<Claim> findAll(Pageable pageable);
    
    @Query("SELECT c FROM Claim c WHERE c.status = :status OR :status IS NULL")
    Page<Claim> findByStatusOrAll(Claim.ClaimStatus status, Pageable pageable);
}
