const { ZodError } = require("zod");
const { HttpError } = require("../errors");

function validateBody(schema) {
  return (req, _res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(new HttpError(400, "Invalid request body.", error.flatten()));
      }

      next(error);
    }
  };
}

function validateQuery(schema) {
  return (req, _res, next) => {
    try {
      req.validatedQuery = schema.parse(req.query);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(new HttpError(400, "Invalid query parameters.", error.flatten()));
      }

      next(error);
    }
  };
}

module.exports = {
  validateBody,
  validateQuery
};
