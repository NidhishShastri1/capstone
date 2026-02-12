import logging
import re
from ocr import extract_content
from llm import call_huggingface_llm, clean_llm_json

logger = logging.getLogger("extractor-service")

PROMPT_TEMPLATE = """You are an insurance document data extraction expert.

Correct OCR errors and extract structured fields.

Rules:
- Policy format: POL-YYYY-NNN
- Dates: YYYY-MM-DD
- Amounts: numbers only
- Names: alphabets only
- Return ONLY the JSON object. Do not include any explanations, greetings, or backticks.
- STRICT JSON format is required.

Fields to extract:
1. policy_number
2. patient_name
3. hospital_name
4. admission_date
5. discharge_date
6. diagnosis
7. claimed_amount
8. final_bill_amount
9. claim_type (AD&D | HAP | RECUPERATIVE)

Text to process:
{ocr_text}"""

def process_claim_documents(claim_id: str, documents: list) -> dict:
    all_text = ""
    warnings = []
    ocr_success_count = 0
    
    # 1. OCR Step
    for doc in documents:
        # Handle Input (Dict or Pydantic Model)
        if isinstance(doc, dict):
            doc_path = doc.get("path")
            doc_type = doc.get("type")
        else:
            doc_path = getattr(doc, "path", None)
            doc_type = getattr(doc, "type", None)

        try:
            text = extract_content(doc_path, claim_id)
            if text:
                all_text += f"\n--- {doc_type} ---\n{text}\n"
                ocr_success_count += 1
            else:
                warnings.append(f"No text extracted from {doc_path}")
        except Exception as e:
            logger.error(f"[{claim_id}] OCR Failed for {doc_path}: {str(e)}")
            warnings.append(f"Failed to process {doc_path}: {str(e)}")

    if not all_text.strip():
        return {
            "claim_id": claim_id,
            "status": "FAILED",
            "confidence": 0.0,
            "data": {},
            "warnings": warnings + ["No text could be extracted from provided documents"]
        }

    # 2. LLM Step
    prompt = PROMPT_TEMPLATE.format(ocr_text=all_text)
    try:
        raw_llm_output = call_huggingface_llm(prompt, claim_id)
        data = clean_llm_json(raw_llm_output)
        
        # 3. Validation & Confidence Calculation
        confidence = calculate_confidence(data, ocr_success_count, len(documents))
        
        return {
            "claim_id": claim_id,
            "status": "SUCCESS",
            "confidence": confidence,
            "data": data,
            "warnings": warnings
        }
    except Exception as e:
        logger.error(f"[{claim_id}] Extraction process failed: {str(e)}")
        return {
            "claim_id": claim_id,
            "status": "FAILED",
            "confidence": 0.2, # Minimal confidence if OCR worked but LLM/JSON failed
            "data": {},
            "warnings": warnings + [f"LLM Processing Error: {str(e)}"]
        }

def calculate_confidence(data: dict, ocr_count: int, total_docs: int) -> float:
    score = 0.0
    
    # Weight 1: OCR Success Rate (30%)
    if total_docs > 0:
        score += (ocr_count / total_docs) * 0.3
    
    # Weight 2: Key Field Presence (40%)
    essential_fields = ['policy_number', 'patient_name', 'claimed_amount']
    present_fields = [f for f in essential_fields if data.get(f)]
    score += (len(present_fields) / len(essential_fields)) * 0.4
    
    # Weight 3: Pattern Match Success (30%)
    # Policy format: POL-YYYY-NNN
    policy = data.get('policy_number', '')
    if re.match(r'POL-\d{4}-\d{3}', str(policy)):
        score += 0.3
    elif policy:
        score += 0.1 # Partial credit for having a value
        
    return round(min(score, 1.0), 2)
