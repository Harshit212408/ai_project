'use strict';

/**
 * db/seed.js
 * Populates the diseases table on first run (same data as the old Python seed).
 */

const db = require('./database');

const DISEASES = [
  {
    name: 'Influenza',
    description: 'A seasonal viral infection of the respiratory tract with fever, body aches, cough and fatigue.',
    general_advice: 'Rest, drink warm fluids, use paracetamol if needed, and consult a nearby doctor if fever persists.',
    severity_level: 'Moderate',
  },
  {
    name: 'Common Cold',
    description: 'A mild upper respiratory infection causing runny nose, sore throat, sneezing and cough.',
    general_advice: 'Stay hydrated, try steam inhalation or saline drops, take light rest, and see a local doctor if symptoms worsen.',
    severity_level: 'Mild',
  },
  {
    name: 'Typhoid',
    description: 'A bacterial infection from contaminated food or water that is still seen in many parts of India.',
    general_advice: 'Visit a nearby clinic quickly, take prescribed antibiotics, drink boiled or treated water, and maintain good hygiene.',
    severity_level: 'Severe',
  },
  {
    name: 'Dengue',
    description: 'A mosquito-borne viral fever common in India, causing high fever, headache and joint pain.',
    general_advice: 'See a doctor or local health centre, drink plenty of fluids, avoid aspirin and monitor for warning signs.',
    severity_level: 'Severe',
  },
  {
    name: 'Malaria',
    description: 'A parasitic fever spread by mosquitoes, often seen in humid and rural Indian regions.',
    general_advice: 'Seek medical help at the first sign of fever, take the full antimalarial course, and use ORS to stay hydrated.',
    severity_level: 'Severe',
  },
  {
    name: 'Pneumonia',
    description: 'An infection in the lungs that often follows a cold or cough and can cause difficulty breathing and chest pain.',
    general_advice: 'Consult a doctor, use prescribed antibiotics for bacterial pneumonia, keep warm and stay well hydrated.',
    severity_level: 'Severe',
  },
  {
    name: 'Diabetes',
    description: 'A chronic condition affecting blood sugar control, which is increasingly common in Indian adults.',
    general_advice: 'Consult a doctor, monitor blood sugar regularly, follow a healthy diet and exercise plan, and manage stress.',
    severity_level: 'Chronic',
  },
  {
    name: 'Hypertension',
    description: 'High blood pressure that may arise from diet, stress, and lifestyle factors common in modern Indian life.',
    general_advice: 'Reduce salt intake, exercise regularly, manage stress, and take medication as prescribed by a physician.',
    severity_level: 'Chronic',
  },
  {
    name: 'Migraine',
    description: 'A severe headache disorder often triggered by stress, strong smells, glare, or lack of sleep.',
    general_advice: 'Rest in a quiet, dark place, avoid known triggers, and consult a doctor if headaches are frequent or disabling.',
    severity_level: 'Moderate',
  },
  {
    name: 'Gastroenteritis',
    description: 'An infection of the stomach and intestines, often caused by contaminated food or water.',
    general_advice: 'Drink plenty of fluids or ORS, eat light bland meals, and see a doctor if dehydration or persistent symptoms occur.',
    severity_level: 'Mild',
  },
  {
    name: 'Allergy',
    description: 'An immune reaction to dust, pollen, food, or other environmental triggers.',
    general_advice: 'Avoid triggers, use antihistamines if needed, and consult a doctor if symptoms worsen or persist.',
    severity_level: 'Mild',
  },
  {
    name: 'Bronchitis',
    description: 'Inflammation of the airways causing cough, mucus and chest discomfort, often seen in seasonal infections.',
    general_advice: 'Rest, drink warm fluids, use steam inhalation, and see a doctor if cough lasts more than a few weeks.',
    severity_level: 'Moderate',
  },
];

function seedDiseases() {
  const existing = db.get('SELECT COUNT(*) as cnt FROM diseases');
  if (existing && existing.cnt > 0) return;

  for (const d of DISEASES) {
    db.run(
      'INSERT INTO diseases (name, description, general_advice, severity_level) VALUES (?, ?, ?, ?)',
      [d.name, d.description, d.general_advice, d.severity_level],
    );
  }
  console.log(`Seeded ${DISEASES.length} diseases.`);
}

module.exports = { seedDiseases };
