"""Synthetic data generator and ML training script for SwasthyaSetu AI.
Trains 4 disease-specific risk models (Diabetes, Hypertension, CVD, Anemia) calibrated to ICMR/WHO South Asian clinical benchmarks.
"""
import os
import json
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import classification_report, roc_auc_score
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier


def generate_synthetic_data(n_samples=2500, random_state=42):
    """Generate 2,500 synthetic patient records using ICMR/WHO South Asian clinical distributions."""
    np.random.seed(random_state)
    
    # Demographic features
    age = np.random.randint(18, 85, size=n_samples)
    sex = np.random.choice([0, 1], size=n_samples)  # 0: Female, 1: Male
    
    # Vitals calibrated to Indian rural distributions
    # BMI (Asian cutoff: >=23 overweight, >=27.5 obese)
    bmi = np.round(np.random.normal(23.5, 4.5, size=n_samples), 1)
    bmi = np.clip(bmi, 15.0, 42.0)
    
    systolic_bp = np.random.normal(124, 18, size=n_samples) + (age - 30) * 0.3 + (bmi - 22) * 0.8
    systolic_bp = np.round(np.clip(systolic_bp, 90, 210)).astype(int)
    
    diastolic_bp = systolic_bp * 0.62 + np.random.normal(5, 5, size=n_samples)
    diastolic_bp = np.round(np.clip(diastolic_bp, 55, 125)).astype(int)
    
    # Blood sugar (mg/dL)
    fasting_sugar = np.random.normal(95, 25, size=n_samples) + (bmi - 23) * 1.5 + (age - 30) * 0.4
    fasting_sugar = np.round(np.clip(fasting_sugar, 70, 320)).astype(int)
    
    hba1c = np.round(fasting_sugar / 30.0 + np.random.normal(2.2, 0.4, size=n_samples), 1)
    hba1c = np.clip(hba1c, 4.5, 14.0)
    
    # Hemoglobin (g/dL) - Indian rural women have high anemia rates (~53% NFHS-5)
    hb_base = np.where(sex == 0, 11.2, 13.5)
    hemoglobin = np.random.normal(hb_base, 2.1, size=n_samples)
    hemoglobin = np.round(np.clip(hemoglobin, 5.0, 18.0), 1)
    
    # Total Cholesterol (mg/dL)
    cholesterol = np.random.normal(175, 35, size=n_samples) + (age - 30) * 0.5 + (bmi - 22) * 1.2
    cholesterol = np.round(np.clip(cholesterol, 110, 340)).astype(int)
    
    # Lifestyle & Family history (0 or 1)
    smoking = np.random.binomial(1, np.where(sex == 1, 0.28, 0.03), size=n_samples)
    chewing_tobacco = np.random.binomial(1, 0.22, size=n_samples)
    alcohol = np.random.binomial(1, np.where(sex == 1, 0.18, 0.02), size=n_samples)
    physical_inactivity = np.random.binomial(1, 0.45, size=n_samples)
    
    fam_diabetes = np.random.binomial(1, 0.30, size=n_samples)
    fam_hypertension = np.random.binomial(1, 0.35, size=n_samples)
    fam_cvd = np.random.binomial(1, 0.20, size=n_samples)
    
    # Symptoms
    fatigue = np.random.binomial(1, np.where(hemoglobin < 11.0, 0.65, 0.15), size=n_samples)
    frequent_urination = np.random.binomial(1, np.where(fasting_sugar > 130, 0.70, 0.10), size=n_samples)
    increased_thirst = np.random.binomial(1, np.where(fasting_sugar > 140, 0.65, 0.08), size=n_samples)
    dizziness = np.random.binomial(1, np.where(systolic_bp > 140, 0.50, 0.12), size=n_samples)
    chest_pain = np.random.binomial(1, np.where((systolic_bp > 150) | (cholesterol > 220), 0.35, 0.04), size=n_samples)
    breathlessness = np.random.binomial(1, np.where((hemoglobin < 9.0) | (bmi > 30), 0.55, 0.08), size=n_samples)
    pallor = np.random.binomial(1, np.where(hemoglobin < 10.0, 0.75, 0.05), size=n_samples)
    
    df = pd.DataFrame({
        "age": age, "sex": sex, "bmi": bmi,
        "systolic_bp": systolic_bp, "diastolic_bp": diastolic_bp,
        "fasting_sugar": fasting_sugar, "hba1c": hba1c,
        "hemoglobin": hemoglobin, "cholesterol": cholesterol,
        "smoking": smoking, "chewing_tobacco": chewing_tobacco,
        "alcohol": alcohol, "physical_inactivity": physical_inactivity,
        "fam_diabetes": fam_diabetes, "fam_hypertension": fam_hypertension, "fam_cvd": fam_cvd,
        "fatigue": fatigue, "frequent_urination": frequent_urination,
        "increased_thirst": increased_thirst, "dizziness": dizziness,
        "chest_pain": chest_pain, "breathlessness": breathlessness, "pallor": pallor,
    })
    
    # Target Labels (0: Low, 1: Moderate, 2: High) based on clinical formulas + noise
    # 1. Diabetes Target
    dia_score = (
        (df["fasting_sugar"] > 126).astype(int) * 3 +
        (df["fasting_sugar"].between(100, 125)).astype(int) * 1.5 +
        (df["hba1c"] >= 6.5).astype(int) * 3 +
        (df["hba1c"].between(5.7, 6.4)).astype(int) * 1.5 +
        (df["bmi"] >= 27.5).astype(int) * 1.0 +
        df["fam_diabetes"] * 0.8 +
        df["frequent_urination"] * 0.8 +
        df["increased_thirst"] * 0.8 +
        np.random.normal(0, 0.3, size=n_samples)
    )
    df["target_diabetes"] = pd.cut(dia_score, bins=[-np.inf, 1.2, 3.5, np.inf], labels=[0, 1, 2]).astype(int)
    
    # 2. Hypertension Target
    htn_score = (
        (df["systolic_bp"] >= 140).astype(int) * 3 +
        (df["systolic_bp"].between(130, 139)).astype(int) * 1.5 +
        (df["diastolic_bp"] >= 90).astype(int) * 3 +
        (df["diastolic_bp"].between(80, 89)).astype(int) * 1.5 +
        (df["bmi"] >= 25.0).astype(int) * 0.8 +
        df["fam_hypertension"] * 0.7 +
        df["dizziness"] * 0.7 +
        np.random.normal(0, 0.3, size=n_samples)
    )
    df["target_hypertension"] = pd.cut(htn_score, bins=[-np.inf, 1.2, 3.5, np.inf], labels=[0, 1, 2]).astype(int)
    
    # 3. CVD Target
    cvd_score = (
        (df["age"] >= 50).astype(int) * 1.5 +
        (df["systolic_bp"] >= 140).astype(int) * 2.0 +
        (df["cholesterol"] >= 200).astype(int) * 2.0 +
        df["smoking"] * 1.5 +
        df["fam_cvd"] * 1.2 +
        df["chest_pain"] * 2.0 +
        (df["target_diabetes"] == 2).astype(int) * 1.5 +
        np.random.normal(0, 0.4, size=n_samples)
    )
    df["target_cvd"] = pd.cut(cvd_score, bins=[-np.inf, 1.8, 4.5, np.inf], labels=[0, 1, 2]).astype(int)
    
    # 4. Anemia Target
    hb_cutoff_low = np.where(df["sex"] == 0, 12.0, 13.0)
    hb_cutoff_mod = np.where(df["sex"] == 0, 10.0, 11.0)
    hb_cutoff_sev = np.where(df["sex"] == 0, 8.0, 9.0)
    
    anemia_score = (
        (df["hemoglobin"] < hb_cutoff_sev).astype(int) * 4 +
        (df["hemoglobin"].between(hb_cutoff_sev, hb_cutoff_mod)).astype(int) * 2.5 +
        (df["hemoglobin"].between(hb_cutoff_mod, hb_cutoff_low)).astype(int) * 1.2 +
        df["pallor"] * 1.2 +
        df["fatigue"] * 0.8 +
        df["breathlessness"] * 0.8 +
        np.random.normal(0, 0.2, size=n_samples)
    )
    df["target_anemia"] = pd.cut(anemia_score, bins=[-np.inf, 0.8, 2.5, np.inf], labels=[0, 1, 2]).astype(int)
    
    return df


