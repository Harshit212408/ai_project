#!/usr/bin/env python3
"""
Train a Random Forest classifier for disease prediction.
Run once from the project root:  python ml/train_model.py
"""

import os
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib

# ── Symptom vocabulary ────────────────────────────────────────────────────────
SYMPTOMS = [
    "fever", "high_fever", "chills", "sweating",
    "cough", "dry_cough", "wet_cough", "sore_throat",
    "runny_nose", "nasal_congestion", "sneezing",
    "headache", "severe_headache", "body_aches", "muscle_pain",
    "joint_pain", "fatigue", "weakness", "nausea", "vomiting",
    "diarrhea", "abdominal_pain", "stomach_pain", "chest_pain",
    "shortness_of_breath", "difficulty_breathing", "wheezing",
    "skin_rash", "itching", "watery_eyes", "eye_pain",
    "increased_thirst", "frequent_urination", "blurred_vision",
    "dizziness", "loss_of_appetite", "sensitivity_to_light",
    "sensitivity_to_sound", "rapid_heartbeat", "palpitations",
    "back_pain", "swollen_lymph_nodes", "loss_of_smell", "loss_of_taste",
]

# ── Per-disease symptom probabilities ─────────────────────────────────────────
DISEASE_SYMPTOMS = {
    "Influenza": {
        "fever": 0.95, "high_fever": 0.70, "chills": 0.80,
        "cough": 0.85, "dry_cough": 0.70, "body_aches": 0.90,
        "muscle_pain": 0.85, "fatigue": 0.95, "headache": 0.80,
        "sore_throat": 0.60, "loss_of_appetite": 0.65,
        "sweating": 0.50, "weakness": 0.70,
    },
    "Common Cold": {
        "runny_nose": 0.95, "sore_throat": 0.85, "cough": 0.80,
        "nasal_congestion": 0.90, "sneezing": 0.85, "fatigue": 0.55,
        "headache": 0.50, "fever": 0.20, "watery_eyes": 0.60,
        "loss_of_smell": 0.50, "loss_of_taste": 0.40,
    },
    "Typhoid": {
        "high_fever": 0.95, "headache": 0.85, "abdominal_pain": 0.80,
        "loss_of_appetite": 0.85, "weakness": 0.90, "fatigue": 0.90,
        "diarrhea": 0.65, "nausea": 0.75, "fever": 0.90,
        "sweating": 0.60, "back_pain": 0.50,
    },
    "Dengue": {
        "high_fever": 0.95, "severe_headache": 0.90, "joint_pain": 0.90,
        "muscle_pain": 0.90, "skin_rash": 0.75, "eye_pain": 0.80,
        "fatigue": 0.85, "nausea": 0.75, "vomiting": 0.65,
        "loss_of_appetite": 0.75, "sweating": 0.60,
    },
    "Malaria": {
        "high_fever": 0.95, "chills": 0.95, "sweating": 0.90,
        "headache": 0.85, "nausea": 0.80, "vomiting": 0.70,
        "muscle_pain": 0.75, "fatigue": 0.85, "diarrhea": 0.50,
        "weakness": 0.70, "joint_pain": 0.50,
    },
    "Pneumonia": {
        "fever": 0.85, "wet_cough": 0.90, "chest_pain": 0.85,
        "shortness_of_breath": 0.90, "difficulty_breathing": 0.85,
        "fatigue": 0.85, "chills": 0.80, "wheezing": 0.55,
        "cough": 0.90, "weakness": 0.70, "loss_of_appetite": 0.60,
    },
    "Diabetes": {
        "increased_thirst": 0.98, "frequent_urination": 0.98,
        "fatigue": 0.85, "blurred_vision": 0.75, "weakness": 0.80,
        "dizziness": 0.50, "loss_of_appetite": 0.30, "nausea": 0.30,
    },
    "Hypertension": {
        "headache": 0.80, "dizziness": 0.75, "chest_pain": 0.65,
        "rapid_heartbeat": 0.70, "palpitations": 0.70, "fatigue": 0.60,
        "blurred_vision": 0.55, "nausea": 0.40, "back_pain": 0.45,
    },
    "Migraine": {
        "severe_headache": 0.98, "nausea": 0.85, "vomiting": 0.70,
        "sensitivity_to_light": 0.95, "sensitivity_to_sound": 0.90,
        "dizziness": 0.75, "fatigue": 0.65, "eye_pain": 0.50,
        "weakness": 0.50,
    },
    "Gastroenteritis": {
        "nausea": 0.95, "vomiting": 0.90, "diarrhea": 0.95,
        "abdominal_pain": 0.90, "stomach_pain": 0.85, "fatigue": 0.75,
        "fever": 0.60, "weakness": 0.65, "loss_of_appetite": 0.70,
    },
    "Allergy": {
        "runny_nose": 0.90, "itching": 0.95, "skin_rash": 0.80,
        "sneezing": 0.95, "nasal_congestion": 0.85, "watery_eyes": 0.90,
        "cough": 0.50, "fatigue": 0.40, "headache": 0.40,
    },
    "Bronchitis": {
        "cough": 0.98, "wet_cough": 0.90, "chest_pain": 0.75,
        "shortness_of_breath": 0.75, "fatigue": 0.80, "fever": 0.55,
        "sore_throat": 0.65, "wheezing": 0.70, "weakness": 0.60,
        "difficulty_breathing": 0.60,
    },
}

SAMPLES_PER_DISEASE = 400
NOISE_PROB = 0.07


def generate_dataset():
    rows, labels = [], []
    rng = np.random.default_rng(42)
    for disease, symptom_probs in DISEASE_SYMPTOMS.items():
        for _ in range(SAMPLES_PER_DISEASE):
            row = [
                int(rng.random() < symptom_probs.get(s, NOISE_PROB))
                for s in SYMPTOMS
            ]
            rows.append(row)
            labels.append(disease)
    X = pd.DataFrame(rows, columns=SYMPTOMS)
    y = pd.Series(labels)
    return X, y


def train():
    print("Generating training dataset...")
    X, y = generate_dataset()
    print(f"    {len(X)} samples  x  {len(SYMPTOMS)} features  x  {y.nunique()} classes")

    le = LabelEncoder()
    y_enc = le.fit_transform(y)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y_enc, test_size=0.20, random_state=42, stratify=y_enc
    )

    print("Training Random Forest...")
    clf = RandomForestClassifier(
        n_estimators=200, max_depth=None,
        min_samples_split=4, random_state=42, n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    acc = accuracy_score(y_test, clf.predict(X_test))
    print(f"Test accuracy: {acc:.2%}\n")
    print(classification_report(y_test, clf.predict(X_test), target_names=le.classes_))

    os.makedirs("ml", exist_ok=True)
    joblib.dump(clf, "ml/symptom_model.pkl")
    joblib.dump(le,  "ml/label_encoder.pkl")
    joblib.dump(SYMPTOMS, "ml/symptoms_list.pkl")
    print("Saved model artefacts to ml/")


if __name__ == "__main__":
    train()
