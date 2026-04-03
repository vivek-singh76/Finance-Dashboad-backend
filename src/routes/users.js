const { Router } = require("express");
const { createUser, listUsers, updateUser } = require("../services/userService");
const { validateBody } = require("../middleware/validate");
const { userCreateSchema, userUpdateSchema } = require("../validation");

const router = Router();

router.get("/", async (_req, res) => {
  res.json({ data: await listUsers() });
});

router.post("/", validateBody(userCreateSchema), async (req, res) => {
  const user = await createUser(req.body);
  res.status(201).json({ message: "User created successfully.", data: user });
});

router.patch("/:id", validateBody(userUpdateSchema), async (req, res) => {
  const userId = Number(req.params.id);
  const updatedUser = await updateUser(userId, req.body);
  res.json({ message: "User updated successfully.", data: updatedUser });
});

module.exports = router;
