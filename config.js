'use strict';

require('dotenv').config();

module.exports = {
  port: process.env.PORT || 5000,
  sessionSecret: process.env.SECRET_KEY || 'dev-secret-key-change-in-prod',
  dbPath: process.env.DB_PATH || './instance/disease_predictor.db',
  nodeEnv: process.env.NODE_ENV || 'development',
};
