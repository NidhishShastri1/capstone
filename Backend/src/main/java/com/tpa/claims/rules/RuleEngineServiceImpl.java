package com.tpa.claims.rules;

import com.tpa.claims.model.Claim;
import com.tpa.claims.model.RuleResult;
import com.tpa.claims.repository.RuleResultRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RuleEngineServiceImpl implements RuleEngineService {

    private final RuleResultRepository ruleResultRepository;

    @Override
    public List<RuleResult> executeRules(Claim claim) {
        List<RuleResult> results = new ArrayList<>();

        if (claim.getBillAmount() == null || claim.getClaimedAmount() == null) {
            return results;
        }

        // Rule 1: Minimum bill amount
        if (claim.getBillAmount().compareTo(BigDecimal.TEN) < 0) {
            results.add(createResult(claim, "RULE_001", "Minimum bill amount", true,
                    "Bill amount is too low for processing."));
        } else {
            results.add(createResult(claim, "RULE_001", "Minimum bill amount", false, null));
        }

        // Rule 2: Claimed amount exceeds bill amount
        if (claim.getClaimedAmount().compareTo(claim.getBillAmount()) > 0) {
            results.add(createResult(claim, "RULE_002", "Excessive claim", true,
                    "Claimed amount exceeds the bill amount."));
        } else {
            results.add(createResult(claim, "RULE_002", "Excessive claim", false, null));
        }

        // Rule 3: Policy coverage Check
        if (claim.getClaimedAmount().compareTo(claim.getPolicy().getCoverageLimit()) > 0) {
            results.add(createResult(claim, "RULE_003", "Coverage limit exceeded", true,
                    "Claimed amount exceeds the policy coverage limit."));
        } else {
            results.add(createResult(claim, "RULE_003", "Coverage limit exceeded", false, null));
        }

        return ruleResultRepository.saveAll(results);
    }

    private RuleResult createResult(Claim claim, String ruleId, String ruleName, boolean violated, String message) {
        return RuleResult.builder()
                .claim(claim)
                .ruleId(ruleId)
                .ruleName(ruleName)
                .violated(violated)
                .violationMessage(message)
                .build();
    }
}
