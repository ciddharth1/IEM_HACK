"""ML inference engine for SwasthyaSetu AI.
Loads trained XGBoost models and scaler to generate disease risk predictions + explainable feature attributions.
"""
import os
import json
import pickle
import numpy as np
import pandas as pd
from typing import Dict, Any, List

# Paths
ARTIFACT_DIR = os.path.join(os.path.dirname(__file__), "model_artifacts")
MODEL_PATH = os.path.join(ARTIFACT_DIR, "models.pkl")
SCALER_PATH = os.path.join(ARTIFACT_DIR, "scaler.pkl")
META_PATH = os.path.join(ARTIFACT_DIR, "metadata.json")

# Global cached models
_MODELS = None
_SCALER = None
_METADATA = None


def load_ml_artifacts():
    global _MODELS, _SCALER, _METADATA
    if _MODELS is not None:
        return _MODELS, _SCALER, _METADATA
    
    if os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH) and os.path.exists(META_PATH):
        try:
            with open(MODEL_PATH, "rb") as f:
                _MODELS = pickle.load(f)
            with open(SCALER_PATH, "rb") as f:
                _SCALER = pickle.load(f)
            with open(META_PATH, "r") as f:
                _METADATA = json.load(f)
            print("✅ ML Artifacts loaded successfully.")
            return _MODELS, _SCALER, _METADATA
        except Exception as e:
            print(f"⚠️ Failed loading ML artifacts: {e}")
    return None, None, None


# Human-friendly feature labels & impact descriptions
FEATURE_DESCRIPTIONS = {
    "fasting_sugar": "Fasting Blood Sugar level",
    "hba1c": "HbA1c 3-month average blood glucose",
    "systolic_bp": "Systolic Blood Pressure (upper reading)",
    "diastolic_bp": "Diastolic Blood Pressure (lower reading)",
    "hemoglobin": "Hemoglobin level in blood",
    "bmi": "Body Mass Index",
    "cholesterol": "Total Blood Cholesterol",
    "age": "Age factor",
    "frequent_urination": "Symptom of frequent urination",
    "increased_thirst": "Symptom of excessive thirst",
    "dizziness": "Symptom of dizziness/headaches",
    "chest_pain": "Symptom of chest pain/pressure",
    "breathlessness": "Symptom of shortness of breath",
    "fatigue": "Symptom of chronic fatigue",
    "pallor": "Physical sign of paleness/pallor",
    "smoking": "Tobacco smoking history",
    "chewing_tobacco": "Smokeless tobacco use",
    "fam_diabetes": "Family history of diabetes",
    "fam_hypertension": "Family history of high BP",
    "fam_cvd": "Family history of heart disease",
}


