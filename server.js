'use strict';

const path = require('path');
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const csrf = require('csrf');
const config = require('./config');
const db = require('./db/database');
const { seedDiseases } = require('./db/seed');
const mainRouter = require('./routes/main');
const authRouter = require('./routes/auth');
const predictRouter = require('./routes/predict');
const historyRouter = require('./routes/history');

const tokens = new csrf();
const app = express();

app.set('views', path.join(__dirname, 'app', 'templates'));
app.engine('html', require('ejs').renderFile);
app.set('view engine', 'html');

app.use('/static', express.static(path.join(__dirname, 'app', 'static')));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 },
  }),
);

app.use((req, res, next) => {
  if (!req.session.csrfSecret) {
    req.session.csrfSecret = tokens.secretSync();
  }

  res.locals.csrfToken = tokens.create(req.session.csrfSecret);
  res.locals.currentPath = req.path;
  res.locals.user = req.session.userId
    ? { id: req.session.userId, fullName: req.session.userFullName }
    : null;

  res.locals.messages = req.session.messages || {};
  delete req.session.messages;

  req.flash = (type, message) => {
    req.session.messages = req.session.messages || {};
    req.session.messages[type] = req.session.messages[type] || [];
    req.session.messages[type].push(message);
  };

  next();
});

app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const token = req.body.csrf_token || req.headers['x-csrf-token'] || req.headers['csrf-token'];
    if (!token || !tokens.verify(req.session.csrfSecret, token)) {
      return res.status(403).send('Invalid CSRF token');
    }
  }
  next();
});

app.use(mainRouter);
app.use(authRouter);
app.use(predictRouter);
app.use(historyRouter);

app.use((req, res) => {
  res.status(404).render('404');
});

async function start() {
  await db.init();
  seedDiseases();

  const port = config.port || 5000;
  app.listen(port, () => {
    console.log(`Server started at http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
