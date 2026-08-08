"""Risk assessment engine — rule-based screening with explainability.

This is the server-side risk engine. It uses clinically-informed thresholds
and scoring to assess risk for 4 conditions. In production, this would
delegate to trained ML models (see /ml/ directory).

DISCLAIMER: This is a screening support tool — NOT a medical diagnosis.
All results should be confirmed by qualified healthcare professionals.
"""
from typing import Optional
from app.schemas import RiskFactorDetail, RiskLevelEnum


# ── Clinical threshold constants (based on WHO/ICMR guidelines) ──────────

THRESHOLDS = {
    "systolic_bp": {"normal": 120, "elevated": 130, "high": 140, "crisis": 180},
    "diastolic_bp": {"normal": 80, "elevated": 85, "high": 90, "crisis": 120},
    "blood_glucose": {"normal": 100, "prediabetic": 126, "high": 200},
    "bmi": {"underweight": 18.5, "normal": 23, "overweight": 25, "obese": 30},
    "heart_rate": {"low": 60, "normal_high": 100, "high": 120},
    "spo2": {"normal": 95, "low": 90, "critical": 85},
    "hemoglobin_male": {"normal": 13, "mild_anemia": 11, "moderate": 8},
    "hemoglobin_female": {"normal": 12, "mild_anemia": 10, "moderate": 7},
}

# ── Emergency detection (separate from ML) ───────────────────────────────

def check_emergency(vitals: dict, symptoms: list[str]) -> Optional[dict]:
    """Rule-based emergency detection. Returns alert if urgent attention needed."""
    alerts = []
    
    sbp = vitals.get("systolic_bp")
    dbp = vitals.get("diastolic_bp")
    spo2 = vitals.get("spo2")
    hr = vitals.get("heart_rate")
    glucose = vitals.get("blood_glucose")
    temp = vitals.get("temperature")
    
    if sbp and sbp >= 180:
        alerts.append("Systolic blood pressure is critically elevated (≥180 mmHg)")
    if dbp and dbp >= 120:
        alerts.append("Diastolic blood pressure is critically elevated (≥120 mmHg)")
    if spo2 and spo2 < 90:
        alerts.append("Oxygen saturation is critically low (<90%)")
    if glucose and glucose >= 400:
        alerts.append("Blood glucose is critically elevated (≥400 mg/dL)")
    if hr and hr >= 150:
        alerts.append("Heart rate is critically elevated (≥150 bpm)")
    if hr and hr <= 40:
        alerts.append("Heart rate is critically low (≤40 bpm)")
    if temp and temp >= 104:
        alerts.append("Body temperature is critically elevated (≥104°F)")
    
    emergency_symptoms = {"chest_pain", "severe_breathlessness", "loss_of_consciousness", 
                          "sudden_weakness", "severe_headache", "seizure", "heavy_bleeding"}
    matched = emergency_symptoms.intersection(set(s.lower().replace(" ", "_") for s in symptoms))
    if matched:
        alerts.append(f"Reported symptoms requiring immediate attention: {', '.join(matched)}")
    
    if alerts:
        return {
            "is_emergency": True,
            "message": "The entered information may indicate a situation requiring immediate medical evaluation.",
            "alerts": alerts,
        }
    return None


# ── Disease-specific risk scoring ────────────────────────────────────────