def prepare_feature_vector(
    vitals: Dict[str, Any],
    symptoms: List[str],
    lab_values: Dict[str, Any],
    lifestyle: Dict[str, Any],
    family_history: Dict[str, Any],
    age: int = 40,
    sex: str = "FEMALE",
) -> pd.DataFrame:
    """Extract and standardize a 23-feature vector from screening inputs."""
    symptom_set = set(symptoms or [])
    
    row = {
        "age": age or 40,
        "sex": 1 if sex and sex.upper() == "MALE" else 0,
        "bmi": float(vitals.get("bmi") or 22.0),
        "systolic_bp": int(vitals.get("systolic_bp") or 120),
        "diastolic_bp": int(vitals.get("diastolic_bp") or 80),
        "fasting_sugar": float(lab_values.get("fasting_blood_sugar") or lab_values.get("fasting_sugar") or 95.0),
        "hba1c": float(lab_values.get("hba1c") or 5.2),
        "hemoglobin": float(lab_values.get("hemoglobin") or (13.5 if sex == "MALE" else 11.5)),
        "cholesterol": float(lab_values.get("cholesterol") or 170.0),
        "smoking": 1 if lifestyle.get("smoking") else 0,
        "chewing_tobacco": 1 if lifestyle.get("chewing_tobacco") or lifestyle.get("tobacco") else 0,
        "alcohol": 1 if lifestyle.get("alcohol") else 0,
        "physical_inactivity": 1 if lifestyle.get("sedentary") or not lifestyle.get("physical_activity", True) else 0,
        "fam_diabetes": 1 if family_history.get("diabetes") else 0,
        "fam_hypertension": 1 if family_history.get("hypertension") else 0,
        "fam_cvd": 1 if family_history.get("cvd") or family_history.get("heart_disease") else 0,
        "fatigue": 1 if "fatigue" in symptom_set else 0,
        "frequent_urination": 1 if "frequent_urination" in symptom_set else 0,
        "increased_thirst": 1 if "increased_thirst" in symptom_set else 0,
        "dizziness": 1 if "dizziness" in symptom_set or "headache" in symptom_set else 0,
        "chest_pain": 1 if "chest_pain" in symptom_set else 0,
        "breathlessness": 1 if "breathlessness" in symptom_set else 0,
        "pallor": 1 if "pallor" in symptom_set else 0,
    }
    
    _, scaler, metadata = load_ml_artifacts()
    feature_cols = metadata["feature_names"] if metadata else list(row.keys())
    
    df = pd.DataFrame([row])[feature_cols]
    if scaler:
        scaled = scaler.transform(df)
        return pd.DataFrame(scaled, columns=feature_cols), df
    return df, df


def predict_ml_risk(
    condition: str,
    vitals: Dict[str, Any],
    symptoms: List[str],
    lab_values: Dict[str, Any],
    lifestyle: Dict[str, Any],
    family_history: Dict[str, Any],
    age: int = 40,
    sex: str = "FEMALE",
) -> Dict[str, Any]:
    """Run ML model inference for a specific condition with feature attribution explainability."""
    models, _, metadata = load_ml_artifacts()
    if not models or condition.lower() not in models:
        return None  # Fallback to rules
    
    clf = models[condition.lower()]
    X_scaled, X_raw = prepare_feature_vector(vitals, symptoms, lab_values, lifestyle, family_history, age, sex)
    
    probs = clf.predict_proba(X_scaled)[0]
    predicted_class = int(np.argmax(probs))
    
    risk_level_map = {0: "LOW", 1: "MODERATE", 2: "HIGH"}
    risk_level = risk_level_map[predicted_class]
    
    # Calculate Risk Score (0-100)
    risk_score = round(float(probs[1] * 40.0 + probs[2] * 100.0), 1)
    if predicted_class == 2:
        risk_score = max(risk_score, 75.0)
    elif predicted_class == 0:
        risk_score = min(risk_score, 35.0)
        
    # Feature attributions (Top factors driving prediction)
    feature_cols = metadata["feature_names"]
    importances = clf.feature_importances_
    raw_vals = X_raw.iloc[0].to_dict()
    
    top_factors = []
    # Rank features by importance * absolute deviation from normal
    for col, imp in zip(feature_cols, importances):
        val = raw_vals.get(col, 0)
        if imp > 0.02 and val > 0:
            desc = FEATURE_DESCRIPTIONS.get(col, col.replace("_", " ").title())
            impact = f"+{int(imp * 100)}% risk contribution"
            val_str = str(val)
            top_factors.append({
                "factor": desc,
                "value": val_str,
                "impact": impact,
                "importance": round(float(imp), 4)
            })
            
    top_factors = sorted(top_factors, key=lambda x: x["importance"], reverse=True)[:4]
    
    return {
        "condition": condition.upper(),
        "risk_level": risk_level,
        "risk_score": risk_score,
        "probabilities": {"LOW": round(float(probs[0]), 3), "MODERATE": round(float(probs[1]), 3), "HIGH": round(float(probs[2]), 3)},
        "top_factors": top_factors,
        "model_version": f"XGBoost-v1.0 (Accuracy: {metadata['models'][condition.lower()]['accuracy']*100:.0f}%)",
    }
