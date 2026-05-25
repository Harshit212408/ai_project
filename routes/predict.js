'use strict';

const express = require('express');
const { RandomForestClassifier } = require('ml-random-forest');
const fs = require('fs');
const path = require('path');
const db = require('../db/database');
const { requireLogin } = require('../middleware/auth');
const { DISEASE_SYMPTOMS } = require('../ml/disease_data');

const router = express.Router();

// ── Load ML artefacts once at startup ─────────────────────────────────────────
const ML_DIR = path.join(__dirname, '..', 'ml');
let MODEL = null;
let SYMPTOMS = [];
let CLASSES = [];
let MODEL_READY = false;

try {
  const modelJSON = JSON.parse(fs.readFileSync(path.join(ML_DIR, 'model.json'), 'utf8'));
  const meta = JSON.parse(fs.readFileSync(path.join(ML_DIR, 'metadata.json'), 'utf8'));
  MODEL = RandomForestClassifier.load(modelJSON);
  SYMPTOMS = meta.symptoms;
  CLASSES = meta.classes;
  MODEL_READY = true;
  console.log('✓ ML model loaded');
} catch (e) {
  console.warn('⚠ ML model not loaded; using symptom rules instead.');
  MODEL_READY = true;
}

// ── Symptom categories for the UI ─────────────────────────────────────────────
const SYMPTOM_CATEGORIES = {
  '🌡️ General': ['fever','high_fever','chills','sweating','fatigue','weakness','loss_of_appetite'],
  '🫁 Respiratory': ['cough','dry_cough','wet_cough','sore_throat','runny_nose','nasal_congestion','sneezing','shortness_of_breath','difficulty_breathing','wheezing'],
  '🤕 Pain': ['headache','severe_headache','body_aches','muscle_pain','joint_pain','chest_pain','abdominal_pain','stomach_pain','back_pain','eye_pain'],
  '🤢 Digestive': ['nausea','vomiting','diarrhea'],
  '🧠 Neurological': ['dizziness','sensitivity_to_light','sensitivity_to_sound','blurred_vision','loss_of_smell','loss_of_taste'],
  '❤️ Cardiac': ['rapid_heartbeat','palpitations'],
  '🩺 Metabolic': ['increased_thirst','frequent_urination'],
  '🌿 Skin / Other': ['skin_rash','itching','watery_eyes','swollen_lymph_nodes'],
};

function computeTopDiseaseScores(selected) {
  const selectedSet = new Set(selected);
  return Object.entries(DISEASE_SYMPTOMS).map(([disease, weights]) => {
    const matchScore = Object.entries(weights).reduce((sum, [symptom, weight]) => {
      return sum + (selectedSet.has(symptom) ? weight : 0);
    }, 0);
    const maxScore = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    return { disease, score: maxScore ? matchScore / maxScore : 0 };
  });
}

