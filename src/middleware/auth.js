const { HttpError } = require("../errors");
const { getDatabase } = require("../db");

async function authenticateRequest(req, _res, next) {
  const userIdHeader = req.header("x-user-id");

  if (!userIdHeader) {
    return next(new HttpError(401, "Missing x-user-id header."));
  }

  const userId = Number(userIdHeader);
  if (!Number.isInteger(userId) || userId <= 0) {
    return next(new HttpError(401, "x-user-id must be a positive integer."));
  }

  const user = await getDatabase().collection("users").findOne(
    { id: userId },
    {
      projection: {
        _id: 0,
        id: 1,
        name: 1,
        email: 1,
        role: 1,
        status: 1,
        createdAt: 1,
        updatedAt: 1
      }
    }
  );

  if (!user) {
    return next(new HttpError(401, "User not found."));
  }

  if (user.status !== "active") {
    return next(new HttpError(403, "Inactive users cannot access the API."));
  }

  req.currentUser = user;
  next();
}

module.exports = {
  authenticateRequest
};
