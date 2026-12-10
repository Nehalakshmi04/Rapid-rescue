const { validationResult } = require('express-validator');

// Turns express-validator errors into a single 400 response.
module.exports = function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const list = errors.array();
  return res.status(400).json({ message: list[0].msg, errors: list });
};
