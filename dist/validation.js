"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.summaryFilterSchema = exports.recordFilterSchema = exports.recordUpdateSchema = exports.recordCreateSchema = exports.userUpdateSchema = exports.userCreateSchema = void 0;
const zod_1 = require("zod");
const types_1 = require("./types");
exports.userCreateSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(100),
    email: zod_1.z.email(),
    role: zod_1.z.enum(types_1.roles),
    status: zod_1.z.enum(types_1.userStatuses).default("active")
});
exports.userUpdateSchema = zod_1.z
    .object({
    name: zod_1.z.string().trim().min(2).max(100).optional(),
    email: zod_1.z.email().optional(),
    role: zod_1.z.enum(types_1.roles).optional(),
    status: zod_1.z.enum(types_1.userStatuses).optional()
})
    .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for update."
});
exports.recordCreateSchema = zod_1.z.object({
    amount: zod_1.z.number().nonnegative(),
    type: zod_1.z.enum(types_1.recordTypes),
    category: zod_1.z.string().trim().min(2).max(50),
    recordDate: zod_1.z.iso.date(),
    notes: zod_1.z.string().trim().max(250).optional().or(zod_1.z.literal(""))
});
exports.recordUpdateSchema = zod_1.z
    .object({
    amount: zod_1.z.number().nonnegative().optional(),
    type: zod_1.z.enum(types_1.recordTypes).optional(),
    category: zod_1.z.string().trim().min(2).max(50).optional(),
    recordDate: zod_1.z.iso.date().optional(),
    notes: zod_1.z.string().trim().max(250).optional().or(zod_1.z.literal(""))
})
    .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for update."
});
exports.recordFilterSchema = zod_1.z.object({
    type: zod_1.z.enum(types_1.recordTypes).optional(),
    category: zod_1.z.string().trim().min(1).optional(),
    startDate: zod_1.z.iso.date().optional(),
    endDate: zod_1.z.iso.date().optional(),
    page: zod_1.z.coerce.number().int().positive().default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(10)
});
exports.summaryFilterSchema = zod_1.z.object({
    startDate: zod_1.z.iso.date().optional(),
    endDate: zod_1.z.iso.date().optional()
});
