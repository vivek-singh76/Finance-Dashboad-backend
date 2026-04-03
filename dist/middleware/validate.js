"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBody = validateBody;
exports.validateQuery = validateQuery;
const zod_1 = require("zod");
const errors_1 = require("../errors");
function validateBody(schema) {
    return (req, _res, next) => {
        try {
            req.body = schema.parse(req.body);
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                return next(new errors_1.HttpError(400, "Invalid request body.", error.flatten()));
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
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                return next(new errors_1.HttpError(400, "Invalid query parameters.", error.flatten()));
            }
            next(error);
        }
    };
}