def train_all_models():
    print("Generating synthetic dataset (ICMR/WHO benchmarks)...")
    df = generate_synthetic_data(n_samples=3000)
    
    feature_cols = [
        "age", "sex", "bmi", "systolic_bp", "diastolic_bp",
        "fasting_sugar", "hba1c", "hemoglobin", "cholesterol",
        "smoking", "chewing_tobacco", "alcohol", "physical_inactivity",
        "fam_diabetes", "fam_hypertension", "fam_cvd",
        "fatigue", "frequent_urination", "increased_thirst",
        "dizziness", "chest_pain", "breathlessness", "pallor"
    ]
    
    X = df[feature_cols]
    scaler = StandardScaler()
    X_scaled = pd.DataFrame(scaler.fit_transform(X), columns=feature_cols)
    
    models = {}
    metadata = {"feature_names": feature_cols, "models": {}}
    
    conditions = [
        ("diabetes", "target_diabetes"),
        ("hypertension", "target_hypertension"),
        ("cvd", "target_cvd"),
        ("anemia", "target_anemia"),
    ]
    
    print("\nTraining disease risk models...")
    for condition_name, target_col in conditions:
        y = df[target_col]
        X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=0.2, random_state=42, stratify=y)
        
        clf = XGBClassifier(
            n_estimators=100, max_depth=4, learning_rate=0.08,
            random_state=42, eval_metric="mlogloss"
        )
        clf.fit(X_train, y_train)
        
        y_pred = clf.predict(X_test)
        y_prob = clf.predict_proba(X_test)
        
        print(f"\n--- {condition_name.upper()} MODEL EVALUATION ---")
        print(classification_report(y_test, y_pred, target_names=["Low", "Moderate", "High"]))
        
        # Extract feature importances for explainability
        importances = dict(zip(feature_cols, [round(float(imp), 4) for imp in clf.feature_importances_]))
        top_importances = dict(sorted(importances.items(), key=lambda item: item[1], reverse=True)[:8])
        
        models[condition_name] = clf
        metadata["models"][condition_name] = {
            "top_feature_importances": top_importances,
            "classes": ["LOW", "MODERATE", "HIGH"],
            "accuracy": round(float((y_pred == y_test).mean()), 4),
        }
    
    # Save artifacts
    output_dir = os.path.join(os.path.dirname(__file__), "model_artifacts")
    os.makedirs(output_dir, exist_ok=True)
    
    model_path = os.path.join(output_dir, "models.pkl")
    scaler_path = os.path.join(output_dir, "scaler.pkl")
    meta_path = os.path.join(output_dir, "metadata.json")
    
    with open(model_path, "wb") as f:
        pickle.dump(models, f)
    
    with open(scaler_path, "wb") as f:
        pickle.dump(scaler, f)
        
    with open(meta_path, "w") as f:
        json.dump(metadata, f, indent=2)
        
    print(f"\n✅ All models trained and saved to '{output_dir}'!")


if __name__ == "__main__":
    train_all_models()
