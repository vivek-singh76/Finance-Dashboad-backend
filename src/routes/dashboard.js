const { Router } = require("express");
const { validateQuery } = require("../middleware/validate");
const { getDashboardSummary } = require("../services/summaryService");
const { summaryFilterSchema } = require("../validation");

const router = Router();

router.get("/summary", validateQuery(summaryFilterSchema), async (req, res) => {
  const summary = await getDashboardSummary(req.validatedQuery);
  res.json({ data: summary });
});

module.exports = router;