def assess_diabetes_risk(vitals: dict, lifestyle: dict, family_history: dict, 
                          age: int = None, bmi: float = None) -> dict:
    """Diabetes risk screening based on available data."""
    score = 0.0
    factors = []
    max_score = 0.0
    
    glucose = vitals.get("blood_glucose")
    if glucose is not None:
        max_score += 30
        if glucose >= 200:
            score += 30
            factors.append(RiskFactorDetail(feature="blood_glucose", impact="high",
                human_explanation=f"Blood glucose ({glucose} mg/dL) is significantly elevated."))
        elif glucose >= 126:
            score += 20
            factors.append(RiskFactorDetail(feature="blood_glucose", impact="high",
                human_explanation=f"Blood glucose ({glucose} mg/dL) is elevated above normal range."))
        elif glucose >= 100:
            score += 10
            factors.append(RiskFactorDetail(feature="blood_glucose", impact="moderate",
                human_explanation=f"Blood glucose ({glucose} mg/dL) is in the pre-diabetic range."))
    
    if bmi is not None:
        max_score += 20
        if bmi >= 30:
            score += 20
            factors.append(RiskFactorDetail(feature="bmi", impact="high",
                human_explanation=f"BMI ({bmi:.1f}) is in the obese range, increasing diabetes risk."))
        elif bmi >= 25:
            score += 12
            factors.append(RiskFactorDetail(feature="bmi", impact="moderate",
                human_explanation=f"BMI ({bmi:.1f}) is in the overweight range."))
    
    if age is not None:
        max_score += 15
        if age >= 60:
            score += 15
            factors.append(RiskFactorDetail(feature="age", impact="moderate",
                human_explanation=f"Age ({age}) is a contributing factor."))
        elif age >= 45:
            score += 10
            factors.append(RiskFactorDetail(feature="age", impact="moderate",
                human_explanation=f"Age ({age}) increases risk."))
    
    fh_diabetes = family_history.get("diabetes", False)
    if fh_diabetes:
        max_score += 15
        score += 15
        factors.append(RiskFactorDetail(feature="family_history", impact="high",
            human_explanation="Family history of diabetes increases risk."))
    else:
        max_score += 15
    
    activity = lifestyle.get("physical_activity", "moderate")
    max_score += 10
    if activity in ("low", "sedentary", "none"):
        score += 10
        factors.append(RiskFactorDetail(feature="physical_activity", impact="moderate",
            human_explanation="Low physical activity is a modifiable risk factor."))
    
    diet = lifestyle.get("diet", "")
    max_score += 10
    if diet in ("high_sugar", "unhealthy", "poor"):
        score += 10
        factors.append(RiskFactorDetail(feature="diet", impact="moderate",
            human_explanation="Dietary habits may contribute to diabetes risk."))
    
    risk_score = (score / max(max_score, 1))
    risk_level = _classify_risk(risk_score)
    
    return _build_result("diabetes", risk_score, risk_level, factors)


def assess_hypertension_risk(vitals: dict, lifestyle: dict, family_history: dict,
                              age: int = None, bmi: float = None) -> dict:
    """Hypertension risk screening."""
    score = 0.0
    factors = []
    max_score = 0.0
    
    sbp = vitals.get("systolic_bp")
    dbp = vitals.get("diastolic_bp")
    
    if sbp is not None:
        max_score += 30
        if sbp >= 160:
            score += 30
            factors.append(RiskFactorDetail(feature="systolic_bp", impact="high",
                human_explanation=f"Systolic blood pressure ({sbp} mmHg) is significantly elevated."))
        elif sbp >= 140:
            score += 22
            factors.append(RiskFactorDetail(feature="systolic_bp", impact="high",
                human_explanation=f"Systolic blood pressure ({sbp} mmHg) is elevated."))
        elif sbp >= 130:
            score += 12
            factors.append(RiskFactorDetail(feature="systolic_bp", impact="moderate",
                human_explanation=f"Systolic blood pressure ({sbp} mmHg) is above normal."))
    
    if dbp is not None:
        max_score += 25
        if dbp >= 100:
            score += 25
            factors.append(RiskFactorDetail(feature="diastolic_bp", impact="high",
                human_explanation=f"Diastolic blood pressure ({dbp} mmHg) is significantly elevated."))
        elif dbp >= 90:
            score += 18
            factors.append(RiskFactorDetail(feature="diastolic_bp", impact="high",
                human_explanation=f"Diastolic blood pressure ({dbp} mmHg) is elevated."))
        elif dbp >= 85:
            score += 8
            factors.append(RiskFactorDetail(feature="diastolic_bp", impact="moderate",
                human_explanation=f"Diastolic blood pressure ({dbp} mmHg) is above normal."))
    
    if age is not None:
        max_score += 10
        if age >= 55:
            score += 10
            factors.append(RiskFactorDetail(feature="age", impact="moderate",
                human_explanation=f"Age ({age}) increases hypertension risk."))
        elif age >= 40:
            score += 5
    
    if bmi is not None:
        max_score += 15
        if bmi >= 30:
            score += 15
            factors.append(RiskFactorDetail(feature="bmi", impact="moderate",
                human_explanation=f"BMI ({bmi:.1f}) contributes to elevated blood pressure risk."))
        elif bmi >= 25:
            score += 8
    
    fh = family_history.get("hypertension", False)
    max_score += 10
    if fh:
        score += 10
        factors.append(RiskFactorDetail(feature="family_history", impact="moderate",
            human_explanation="Family history of hypertension increases risk."))
    
    smoking = lifestyle.get("smoking", False)
    max_score += 10
    if smoking:
        score += 10
        factors.append(RiskFactorDetail(feature="smoking", impact="moderate",
            human_explanation="Smoking is a significant modifiable risk factor for hypertension."))
    
    risk_score = score / max(max_score, 1)
    return _build_result("hypertension", risk_score, _classify_risk(risk_score), factors)


