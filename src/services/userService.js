const { getDatabase, getNextSequenceValue } = require("../db");
const { HttpError } = require("../errors");

function getUsersCollection() {
  return getDatabase().collection("users");
}

async function listUsers() {
  return getUsersCollection()
    .find(
      {},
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
    )
    .sort({ id: 1 })
    .toArray();
}

async function createUser(input) {
  const now = new Date().toISOString();
  const id = await getNextSequenceValue("users");
  const document = {
    id,
    ...input,
    createdAt: now,
    updatedAt: now
  };

  try {
    await getUsersCollection().insertOne(document);
    return getUserById(id);
  } catch (error) {
    throw normalizeMongoError(error);
  }
}

async function updateUser(id, input) {
  await getUserById(id);

  const updates = {
    ...input,
    updatedAt: new Date().toISOString()
  };

  try {
    await getUsersCollection().updateOne({ id }, { $set: updates });
    return getUserById(id);
  } catch (error) {
    throw normalizeMongoError(error);
  }
}

async function getUserById(id) {
  const user = await getUsersCollection().findOne(
    { id },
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
    throw new HttpError(404, "User not found.");
  }

  return user;
}

async function getUserByEmail(email) {
  return getUsersCollection().findOne(
    { email },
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
}

function normalizeMongoError(error) {
  if (error && error.code === 11000 && error.keyPattern && error.keyPattern.email) {
    return new HttpError(409, "A user with that email already exists.");
  }

  return new HttpError(500, "Database operation failed.", error);
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  getUserById,
  getUserByEmail
};
