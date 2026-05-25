/**
 * ml/train_model.js
 * Trains a Random Forest classifier for disease prediction.
 * Run once: node ml/train_model.js
 */

'use strict';

const { RandomForestClassifier } = require('ml-random-forest');
const fs = require('fs');
const path = require('path');
const { SYMPTOMS, DISEASE_SYMPTOMS } = require('./disease_data');

// ── Symptom vocabulary ────────────────────────────────────────────────────────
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

// ── Per-disease symptom probabilities ─────────────────────────────────────────
const DISEASE_SYMPTOMS = {
  Influenza: {
    fever: 0.95, high_fever: 0.70, chills: 0.80,
    cough: 0.85, dry_cough: 0.70, body_aches: 0.90,
    muscle_pain: 0.85, fatigue: 0.95, headache: 0.80,
    sore_throat: 0.60, loss_of_appetite: 0.65,
    sweating: 0.50, weakness: 0.70,
  },
  'Common Cold': {
    runny_nose: 0.95, sore_throat: 0.85, cough: 0.80,
    nasal_congestion: 0.90, sneezing: 0.85, fatigue: 0.55,
    headache: 0.50, fever: 0.20, watery_eyes: 0.60,
    loss_of_smell: 0.50, loss_of_taste: 0.40,
  },
  Typhoid: {
    high_fever: 0.95, headache: 0.85, abdominal_pain: 0.80,
    loss_of_appetite: 0.85, weakness: 0.90, fatigue: 0.90,
    diarrhea: 0.65, nausea: 0.75, fever: 0.90,
    sweating: 0.60, back_pain: 0.50,
  },
  Dengue: {
    high_fever: 0.95, severe_headache: 0.90, joint_pain: 0.90,
    muscle_pain: 0.90, skin_rash: 0.75, eye_pain: 0.80,
    fatigue: 0.85, nausea: 0.75, vomiting: 0.65,
    loss_of_appetite: 0.75, sweating: 0.60,
  },
  Malaria: {
    high_fever: 0.95, chills: 0.95, sweating: 0.90,
    headache: 0.85, nausea: 0.80, vomiting: 0.70,
    muscle_pain: 0.75, fatigue: 0.85, diarrhea: 0.50,
    weakness: 0.70, joint_pain: 0.50,
  },
  Pneumonia: {
    fever: 0.85, wet_cough: 0.90, chest_pain: 0.85,
    shortness_of_breath: 0.90, difficulty_breathing: 0.85,
    fatigue: 0.85, chills: 0.80, wheezing: 0.55,
    cough: 0.90, weakness: 0.70, loss_of_appetite: 0.60,
  },
  Diabetes: {
    increased_thirst: 0.98, frequent_urination: 0.98,
    fatigue: 0.85, blurred_vision: 0.75, weakness: 0.80,
    dizziness: 0.50, loss_of_appetite: 0.30, nausea: 0.30,
  },
  Hypertension: {
    headache: 0.80, dizziness: 0.75, chest_pain: 0.65,
    rapid_heartbeat: 0.70, palpitations: 0.70, fatigue: 0.60,
    blurred_vision: 0.55, nausea: 0.40, back_pain: 0.45,
  },
  Migraine: {
    severe_headache: 0.98, nausea: 0.85, vomiting: 0.70,
    sensitivity_to_light: 0.95, sensitivity_to_sound: 0.90,
    dizziness: 0.75, fatigue: 0.65, eye_pain: 0.50,
    weakness: 0.50,
  },
  Gastroenteritis: {
    nausea: 0.95, vomiting: 0.90, diarrhea: 0.95,
    abdominal_pain: 0.90, stomach_pain: 0.85, fatigue: 0.75,
    fever: 0.60, weakness: 0.65, loss_of_appetite: 0.70,
  },
  Allergy: {
    runny_nose: 0.90, itching: 0.95, skin_rash: 0.80,
    sneezing: 0.95, nasal_congestion: 0.85, watery_eyes: 0.90,
    cough: 0.50, fatigue: 0.40, headache: 0.40,
  },
  Bronchitis: {
    cough: 0.98, wet_cough: 0.90, chest_pain: 0.75,
    shortness_of_breath: 0.75, fatigue: 0.80, fever: 0.55,
    sore_throat: 0.65, wheezing: 0.70, weakness: 0.60,
    difficulty_breathing: 0.60,
  },
};

const SAMPLES_PER_DISEASE = 200;
const NOISE_PROB = 0.07;

// ── Simple seeded pseudo-random (mulberry32) for reproducibility ───────────────
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function generateDataset() {
  const rand = mulberry32(42);
  const classes = Object.keys(DISEASE_SYMPTOMS);
  const X = [];
  const y = [];

  for (const disease of classes) {
    const symptomProbs = DISEASE_SYMPTOMS[disease];
    for (let i = 0; i < SAMPLES_PER_DISEASE; i++) {
      const row = SYMPTOMS.map(s => (rand() < (symptomProbs[s] ?? NOISE_PROB) ? 1 : 0));
      X.push(row);
      y.push(classes.indexOf(disease));
    }
  }
  return { X, y, classes };
}

function train() {
  console.log('Generating training dataset...');
  const { X, y, classes } = generateDataset();
  console.log(`  ${X.length} samples × ${SYMPTOMS.length} features × ${classes.length} classes`);

  console.log('Training Random Forest...');
  const clf = new RandomForestClassifier({
    nEstimators: 50,
    seed: 42,
    replacement: true,
    maxFeatures: Math.floor(Math.sqrt(SYMPTOMS.length)),
  });

  clf.train(X, y);

  // Quick accuracy check on training data
  const preds = clf.predict(X);
  const correct = preds.filter((p, i) => p === y[i]).length;
  console.log(`Training accuracy: ${((correct / y.length) * 100).toFixed(1)}%`);

  const outDir = path.join(__dirname);
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(path.join(outDir, 'model.json'), JSON.stringify(clf.toJSON()));
  fs.writeFileSync(
    path.join(outDir, 'metadata.json'),
    JSON.stringify({ symptoms: SYMPTOMS, classes }),
  );

  console.log('Saved model artefacts to ml/');
  console.log('  ml/model.json');
  console.log('  ml/metadata.json');
}

train();
