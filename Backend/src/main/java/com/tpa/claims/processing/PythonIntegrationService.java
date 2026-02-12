package com.tpa.claims.processing;

import com.tpa.claims.model.Claim;
import java.util.Map;

public interface PythonIntegrationService {
    Map<String, Object> extractData(Claim claim);
}
