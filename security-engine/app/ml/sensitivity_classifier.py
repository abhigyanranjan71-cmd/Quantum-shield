"""
sensitivity_classifier.py
ML-based data sensitivity classifier.
Note: Models used here are trained on synthetic/demo data.
"""
import os
import joblib
from typing import Dict, Any, Optional
try:
    from app.ml.feature_engineering import extract_features_array
except ImportError:
    from .feature_engineering import extract_features_array

class SensitivityClassifier:
    """Classifies the sensitivity of an asset using an ML model or a rule-based fallback."""
    def __init__(self, model_path: Optional[str] = None):
        if not model_path:
            default_path = os.path.join(
                os.path.dirname(__file__), "models", "sensitivity_classifier.joblib"
            )
            if os.path.exists(default_path):
                model_path = default_path

        self.model = None
        self.model_path = model_path
        if model_path and os.path.exists(model_path):
            try:
                self.model = joblib.load(model_path)
            except Exception as e:
                print(f"Warning: Failed to load model from {model_path}: {e}")

    def _rule_based_fallback(self, asset_data: Dict[str, Any]) -> Dict[str, Any]:
        """Rule-based fallback for sensitivity classification (Not AI/ML)."""
        alg = str(asset_data.get("algorithm", "")).upper()
        exposure = str(asset_data.get("exposure", "")).lower()
        lifetime = asset_data.get("confidentiality_lifetime_years", 0) or asset_data.get("confidentiality_years", 0)

        # Basic rule-based logic
        score = 0
        if any(x in alg for x in ["RSA-3072", "RSA-4096", "AES-256", "PQC", "ML-KEM"]):
            score += 2
        
        if "internet" in exposure:
            score += 2
        elif "partner" in exposure:
            score += 1

        if isinstance(lifetime, (int, float)):
            if lifetime >= 10:
                score += 2
            elif lifetime >= 5:
                score += 1
        elif isinstance(lifetime, str):
            if "20" in lifetime or "10" in lifetime or "indefinite" in lifetime.lower():
                score += 2
            elif "5" in lifetime:
                score += 1
                
        classification = "Low"
        if score >= 5:
            classification = "Critical"
        elif score >= 3:
            classification = "High"
        elif score >= 1:
            classification = "Medium"
            
        return {
            "classification": classification,
            "confidence": 0.7,
            "reason": "Rule-based assessment based on algorithm, exposure, and lifetime (No ML model loaded)."
        }

    def predict(self, asset_data: Dict[str, Any]) -> Dict[str, Any]:
        """Predicts sensitivity using ML if available, else falls back to rule-based logic."""
        if self.model is None:
            return self._rule_based_fallback(asset_data)
            
        features = [extract_features_array(asset_data)]
        try:
            prediction = self.model.predict(features)[0]
            probabilities = self.model.predict_proba(features)[0]
            confidence = max(probabilities)
            
            # Map prediction output to string if it's numeric
            sens_map_rev = {4: "Critical", 3: "High", 2: "Medium", 1: "Low"}
            if isinstance(prediction, (int, float, type(1.0))):
                classification = sens_map_rev.get(int(prediction), "Medium")
            else:
                classification = str(prediction)
                
            return {
                "classification": classification,
                "confidence": float(confidence),
                "reason": "Predicted by ML model trained on synthetic data."
            }
        except Exception as e:
            print(f"Prediction error: {e}")
            return self._rule_based_fallback(asset_data)

    def train(self, X: Any, y: Any) -> Dict[str, Any]:
        """Trains RandomForestClassifier (demo)."""
        try:
            from sklearn.ensemble import RandomForestClassifier
            from sklearn.metrics import accuracy_score
        except ImportError:
            return {"error": "scikit-learn is required for training."}
            
        self.model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.model.fit(X, y)
        predictions = self.model.predict(X)
        accuracy = accuracy_score(y, predictions)
        return {
            "status": "success",
            "accuracy": float(accuracy),
            "message": "Model trained successfully on provided (synthetic) data."
        }
        
    def save(self, path: str):
        """Saves via joblib."""
        if self.model:
            os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
            joblib.dump(self.model, path)
            self.model_path = path

    def load(self, path: str):
        """Loads via joblib."""
        if os.path.exists(path):
            self.model = joblib.load(path)
            self.model_path = path
        else:
            raise FileNotFoundError(f"Model file not found: {path}")
