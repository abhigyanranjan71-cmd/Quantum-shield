import os
import json
import joblib
from datetime import datetime
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix

from app.ai.feature_engineering import extract_features_array, FEATURE_NAMES
from app.ml.training.generate_synthetic_data import generate_training_data

def train_and_evaluate():
    data_path = os.path.join(os.path.dirname(__file__), "synthetic_training_data.csv")
    if not os.path.exists(data_path):
        print("Data not found, generating...")
        df = generate_training_data(300)
    else:
        print(f"Loading data from {data_path}")
        df = pd.read_csv(data_path)

    print(f"Dataset size: {len(df)}")
    
    # Prepare features
    X = []
    for _, row in df.iterrows():
        asset_dict = row.to_dict()
        # map confidentiality_years to expected key for feature_engineering
        asset_dict["confidentiality_lifetime_years"] = asset_dict.get("confidentiality_years", 0)
        features = extract_features_array(asset_dict)
        X.append(features)
        
    y_severity = df["severity"].values
    y_sensitivity = df["sensitivity_label"].values

    # Train/test split
    X_train_sev, X_test_sev, y_train_sev, y_test_sev = train_test_split(
        X, y_severity, test_size=0.2, random_state=42
    )
    
    X_train_sens, X_test_sens, y_train_sens, y_test_sens = train_test_split(
        X, y_sensitivity, test_size=0.2, random_state=42
    )

    print("\n--- Training Risk Predictor (Gradient Boosting) ---")
    risk_model = GradientBoostingClassifier(random_state=42)
    risk_model.fit(X_train_sev, y_train_sev)
    
    y_pred_sev = risk_model.predict(X_test_sev)
    print("Risk Predictor Metrics:")
    acc_sev = accuracy_score(y_test_sev, y_pred_sev)
    f1_sev = f1_score(y_test_sev, y_pred_sev, average='macro')
    print(f"Accuracy: {acc_sev:.4f}")
    print(f"F1 (Macro): {f1_sev:.4f}")
    print(f"Precision: {precision_score(y_test_sev, y_pred_sev, average='macro', zero_division=0):.4f}")
    print(f"Recall: {recall_score(y_test_sev, y_pred_sev, average='macro', zero_division=0):.4f}")
    print("Confusion Matrix:")
    print(confusion_matrix(y_test_sev, y_pred_sev))
    print("Note: Performance might be imperfect due to synthetic data generation constraints.")

    print("\n--- Training Sensitivity Classifier (Random Forest) ---")
    sens_model = RandomForestClassifier(random_state=42)
    sens_model.fit(X_train_sens, y_train_sens)
    
    y_pred_sens = sens_model.predict(X_test_sens)
    print("Sensitivity Classifier Metrics:")
    acc_sens = accuracy_score(y_test_sens, y_pred_sens)
    f1_sens = f1_score(y_test_sens, y_pred_sens, average='macro')
    print(f"Accuracy: {acc_sens:.4f}")
    print(f"F1 (Macro): {f1_sens:.4f}")
    print(f"Precision: {precision_score(y_test_sens, y_pred_sens, average='macro', zero_division=0):.4f}")
    print(f"Recall: {recall_score(y_test_sens, y_pred_sens, average='macro', zero_division=0):.4f}")
    print("Confusion Matrix:")
    print(confusion_matrix(y_test_sens, y_pred_sens))
    print("Note: Performance may reflect correlation anomalies from the synthetic rules.")

    # Save models
    models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models"))
    os.makedirs(models_dir, exist_ok=True)
    
    risk_model_path = os.path.join(models_dir, "risk_predictor.joblib")
    sens_model_path = os.path.join(models_dir, "sensitivity_classifier.joblib")
    
    joblib.dump(risk_model, risk_model_path)
    joblib.dump(sens_model, sens_model_path)
    
    print(f"\nModels saved to: {models_dir}")

    # Metadata
    metadata = {
        "training_date": datetime.utcnow().isoformat(),
        "n_samples": len(df),
        "model_types": {
            "risk_predictor": "GradientBoostingClassifier",
            "sensitivity_classifier": "RandomForestClassifier"
        },
        "feature_names": FEATURE_NAMES,
        "is_synthetic_data": True,
        "metrics": {
            "risk_predictor": {
                "accuracy": acc_sev,
                "f1_macro": f1_sev
            },
            "sensitivity_classifier": {
                "accuracy": acc_sens,
                "f1_macro": f1_sens
            }
        }
    }
    
    meta_path = os.path.join(models_dir, "model_metadata.json")
    with open(meta_path, "w") as f:
        json.dump(metadata, f, indent=2)
        
    print(f"Metadata saved to {meta_path}")

if __name__ == "__main__":
    train_and_evaluate()
