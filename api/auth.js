/* Vercel Serverless Function: /api/auth — вход в редактор, проверка сессии и выход. */
'use strict';

var handlers = require('../lib/handlers');

module.exports = function auth(req, res) {
  return handlers.auth(req, res);
};
