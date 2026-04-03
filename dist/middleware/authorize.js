"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = authorize;
const errors_1 = require("../errors");
function authorize(...allowedRoles) {
    return (req, _res, next) => {
        const user = req.currentUser;
        if (!user) {
            return next(new errors_1.HttpError(401, "Authentication is required."));
        }
        if (!allowedRoles.includes(user.role)) {
            return next(new errors_1.HttpError(403, "You do not have permission to perform this action."));
        }
        next();
    };
}