function formatDateTime(value) {
  if (!value) return 'Unknown date';
  const normalized = typeof value === 'string' ? value.replace(' ', 'T') : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return String(value);
  return `${date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
}

// GET /predict
router.get('/predict', requireLogin, (req, res) => {
  res.render('predict', { categories: SYMPTOM_CATEGORIES, modelReady: MODEL_READY });
});

// POST /predict
router.post('/predict', requireLogin, (req, res) => {
  if (!MODEL_READY) {
    req.flash('danger', 'ML model not found. Please run: node ml/train_model.js');
    return res.redirect('/predict');
  }

  let selected = req.body.symptoms || [];
  if (!Array.isArray(selected)) selected = [selected];

  if (selected.length < 2) {
    req.flash('warning', 'Please select at least 2 symptoms for an accurate prediction.');
    return res.redirect('/predict');
  }

  const scores = computeTopDiseaseScores(selected);
  scores.sort((a, b) => b.score - a.score);

  let diseaseName = scores[0].disease;
  let confidence = scores[0].score;
  let lowConfidenceWarning = confidence < 0.35
    ? 'Low confidence – the symptoms do not closely match a single condition. Please visit a doctor for a proper diagnosis.'
    : null;
  let specialVerdict = null;

  let top3 = scores
    .slice(0, 3)
    .map(item => ({ disease: item.disease, prob: Math.round(item.score * 1000) / 10 }));

  // Second-layer rule: for very mild symptom selections, prefer "Common Cold" verdict
  const mildSymptomsSet = new Set(['runny_nose', 'sore_throat', 'sneezing', 'nasal_congestion', 'watery_eyes', 'cough', 'dry_cough']);
  if (selected.length > 0 && selected.length <= 3 && selected.every(s => mildSymptomsSet.has(s))) {
    diseaseName = 'Common Cold';
    confidence = 0.9;
    lowConfidenceWarning = null;
    specialVerdict = 'Most likely a common cold based on the mild symptoms you selected.';

    // Ensure top3 lists Common Cold first, then the next two best matches
    const others = scores.filter(s => s.disease !== 'Common Cold').slice(0, 2).map(item => ({ disease: item.disease, prob: Math.round(item.score * 1000) / 10 }));
    top3 = [{ disease: 'Common Cold', prob: Math.round(confidence * 1000) / 10 }, ...others];
  }

  // Look up disease details
  const diseaseObj = db.get('SELECT * FROM diseases WHERE name = ?', [diseaseName]);

  // Demographics from form
  const age = parseInt(req.body.age, 10) || null;
  const sex = req.body.sex || 'unknown';
  const pregnancy = req.body.pregnancy === 'true' || req.body.pregnancy === 'on';
  let comorbidities = req.body.comorbidities || [];
  if (!Array.isArray(comorbidities) && comorbidities) comorbidities = [comorbidities];

  // Determine triage recommendation
  const severityLevel = diseaseObj ? (diseaseObj.severity_level || 'Unknown') : 'Unknown';
  const hasBreathing = selected.includes('shortness_of_breath') || selected.includes('difficulty_breathing');
  let triage = 'Home care';
  let contactSuggestion = 'Rest, follow the suggested next steps, and consult a doctor if symptoms worsen.';

  if (hasBreathing || severityLevel === 'Severe') {
    triage = 'Emergency';
    contactSuggestion = 'Call India emergency number 112 or go to the nearest hospital immediately.';
  } else if (confidence < 0.5 || age >= 60 || pregnancy || (comorbidities && comorbidities.length > 0) || severityLevel === 'Moderate') {
    triage = 'Visit GP';
    contactSuggestion = 'Visit a local clinic or GP. For remote options, consider a teleconsultation service.';
  }

  // Persist prediction
  db.run(
    `INSERT INTO predictions (user_id, disease_id, symptoms_json, predicted_disease, confidence_score)
     VALUES (?, ?, ?, ?, ?)`,
    [
      req.session.userId,
      diseaseObj ? diseaseObj.id : null,
      JSON.stringify({ symptoms: selected, demographics: { age, sex, pregnancy, comorbidities }, triage, contactSuggestion }),
      diseaseName,
      confidence,
    ],
  );
  const pred = db.get(
    'SELECT * FROM predictions WHERE user_id = ? ORDER BY id DESC LIMIT 1',
    [req.session.userId],
  );

  pred.createdAtFormatted = formatDateTime(pred.created_at || new Date().toISOString());
  const severity = diseaseObj ? diseaseObj.severity_level : 'Unknown';

  res.render('result', {
    prediction: pred,
    disease: diseaseObj,
    top3,
    selectedSymptoms: selected,
    confidencePercent: Math.round(confidence * 1000) / 10,
    severity,
    lowConfidenceWarning,
    specialVerdict,
    demographics: { age, sex, pregnancy, comorbidities },
    triage,
    contactSuggestion,
  });
});

// GET /predict/result/:id  (view saved result)
router.get('/predict/result/:id', requireLogin, (req, res) => {
  const pred = db.get(
    'SELECT * FROM predictions WHERE id = ? AND user_id = ?',
    [req.params.id, req.session.userId],
  );
  if (!pred) return res.status(404).render('404');

  const diseaseObj = db.get('SELECT * FROM diseases WHERE name = ?', [pred.predicted_disease]);
  const parsed = (() => {
    try { return JSON.parse(pred.symptoms_json || 'null'); } catch (e) { return null; }
  })();
  let selectedSymptoms = [];
  let demographics = null;
  let triage = null;
  let contactSuggestion = null;
  if (Array.isArray(parsed)) {
    selectedSymptoms = parsed;
  } else if (parsed && typeof parsed === 'object') {
    selectedSymptoms = parsed.symptoms || [];
    demographics = parsed.demographics || null;
    triage = parsed.triage || null;
    contactSuggestion = parsed.contactSuggestion || parsed.triage_contact || null;
  }

  const confidencePercent = Math.round(pred.confidence_score * 1000) / 10;
  const severity = diseaseObj ? diseaseObj.severity_level : 'Unknown';
  pred.createdAtFormatted = formatDateTime(pred.created_at || new Date().toISOString());

  res.render('result', {
    prediction: pred,
    disease: diseaseObj,
    top3: [],
    selectedSymptoms,
    confidencePercent,
    severity,
    lowConfidenceWarning: null,
    specialVerdict: null,
    demographics,
    triage,
    contactSuggestion,
  });
});

module.exports = router;
