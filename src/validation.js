const { z } = require("zod");
const { recordTypes, roles, userStatuses } = require("./types");

const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email(),
  role: z.enum(roles),
  status: z.enum(userStatuses).default("active")
});

const userUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.email().optional(),
    role: z.enum(roles).optional(),
    status: z.enum(userStatuses).optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for update."
  });

const recordCreateSchema = z.object({
  amount: z.number().nonnegative(),
  type: z.enum(recordTypes),
  category: z.string().trim().min(2).max(50),
  recordDate: z.iso.date(),
  notes: z.string().trim().max(250).optional().or(z.literal(""))
});

const recordUpdateSchema = z
  .object({
    amount: z.number().nonnegative().optional(),
    type: z.enum(recordTypes).optional(),
    category: z.string().trim().min(2).max(50).optional(),
    recordDate: z.iso.date().optional(),
    notes: z.string().trim().max(250).optional().or(z.literal(""))
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for update."
  });

const recordFilterSchema = z.object({
  type: z.enum(recordTypes).optional(),
  category: z.string().trim().min(1).optional(),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

const summaryFilterSchema = z.object({
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional()
});

module.exports = {
  userCreateSchema,
  userUpdateSchema,
  recordCreateSchema,
  recordUpdateSchema,
  recordFilterSchema,
  summaryFilterSchema
};
