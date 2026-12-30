const mongoose = require('mongoose');
const { httpError } = require('../utils/httpError');

function validateId(parameter = 'id') {
  return (req, _res, next) => {
    const value = req.params[parameter];
    if (
      typeof value !== 'string'
      || !/^[a-f\d]{24}$/i.test(value)
      || !mongoose.isValidObjectId(value)
    ) {
      return next(httpError(400, `${parameter} must be a valid identifier`));
    }
    return next();
  };
}

module.exports = { validateId };
