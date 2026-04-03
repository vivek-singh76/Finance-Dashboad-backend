const { HttpError } = require("../errors");

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    const user = req.currentUser;

    if (!user) {
      return next(new HttpError(401, "Authentication is required."));
    }

    if (!allowedRoles.includes(user.role)) {
      return next(new HttpError(403, "You do not have permission to perform this action."));
    }

    next();
  };
}

module.exports = {
  authorize
};