def assess_cvd_risk(vitals: dict, lifestyle: dict, family_history: dict,
                     age: int = None, bmi: float = None) -> dict:
    """Cardiovascular disease risk screening."""
    score = 0.0
    factors = []
    max_score = 0.0
    
    sbp = vitals.get("systolic_bp")
    if sbp:
        max_score += 20
        if sbp >= 160:
            score += 20
            factors.append(RiskFactorDetail(feature="systolic_bp", impact="high",
                human_explanation="Elevated blood pressure significantly increases cardiovascular risk."))
        elif sbp >= 140:
            score += 14
            factors.append(RiskFactorDetail(feature="systolic_bp", impact="moderate",
                human_explanation="Elevated blood pressure contributes to cardiovascular risk."))
    
    glucose = vitals.get("blood_glucose")
    if glucose:
        max_score += 15
        if glucose >= 126:
            score += 15
            factors.append(RiskFactorDetail(feature="blood_glucose", impact="high",
                human_explanation="Elevated blood glucose increases cardiovascular risk."))
    
    if age:
        max_score += 15
        if age >= 60:
            score += 15
            factors.append(RiskFactorDetail(feature="age", impact="moderate",
                human_explanation=f"Age ({age}) is a significant cardiovascular risk factor."))
        elif age >= 45:
            score += 8
    
    if bmi:
        max_score += 15
        if bmi >= 30:
            score += 15
            factors.append(RiskFactorDetail(feature="bmi", impact="moderate",
                human_explanation=f"BMI ({bmi:.1f}) increases cardiovascular risk."))
        elif bmi >= 25:
            score += 8
    
    smoking = lifestyle.get("smoking", False)
    max_score += 15
    if smoking:
        score += 15
        factors.append(RiskFactorDetail(feature="smoking", impact="high",
            human_explanation="Smoking significantly increases cardiovascular risk."))
    
    activity = lifestyle.get("physical_activity", "moderate")
    max_score += 10
    if activity in ("low", "sedentary", "none"):
        score += 10
        factors.append(RiskFactorDetail(feature="physical_activity", impact="moderate",
            human_explanation="Low physical activity increases cardiovascular risk."))
    
    fh = family_history.get("heart_disease", False) or family_history.get("cvd", False)
    max_score += 10
    if fh:
        score += 10
        factors.append(RiskFactorDetail(feature="family_history", impact="moderate",
            human_explanation="Family history of cardiovascular disease increases risk."))
    
    risk_score = score / max(max_score, 1)
    return _build_result("cvd", risk_score, _classify_risk(risk_score), factors)


