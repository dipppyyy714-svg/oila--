/* Vercel Serverless Function: /api/data — чтение и сохранение контента семейной книги. */
'use strict';

var handlers = require('../lib/handlers');

module.exports = function data(req, res) {
  return handlers.data(req, res);
};
