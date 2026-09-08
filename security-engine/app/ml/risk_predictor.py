import os
import joblib
from typing import Dict, Any, Optional

try:
    from app.ml.feature_engineering import extract_features_array, FEATURE_NAMES
except ImportError:
    from .feature_engineering import extract_features_array, FEATURE_NAMES

class RiskPredictor:
    """
    ML risk prediction model wrapper.
    Provides ADVISORY predictions which enrich but never override 
    the deterministic risk_engine score.
    """
    def __init__(self, model_path: Optional[str] = None):
        """
        Initializes the RiskPredictor, loading the GradientBoosting model if available.
        """
        if not model_path:
            # Default to the expected path in app/ml/models
            model_path = os.path.join(
                os.path.dirname(__file__), "models", "risk_predictor.joblib"
            )
        
        self.model_path = model_path
        self.model = None
        
        if os.path.exists(self.model_path):
            try:
                self.model = joblib.load(self.model_path)
            except Exception as e:
                print(f"Failed to load ML model from {self.model_path}: {e}")
                
    def is_loaded(self) -> bool:
        """Check if the ML model was successfully loaded."""
        return self.model is not None
        
    def predict(self, asset_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict risk category and score for the given asset data.
        """
        if not self.is_loaded():
            return {
                "ml_risk_category": "Unknown",
                "ml_confidence": 0.0,
                "ml_risk_score": 0,
                "feature_importances": [],
                "model_type": "rule_based_fallback",
                "is_demo_model": False,
                "note": "ML model could not be loaded, using rule-based fallback"
            }
            
        try:
            # Prepare data
            # map confidentiality_years if needed
            if "confidentiality_years" in asset_data and "confidentiality_lifetime_years" not in asset_data:
                asset_data["confidentiality_lifetime_years"] = asset_data["confidentiality_years"]
                
            features = extract_features_array(asset_data)
            
            # Predict
            pred_class = self.model.predict([features])[0]
            probas = self.model.predict_proba([features])[0]
            confidence = max(probas)
            
            # Extract feature importances if available
            importances = []
            if hasattr(self.model, "feature_importances_"):
                fi = self.model.feature_importances_
                importances = [
                    {"feature": fname, "importance": float(imp)}
                    for fname, imp in zip(FEATURE_NAMES, fi)
                ]
                importances.sort(key=lambda x: x["importance"], reverse=True)
                
            # ML risk score mapping
            score_map = {
                "Critical": 90,
                "High": 70,
                "Medium": 50,
                "Low": 25
            }
            base_score = score_map.get(pred_class, 50)
            
            # Adjust score slightly by confidence just to show it's dynamic
            adjusted_score = base_score * (0.8 + 0.2 * confidence)
            ml_risk_score = min(max(int(adjusted_score), 0), 100)
            
            return {
                "ml_risk_category": pred_class,
                "ml_confidence": float(confidence),
                "ml_risk_score": ml_risk_score,
                "feature_importances": importances,
                "model_type": "GradientBoostingClassifier",
                "is_demo_model": True,
                "note": "Trained on synthetic demonstration data"
            }
        except Exception as e:
            return {
                "ml_risk_category": "Unknown",
                "ml_confidence": 0.0,
                "ml_risk_score": 0,
                "feature_importances": [],
                "model_type": "rule_based_fallback",
                "is_demo_model": False,
                "note": f"Error during prediction: {e}"
            }
