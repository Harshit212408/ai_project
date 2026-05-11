from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import Prediction, Disease
import joblib, json, os, numpy as np

predict_bp = Blueprint("predict", __name__)

# ── Load ML artefacts once at import time ─────────────────────────────────────
_BASE = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ml")
try:
    _MODEL    = joblib.load(os.path.join(_BASE, "symptom_model.pkl"))
    _ENCODER  = joblib.load(os.path.join(_BASE, "label_encoder.pkl"))
    _SYMPTOMS = joblib.load(os.path.join(_BASE, "symptoms_list.pkl"))
    _MODEL_READY = True
except FileNotFoundError:
    _MODEL_READY = False
    _SYMPTOMS    = []

# ── Symptom categories for the UI ─────────────────────────────────────────────
SYMPTOM_CATEGORIES = {
    "🌡️ General": [
        "fever", "high_fever", "chills", "sweating",
        "fatigue", "weakness", "loss_of_appetite",
    ],
    "🫁 Respiratory": [
        "cough", "dry_cough", "wet_cough", "sore_throat",
        "runny_nose", "nasal_congestion", "sneezing",
        "shortness_of_breath", "difficulty_breathing", "wheezing",
    ],
    "🤕 Pain": [
        "headache", "severe_headache", "body_aches", "muscle_pain",
        "joint_pain", "chest_pain", "abdominal_pain", "stomach_pain",
        "back_pain", "eye_pain",
    ],
    "🤢 Digestive": [
        "nausea", "vomiting", "diarrhea",
    ],
    "🧠 Neurological": [
        "dizziness", "sensitivity_to_light", "sensitivity_to_sound",
        "blurred_vision", "loss_of_smell", "loss_of_taste",
    ],
    "❤️ Cardiac": [
        "rapid_heartbeat", "palpitations",
    ],
    "🩺 Metabolic": [
        "increased_thirst", "frequent_urination",
    ],
    "🌿 Skin / Other": [
        "skin_rash", "itching", "watery_eyes",
        "swollen_lymph_nodes",
    ],
}


@predict_bp.route("/predict", methods=["GET"])
@login_required
def symptom_input():
    return render_template(
        "predict.html",
        categories=SYMPTOM_CATEGORIES,
        model_ready=_MODEL_READY,
    )


@predict_bp.route("/predict", methods=["POST"])
@login_required
def run_prediction():
    if not _MODEL_READY:
        flash("ML model not found. Please run ml/train_model.py first.", "danger")
        return redirect(url_for("predict.symptom_input"))

    selected = request.form.getlist("symptoms")
    if len(selected) < 2:
        flash("Please select at least 2 symptoms for an accurate prediction.", "warning")
        return redirect(url_for("predict.symptom_input"))

    # Build feature vector
    vec = np.array([[1 if s in selected else 0 for s in _SYMPTOMS]])
    proba = _MODEL.predict_proba(vec)[0]
    top_idx = int(np.argmax(proba))
    disease_name = _ENCODER.inverse_transform([top_idx])[0]
    confidence   = float(proba[top_idx])

    # Top-3 alternatives
    top3_idx  = np.argsort(proba)[::-1][:3]
    top3 = [
        {"disease": _ENCODER.inverse_transform([i])[0], "prob": round(float(proba[i]) * 100, 1)}
        for i in top3_idx
    ]

    # Look up disease details
    disease_obj = Disease.query.filter_by(name=disease_name).first()

    # Persist prediction
    pred = Prediction(
        user_id=current_user.id,
        disease_id=disease_obj.id if disease_obj else None,
        symptoms_json=json.dumps(selected),
        predicted_disease=disease_name,
        confidence_score=confidence,
    )
    db.session.add(pred)
    db.session.commit()

    return render_template(
        "result.html",
        prediction=pred,
        disease=disease_obj,
        top3=top3,
        selected_symptoms=selected,
    )


@predict_bp.route("/predict/result/<int:pred_id>")
@login_required
def view_result(pred_id):
    pred = Prediction.query.filter_by(id=pred_id, user_id=current_user.id).first_or_404()
    disease_obj = Disease.query.filter_by(name=pred.predicted_disease).first()
    return render_template("result.html", prediction=pred, disease=disease_obj,
                           top3=[], selected_symptoms=pred.symptoms_list())
