/* Vercel Serverless Function: /api/health — диагностика хранилища и авторизации. */
'use strict';

var handlers = require('../lib/handlers');

module.exports = function health(req, res) {
  return handlers.health(req, res);
};
