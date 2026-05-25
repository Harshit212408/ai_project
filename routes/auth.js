'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/database');
const router = express.Router();

// GET /login
router.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/predict');
  res.render('login');
});

// POST /login
router.post('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/predict');

  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const remember = req.body.remember === 'on';

  const user = db.get('SELECT * FROM users WHERE email = ?', [email]);
  if (user && bcrypt.compareSync(password, user.password_hash)) {
    req.session.userId = user.id;
    req.session.userFullName = user.full_name;
    if (remember) {
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
    }
    const firstName = user.full_name.split(' ')[0];
    req.flash('success', `Welcome back, ${firstName}!`);
    const next = req.query.next || '/predict';
    return res.redirect(next);
  }

  req.flash('danger', 'Invalid email or password. Please try again.');
  res.redirect('/login');
});

// GET /register
router.get('/register', (req, res) => {
  if (req.session.userId) return res.redirect('/predict');
  res.render('register');
});

// POST /register
router.post('/register', (req, res) => {
  if (req.session.userId) return res.redirect('/predict');

  const fullName = (req.body.full_name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const confirm = req.body.confirm_password || '';
  const dobStr = req.body.date_of_birth || '';

  const errors = [];
  if (!fullName || fullName.length < 2) errors.push('Please enter your full name.');
  if (!email || !email.includes('@')) errors.push('Please enter a valid email address.');
  if (password.length < 6) errors.push('Password must be at least 6 characters.');
  if (password !== confirm) errors.push('Passwords do not match.');
  if (db.get('SELECT id FROM users WHERE email = ?', [email])) {
    errors.push('An account with this email already exists.');
  }

  if (errors.length) {
    errors.forEach(e => req.flash('danger', e));
    return res.redirect('/register');
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const dob = dobStr || null;

  db.run(
    'INSERT INTO users (full_name, email, password_hash, date_of_birth) VALUES (?, ?, ?, ?)',
    [fullName, email, passwordHash, dob],
  );
  const newUser = db.get('SELECT * FROM users WHERE email = ?', [email]);
  req.session.userId = newUser.id;
  req.session.userFullName = newUser.full_name;

  const firstName = fullName.split(' ')[0];
  req.flash('success', `Account created! Welcome, ${firstName} 🎉`);
  res.redirect('/predict');
});

// GET /logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  req.flash('info', 'You have been logged out successfully.');
  res.redirect('/');
});

module.exports = router;