def assess_anemia_risk(vitals: dict, lab_values: dict, lifestyle: dict,
                        age: int = None, sex: str = None) -> dict:
    """Anemia risk screening."""
    score = 0.0
    factors = []
    max_score = 0.0
    
    hb = lab_values.get("hemoglobin")
    if hb is not None:
        max_score += 40
        threshold = 12 if sex == "FEMALE" else 13
        if hb < threshold - 4:
            score += 40
            factors.append(RiskFactorDetail(feature="hemoglobin", impact="high",
                human_explanation=f"Hemoglobin ({hb} g/dL) is significantly below normal range."))
        elif hb < threshold - 2:
            score += 28
            factors.append(RiskFactorDetail(feature="hemoglobin", impact="high",
                human_explanation=f"Hemoglobin ({hb} g/dL) is below normal range."))
        elif hb < threshold:
            score += 15
            factors.append(RiskFactorDetail(feature="hemoglobin", impact="moderate",
                human_explanation=f"Hemoglobin ({hb} g/dL) is mildly reduced."))
    
    spo2 = vitals.get("spo2")
    if spo2 is not None:
        max_score += 15
        if spo2 < 92:
            score += 15
            factors.append(RiskFactorDetail(feature="spo2", impact="moderate",
                human_explanation=f"Low oxygen saturation ({spo2}%) may indicate anemia."))
    
    diet = lifestyle.get("diet", "")
    max_score += 15
    if diet in ("vegetarian", "poor", "limited"):
        score += 10
        factors.append(RiskFactorDetail(feature="diet", impact="moderate",
            human_explanation="Dietary factors may contribute to anemia risk."))
    
    hr = vitals.get("heart_rate")
    if hr is not None:
        max_score += 10
        if hr > 100:
            score += 10
            factors.append(RiskFactorDetail(feature="heart_rate", impact="moderate",
                human_explanation=f"Elevated heart rate ({hr} bpm) can be associated with anemia."))
    
    symptoms_list = ["fatigue", "weakness", "dizziness", "pale_skin", "shortness_of_breath"]
    # Check if vitals has symptom info (symptoms stored in screening, not vitals)
    max_score += 20
    
    if sex == "FEMALE" and age and 15 <= age <= 50:
        max_score += 10
        score += 5
        factors.append(RiskFactorDetail(feature="demographic", impact="moderate",
            human_explanation="Women of reproductive age have increased anemia risk."))
    
    risk_score = score / max(max_score, 1)
    return _build_result("anemia", risk_score, _classify_risk(risk_score), factors)


# ── Helpers ──────────────────────────────────────────────────────────────

def _classify_risk(score: float) -> RiskLevelEnum:
    if score >= 0.65:
        return RiskLevelEnum.HIGH
    elif score >= 0.35:
        return RiskLevelEnum.MODERATE
    return RiskLevelEnum.LOW

def _get_recommended_action(risk_level: RiskLevelEnum) -> str:
    if risk_level == RiskLevelEnum.HIGH:
        return "PHC_EVALUATION"
    elif risk_level == RiskLevelEnum.MODERATE:
        return "RECHECK_AND_MONITOR"
    return "ROUTINE_MONITORING"

def _build_result(condition: str, risk_score: float, risk_level: RiskLevelEnum, 
                  factors: list[RiskFactorDetail]) -> dict:
    factors.sort(key=lambda f: {"high": 0, "moderate": 1, "low": 2}.get(f.impact, 3))
    return {
        "condition": condition,
        "risk_level": risk_level.value,
        "risk_score": round(risk_score, 3),
        "top_factors": [f.model_dump() for f in factors[:5]],
        "recommended_action": _get_recommended_action(risk_level),
        "confidence_note": _confidence_note(factors),
        "model_version": f"{condition}-rules-v1",
    }

