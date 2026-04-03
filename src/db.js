const { MongoClient } = require("mongodb");

const configuredUri = process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : "";
const mongoUri = configuredUri || "mongodb://127.0.0.1:27017";
const databaseName = process.env.MONGODB_DB_NAME ? process.env.MONGODB_DB_NAME.trim() : "finance_dashboard";

let client;
let database;
let initializationPromise;

function getDatabase() {
  if (!database) {
    throw new Error("Database has not been initialized.");
  }

  return database;
}

async function connectToDatabase() {
  if (database) {
    return database;
  }

  client = new MongoClient(mongoUri);
  await client.connect();
  database = client.db(databaseName);
  return database;
}

async function initializeDatabase() {
  if (!initializationPromise) {
    initializationPromise = initializeCollections();
  }

  return initializationPromise;
}

async function initializeCollections() {
  const db = await connectToDatabase();
  const users = db.collection("users");
  const records = db.collection("financial_records");
  const counters = db.collection("counters");

  await Promise.all([
    users.createIndex({ id: 1 }, { unique: true }),
    users.createIndex({ email: 1 }, { unique: true }),
    records.createIndex({ id: 1 }, { unique: true }),
    records.createIndex({ recordDate: -1, id: -1 }),
    counters.createIndex({ name: 1 }, { unique: true })
  ]);

  await seedDefaultUsers(db);
  await seedDefaultRecords(db);
}

async function seedDefaultUsers(db) {
  const users = db.collection("users");
  const count = await users.countDocuments();
  if (count > 0) {
    return;
  }

  const now = new Date().toISOString();
  await users.insertMany([
    {
      id: 1,
      name: "Alice Viewer",
      email: "viewer@finance.local",
      role: "viewer",
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: 2,
      name: "Ben Analyst",
      email: "analyst@finance.local",
      role: "analyst",
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    {
      id: 3,
      name: "Cara Admin",
      email: "admin@finance.local",
      role: "admin",
      status: "active",
      createdAt: now,
      updatedAt: now
    }
  ]);

  await db.collection("counters").updateOne(
    { name: "users" },
    { $max: { value: 3 } },
    { upsert: true }
  );
}

async function seedDefaultRecords(db) {
  const records = db.collection("financial_records");
  const count = await records.countDocuments();
  if (count > 0) {
    return;
  }

  const now = new Date().toISOString();
  await records.insertMany([
    { id: 1, amount: 5000, type: "income", category: "Salary", recordDate: "2026-03-01", notes: "Monthly salary", createdBy: 3, createdAt: now, updatedAt: now },
    { id: 2, amount: 1200, type: "expense", category: "Rent", recordDate: "2026-03-03", notes: "Apartment rent", createdBy: 3, createdAt: now, updatedAt: now },
    { id: 3, amount: 350, type: "expense", category: "Groceries", recordDate: "2026-03-07", notes: "Weekly groceries", createdBy: 3, createdAt: now, updatedAt: now },
    { id: 4, amount: 900, type: "income", category: "Freelance", recordDate: "2026-03-12", notes: "Client invoice", createdBy: 3, createdAt: now, updatedAt: now },
    { id: 5, amount: 200, type: "expense", category: "Utilities", recordDate: "2026-03-18", notes: "Electricity and internet", createdBy: 3, createdAt: now, updatedAt: now },
    { id: 6, amount: 1800, type: "income", category: "Bonus", recordDate: "2026-04-01", notes: "Quarterly bonus", createdBy: 3, createdAt: now, updatedAt: now }
  ]);

  await db.collection("counters").updateOne(
    { name: "financial_records" },
    { $max: { value: 6 } },
    { upsert: true }
  );
}

async function getNextSequenceValue(name) {
  const db = getDatabase();
  const result = await db.collection("counters").findOneAndUpdate(
    { name },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  return result.value.value;
}

async function closeDatabase() {
  initializationPromise = null;

  if (client) {
    await client.close();
  }

  client = undefined;
  database = undefined;
}

module.exports = {
  connectToDatabase,
  initializeDatabase,
  getDatabase,
  getNextSequenceValue,
  closeDatabase,
  mongoUri,
  databaseName
};
