const { Router } = require("express");
const { HttpError } = require("../errors");
const { authorize } = require("../middleware/authorize");
const { validateBody, validateQuery } = require("../middleware/validate");
const { createRecord, deleteRecord, listRecords, updateRecord } = require("../services/recordService");
const { recordCreateSchema, recordFilterSchema, recordUpdateSchema } = require("../validation");

const router = Router();

router.get("/", validateQuery(recordFilterSchema), async (req, res) => {
  const result = await listRecords(req.validatedQuery);
  res.json(result);
});

router.post("/", authorize("admin"), validateBody(recordCreateSchema), async (req, res, next) => {
  const currentUser = req.currentUser;
  if (!currentUser) {
    return next(new HttpError(401, "Authentication is required."));
  }

  const record = await createRecord(req.body, currentUser.id);
  res.status(201).json({ message: "Record created successfully.", data: record });
});

router.patch("/:id", authorize("admin"), validateBody(recordUpdateSchema), async (req, res) => {
  const recordId = Number(req.params.id);
  const record = await updateRecord(recordId, req.body);
  res.json({ message: "Record updated successfully.", data: record });
});

router.delete("/:id", authorize("admin"), async (req, res) => {
  const recordId = Number(req.params.id);
  await deleteRecord(recordId);
  res.status(204).send();
});

module.exports = router;
