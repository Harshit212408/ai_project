'use strict';

const express = require('express');
const db = require('../db/database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();
const PER_PAGE = 8;

function formatDate(value) {
  if (!value) return 'Unknown date';
  const normalized = typeof value === 'string' ? value.replace(' ', 'T') : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}

// GET /history
router.get('/history', requireLogin, (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const offset = (page - 1) * PER_PAGE;
  const userId = req.session.userId;

  const total = db.get('SELECT COUNT(*) as cnt FROM predictions WHERE user_id = ?', [userId]).cnt;
  const predictions = db.all(
    'SELECT * FROM predictions WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [userId, PER_PAGE, offset],
  ).map(pred => {
    const disease = db.get('SELECT * FROM diseases WHERE id = ?', [pred.disease_id]);
    let selectedSymptoms = [];
    let demographics = null;
    try {
      const parsed = JSON.parse(pred.symptoms_json || 'null');
      if (Array.isArray(parsed)) selectedSymptoms = parsed;
      else if (parsed && typeof parsed === 'object') {
        selectedSymptoms = parsed.symptoms || [];
        demographics = parsed.demographics || null;
      }
    } catch (e) {
      selectedSymptoms = [];
    }
    if (disease && !disease.severity_level) disease.severity_level = 'Unknown';
    return {
      ...pred,
      disease,
      selectedSymptoms,
      demographics,
      confidencePercent: Math.round(pred.confidence_score * 1000) / 10,
      createdAtFormatted: formatDate(pred.created_at),
    };
  });

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
  const pagination = {
    page,
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    prevNum: page - 1,
    nextNum: page + 1,
    pageNumbers,
  };

  res.render('history', { predictions, pagination });
});

// POST /history/delete/:id
router.post('/history/delete/:id', requireLogin, (req, res) => {
  const userId = req.session.userId;
  const pred = db.get('SELECT id FROM predictions WHERE id = ? AND user_id = ?', [req.params.id, userId]);
  if (!pred) return res.status(404).send('Not found');

  db.run('DELETE FROM predictions WHERE id = ? AND user_id = ?', [req.params.id, userId]);
  req.flash('info', 'Prediction record deleted.');
  res.redirect('/history');
});

// POST /history/clear
router.post('/history/clear', requireLogin, (req, res) => {
  db.run('DELETE FROM predictions WHERE user_id = ?', [req.session.userId]);
  req.flash('info', 'All prediction history cleared.');
  res.redirect('/history');
});

module.exports = router;
