'use strict';

/** Redirect to /login if the user is not authenticated. */
function requireLogin(req, res, next) {
  if (req.session && req.session.userId) return next();
  req.flash('info', 'Please log in to access this page.');
  res.redirect('/login');
}

module.exports = { requireLogin };