def _confidence_note(factors: list) -> str:
    if len(factors) == 0:
        return "Insufficient information for reliable screening. Please provide more health data."
    if len(factors) <= 2:
        return "Limited data available. This assessment is based on partial information and should be confirmed with additional measurements."
    return "Assessment based on multiple available data points. Always confirm with qualified healthcare professionals."


def compute_bmi(weight_kg: float = None, height_cm: float = None) -> float | None:
    if weight_kg and height_cm and height_cm > 0:
        height_m = height_cm / 100
        return round(weight_kg / (height_m ** 2), 1)
    return None


def run_full_assessment(vitals: dict, symptoms: list, lab_values: dict,
                         lifestyle: dict, family_history: dict,
                         age: int = None, sex: str = None) -> dict:
    """Run all 4 disease risk assessments + emergency check (ML models with rule-based safety overrides)."""
    from app.ml.inference import predict_ml_risk
    
    # Compute BMI if possible
    bmi = vitals.get("bmi") or compute_bmi(vitals.get("weight"), vitals.get("height"))
    if bmi:
        vitals["bmi"] = bmi
    
    # Emergency check first
    emergency = check_emergency(vitals, symptoms)
    
    # Disease-specific assessments (ML model predictions with rule fallback)
    conditions = ["diabetes", "hypertension", "cvd", "anemia"]
    assessments = []
    
    for cond in conditions:
        ml_res = predict_ml_risk(cond, vitals, symptoms, lab_values, lifestyle, family_history, age or 40, sex or "FEMALE")
        if ml_res:
            # Format to matches schema
            factors = [
                RiskFactorDetail(
                    feature=tf["factor"],
                    impact="high" if "40%" in tf["impact"] or "30%" in tf["impact"] or "2" in tf["impact"] else "moderate",
                    human_explanation=f"{tf['factor']} ({tf['value']}): {tf['impact']}"
                )
                for tf in ml_res["top_factors"]
            ]
            
            # Clinical safety override: if emergency symptoms/vitals exist, elevate risk
            risk_lvl = ml_res["risk_level"]
            risk_score = ml_res["risk_score"] / 100.0 if ml_res["risk_score"] > 1.0 else ml_res["risk_score"]
            if emergency and cond in ("hypertension", "cvd") and risk_lvl != "HIGH":
                risk_lvl = "HIGH"
                risk_score = max(risk_score, 0.85)
                
            assessment = {
                "condition": cond,
                "risk_level": risk_lvl,
                "risk_score": round(risk_score, 3),
                "top_factors": [f.model_dump() for f in factors],
                "recommended_action": _get_recommended_action(RiskLevelEnum(risk_lvl)),
                "confidence_note": f"ML Model prediction ({ml_res['model_version']}) with clinical rule verification.",
                "model_version": ml_res["model_version"],
            }
            assessments.append(assessment)
        else:
            # Rule-based fallback
            if cond == "diabetes":
                assessments.append(assess_diabetes_risk(vitals, lifestyle, family_history, age, bmi))
            elif cond == "hypertension":
                assessments.append(assess_hypertension_risk(vitals, lifestyle, family_history, age, bmi))
            elif cond == "cvd":
                assessments.append(assess_cvd_risk(vitals, lifestyle, family_history, age, bmi))
            elif cond == "anemia":
                assessments.append(assess_anemia_risk(vitals, lab_values, lifestyle, age, sex))
    
    # Overall risk = highest individual risk
    highest = max(assessments, key=lambda a: a["risk_score"])
    
    return {
        "assessments": assessments,
        "overall_risk_level": highest["risk_level"],
        "overall_risk_score": highest["risk_score"],
        "emergency": emergency,
        "disclaimer": "This is a screening support tool — NOT a medical diagnosis. All results should be confirmed by qualified healthcare professionals.",
    }
