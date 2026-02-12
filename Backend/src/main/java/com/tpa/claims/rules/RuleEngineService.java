package com.tpa.claims.rules;

import com.tpa.claims.model.Claim;
import com.tpa.claims.model.RuleResult;
import java.util.List;

public interface RuleEngineService {
    List<RuleResult> executeRules(Claim claim);
}
