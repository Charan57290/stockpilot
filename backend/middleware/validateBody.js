function validateBody(validator, options) {
  return (req, _res, next) => {
    try {
      req.body = validator(req.body, options);
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { validateBody };
