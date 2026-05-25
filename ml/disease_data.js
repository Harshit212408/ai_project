'use strict';

const SYMPTOMS = [
  'fever', 'high_fever', 'chills', 'sweating',
  'cough', 'dry_cough', 'wet_cough', 'sore_throat',
  'runny_nose', 'nasal_congestion', 'sneezing',
  'headache', 'severe_headache', 'body_aches', 'muscle_pain',
  'joint_pain', 'fatigue', 'weakness', 'nausea', 'vomiting',
  'diarrhea', 'abdominal_pain', 'stomach_pain', 'chest_pain',
  'shortness_of_breath', 'difficulty_breathing', 'wheezing',
  'skin_rash', 'itching', 'watery_eyes', 'eye_pain',
  'increased_thirst', 'frequent_urination', 'blurred_vision',
  'dizziness', 'loss_of_appetite', 'sensitivity_to_light',
  'sensitivity_to_sound', 'rapid_heartbeat', 'palpitations',
  'back_pain', 'swollen_lymph_nodes', 'loss_of_smell', 'loss_of_taste',
];

const DISEASE_SYMPTOMS = {
  Influenza: {
    fever: 0.9, high_fever: 0.9, chills: 0.75,
    cough: 0.8, dry_cough: 0.7, body_aches: 0.95,
    muscle_pain: 0.95, fatigue: 0.95, headache: 0.85,
    sore_throat: 0.7, loss_of_appetite: 0.7,
    sweating: 0.55, weakness: 0.75,
  },
  'Common Cold': {
    runny_nose: 0.98, sore_throat: 0.9, cough: 0.75,
    nasal_congestion: 0.95, sneezing: 0.95, fatigue: 0.4,
    headache: 0.4, fever: 0.15, watery_eyes: 0.65,
    loss_of_smell: 0.5, loss_of_taste: 0.35,
  },
  Typhoid: {
    high_fever: 0.95, headache: 0.85, abdominal_pain: 0.85,
    loss_of_appetite: 0.9, weakness: 0.95, fatigue: 0.9,
    diarrhea: 0.7, nausea: 0.75, fever: 0.9,
    sweating: 0.6, back_pain: 0.55,
  },
  Dengue: {
    high_fever: 0.95, severe_headache: 0.95, joint_pain: 0.95,
    muscle_pain: 0.9, skin_rash: 0.9, eye_pain: 0.85,
    fatigue: 0.75, nausea: 0.6, vomiting: 0.55,
    loss_of_appetite: 0.75, sweating: 0.65,
  },
  Malaria: {
    high_fever: 0.8, chills: 0.75, sweating: 0.75,
    headache: 0.6, nausea: 0.55, vomiting: 0.5,
    muscle_pain: 0.55, fatigue: 0.6, diarrhea: 0.3,
    weakness: 0.5, joint_pain: 0.4,
  },
  Pneumonia: {
    fever: 0.9, wet_cough: 0.95, chest_pain: 0.9,
    shortness_of_breath: 0.95, difficulty_breathing: 0.9,
    fatigue: 0.85, chills: 0.8, wheezing: 0.7,
    cough: 0.9, weakness: 0.75, loss_of_appetite: 0.65,
  },
  Diabetes: {
    increased_thirst: 0.98, frequent_urination: 0.98,
    fatigue: 0.85, blurred_vision: 0.75, weakness: 0.8,
    dizziness: 0.5, loss_of_appetite: 0.3, nausea: 0.3,
  },
  Hypertension: {
    headache: 0.8, dizziness: 0.75, chest_pain: 0.65,
    rapid_heartbeat: 0.7, palpitations: 0.7, fatigue: 0.6,
    blurred_vision: 0.55, nausea: 0.4, back_pain: 0.45,
  },
  Migraine: {
    severe_headache: 0.98, nausea: 0.85, vomiting: 0.7,
    sensitivity_to_light: 0.95, sensitivity_to_sound: 0.9,
    dizziness: 0.75, fatigue: 0.65, eye_pain: 0.5,
    weakness: 0.5,
  },
  Gastroenteritis: {
    nausea: 0.95, vomiting: 0.9, diarrhea: 0.95,
    abdominal_pain: 0.9, stomach_pain: 0.85, fatigue: 0.75,
    fever: 0.6, weakness: 0.65, loss_of_appetite: 0.7,
  },
  Allergy: {
    runny_nose: 0.9, itching: 0.95, skin_rash: 0.9,
    sneezing: 0.95, nasal_congestion: 0.9, watery_eyes: 0.9,
    cough: 0.35, fatigue: 0.25, headache: 0.25,
  },
  Bronchitis: {
    cough: 0.95, wet_cough: 0.9, chest_pain: 0.7,
    shortness_of_breath: 0.8, fatigue: 0.75, fever: 0.55,
    sore_throat: 0.65, wheezing: 0.85, weakness: 0.6,
    difficulty_breathing: 0.8,
  },
};

module.exports = { SYMPTOMS, DISEASE_SYMPTOMS };
