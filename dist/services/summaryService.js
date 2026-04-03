const { getDatabase } = require("../db");

function buildMatchStage(filters) {
  const match = {};

  if (filters.startDate) {
    match.recordDate = { ...(match.recordDate || {}), $gte: filters.startDate };
  }

  if (filters.endDate) {
    match.recordDate = { ...(match.recordDate || {}), $lte: filters.endDate };
  }

  return match;
}

function getIsoWeekPeriod(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  const utcDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utcDate - yearStart) / 86400000) + 1) / 7);
  return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

async function getDashboardSummary(filters) {
  const match = buildMatchStage(filters);
  const collection = getDatabase().collection("financial_records");

  const [records, categoryTotals] = await Promise.all([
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
      .toArray(),
    collection
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: { category: "$category", type: "$type" },
            total: { $sum: "$amount" }
          }
        },
        {
          $project: {
            _id: 0,
            category: "$_id.category",
            type: "$_id.type",
            total: { $round: ["$total", 2] }
          }
        },
        { $sort: { total: -1, category: 1 } }
      ])
      .toArray()
  ]);

  let income = 0;
  let expenses = 0;
  const monthlyBuckets = new Map();
  const weeklyBuckets = new Map();

  for (const record of records) {
    if (record.type === "income") {
      income += record.amount;
    } else {
      expenses += record.amount;
    }

    const monthlyPeriod = record.recordDate.slice(0, 7);
    const monthlyEntry = monthlyBuckets.get(monthlyPeriod) || { period: monthlyPeriod, income: 0, expenses: 0, netBalance: 0 };
    monthlyEntry[record.type === "income" ? "income" : "expenses"] += record.amount;
    monthlyBuckets.set(monthlyPeriod, monthlyEntry);

    const weeklyPeriod = getIsoWeekPeriod(record.recordDate);
    const weeklyEntry = weeklyBuckets.get(weeklyPeriod) || { period: weeklyPeriod, income: 0, expenses: 0, netBalance: 0 };
    weeklyEntry[record.type === "income" ? "income" : "expenses"] += record.amount;
    weeklyBuckets.set(weeklyPeriod, weeklyEntry);
  }

  const monthlyTrends = Array.from(monthlyBuckets.values())
    .map((entry) => ({
      period: entry.period,
      income: Number(entry.income.toFixed(2)),
      expenses: Number(entry.expenses.toFixed(2)),
      netBalance: Number((entry.income - entry.expenses).toFixed(2))
    }))
    .sort((left, right) => left.period.localeCompare(right.period));

  const weeklyTrends = Array.from(weeklyBuckets.values())
    .map((entry) => ({
      period: entry.period,
      income: Number(entry.income.toFixed(2)),
      expenses: Number(entry.expenses.toFixed(2)),
      netBalance: Number((entry.income - entry.expenses).toFixed(2))
    }))
    .sort((left, right) => left.period.localeCompare(right.period));

  return {
    totals: {
      income: Number(income.toFixed(2)),
      expenses: Number(expenses.toFixed(2)),
      netBalance: Number((income - expenses).toFixed(2))
    },
    categoryTotals,
    recentActivity: records.slice(0, 5),
    monthlyTrends,
    weeklyTrends
  };
}

module.exports = {
  getDashboardSummary
};
