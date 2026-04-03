const { getDatabase, getNextSequenceValue } = require("../db");
const { HttpError } = require("../errors");

function getRecordsCollection() {
  return getDatabase().collection("financial_records");
}

function buildMatchStage(filters) {
  const match = {};

  if (filters.type) {
    match.type = filters.type;
  }

  if (filters.category) {
    match.category = { $regex: filters.category, $options: "i" };
  }

  if (filters.startDate || filters.endDate) {
    match.recordDate = {};

    if (filters.startDate) {
      match.recordDate.$gte = filters.startDate;
    }

    if (filters.endDate) {
      match.recordDate.$lte = filters.endDate;
    }
  }

  return match;
}

async function createRecord(input, createdBy) {
  const now = new Date().toISOString();
  const id = await getNextSequenceValue("financial_records");
  await getRecordsCollection().insertOne({
    id,
    ...input,
    notes: input.notes && input.notes.trim() ? input.notes.trim() : null,
    createdBy,
    createdAt: now,
    updatedAt: now
  });

  return getRecordById(id);
}

async function listRecords(filters) {
  const match = buildMatchStage(filters);
  const collection = getRecordsCollection();
  const [data, total] = await Promise.all([
    collection
      .find(match, {
        projection: {
          _id: 0,
          id: 1,
          amount: 1,
          type: 1,
          category: 1,
          recordDate: 1,
          notes: 1,
          createdBy: 1,
          createdAt: 1,
          updatedAt: 1
        }
      })
      .sort({ recordDate: -1, id: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .toArray(),
    collection.countDocuments(match)
  ]);

  return {
    data,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit) || 1
    }
  };
}

async function updateRecord(id, input) {
  await getRecordById(id);

  const updates = {
    ...input,
    updatedAt: new Date().toISOString()
  };

  if (input.notes !== undefined) {
    updates.notes = input.notes && input.notes.trim() ? input.notes.trim() : null;
  }

  await getRecordsCollection().updateOne({ id }, { $set: updates });
  return getRecordById(id);
}

async function deleteRecord(id) {
  await getRecordById(id);
  await getRecordsCollection().deleteOne({ id });
}

async function getRecordById(id) {
  const record = await getRecordsCollection().findOne(
    { id },
    {
      projection: {
        _id: 0,
        id: 1,
        amount: 1,
        type: 1,
        category: 1,
        recordDate: 1,
        notes: 1,
        createdBy: 1,
        createdAt: 1,
        updatedAt: 1
      }
    }
  );

  if (!record) {
    throw new HttpError(404, "Financial record not found.");
  }

  return record;
}

module.exports = {
  createRecord,
  listRecords,
  updateRecord,
  deleteRecord,
  getRecordById
};
