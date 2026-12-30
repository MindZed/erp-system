import {gstSchema} from "../billing/gst";
import { z } from "zod";
import { UserRole, ClientStatus, ProjectStatus, Priority, TaskStatus, InvoiceStatus, BillingCycle, ExpenseCategory } from "@prisma/client";

export const passwordPolicySchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password must not exceed 128 characters.");

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Full legal name must be at least 2 characters.").max(100),
  email: z.string().trim().email("Please enter a valid corporate email address.").toLowerCase(),
  password: passwordPolicySchema,
  role: z.nativeEnum(UserRole),
  department: z.string().trim().max(80).optional().nullable(),
  designation: z.string().trim().max(80).optional().nullable(),
});

export const updateUserSchema = z.object({
  id: z.string().min(1, "Missing user ID."),
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
  email: z.string().trim().email("Invalid email format.").toLowerCase(),
  role: z.nativeEnum(UserRole),
  department: z.string().trim().max(80).optional().nullable(),
  designation: z.string().trim().max(80).optional().nullable(),
});

export const updatePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: passwordPolicySchema,
    confirmNewPassword: z.string().min(1, "Password confirmation is required."),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "New passwords do not match.",
    path: ["confirmNewPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your temporary/current password.",
    path: ["newPassword"],
  });

export const resetPasswordOtpSchema = z.object({
  email: z.string().trim().email("Valid email required.").toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, "Clearance code must be 6 digits."),
  newPassword: passwordPolicySchema,
});

export const profileDetailsSchema = z.object({
  userId: z.string().min(1),
  bio: z.string().trim().max(2000).optional().nullable(),
  mobile: z.string().trim().max(30).optional().nullable(),
  cvUrl: z
    .string()
    .trim()
    .refine((val) => !val || /^https?:\/\//i.test(val), "CV link must start with http:// or https://")
    .optional()
    .nullable(),
  skills: z.string().optional().nullable(),
});

export const currencyCodeSchema = z.enum(["INR", "USD", "EUR", "GBP", "AED"]).default("INR");

export const clientCreateSchema = z.object({
  name: z.string().trim().min(1, "Person name is required.").max(120),
  companyName: z.string().trim().max(150).optional().nullable(),
  contactEmail: z
    .string()
    .trim()
    .refine((v) => !v || z.string().email().safeParse(v).success, "Invalid email address.")
    .optional()
    .nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  status: z.nativeEnum(ClientStatus).default(ClientStatus.ACTIVE),
  preferredCurrency: currencyCodeSchema,
});

export const clientUpdateSchema = clientCreateSchema.extend({
  id: z.string().min(1, "Missing client ID."),
});

export const projectCreateSchema = z.object({
  name: z.string().trim().min(2, "Project name is required.").max(150),
  description: z.string().trim().max(4000).optional().nullable(),
  clientId: z.string().min(1, "Client selection is required."),
  managerId: z.string().optional(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  budgetAmount: z.number().nonnegative().optional().nullable(),
  currency: currencyCodeSchema,
});

export const projectUpdateSchema = projectCreateSchema.extend({
  status: z.nativeEnum(ProjectStatus),
  statusReason: z.string().trim().max(1000).optional().nullable(),
  progress: z.number().int().min(0).max(100).default(0),
});

export const createInvoiceSchema = z.object({
  projectId: z.string().min(1, "Project is required."),
  clientId: z.string().min(1, "Client is required."),
  taskIds: z.array(z.string()).default([]),
  currency: currencyCodeSchema,
  exchangeRateToBase: z.number().positive().optional(),
  taxType: z.enum(["CGST_SGST", "IGST", "NONE"]).default("NONE"),
  gstEnabled: z.boolean().default(false),
  cgstRate: z.number().min(0).max(50).optional(),
  sgstRate: z.number().min(0).max(50).optional(),
  igstRate: z.number().min(0).max(50).optional(),
  dueDate: z.string().optional(),
  notes: z.string().max(3000).optional(),
  gstDetails: gstSchema.optional(),
  billingAddress: z.string().trim().max(400).optional(),
  discountAmount: z.number().min(0).refine(n => n === Number(n.toFixed(2)), "Discount must have at most two decimals").optional(),
  customLineItems: z
    .array(
      z.object({
        description: z.string().trim().min(1, "Line item description is required."),
        quantity: z.number().positive("Quantity must be greater than 0."),
        unitPrice: z.number().min(0, "Unit price cannot be negative."),
      })
    )
    .optional(),
});

export const recordPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().positive("Payment amount must be greater than 0."),
  method: z.string().trim().min(1).max(40).default("BANK_TRANSFER"),
  reference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const dependencySchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1, "Dependency name is required.").max(150),
  provider: z.string().trim().max(100).optional(),
  cost: z.number().min(0, "Cost cannot be negative."),
  currency: currencyCodeSchema,
  billingCycle: z.enum(["ONE_TIME", "MONTHLY", "YEARLY"]).default("ONE_TIME"),
  purchaseDate: z.string().optional(),
  nextRenewalDate: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export const companyExpenseSchema = z.object({
  title: z.string().trim().min(2, "Expense title is required.").max(150),
  vendor: z.string().trim().max(100).optional(),
  category: z.nativeEnum(ExpenseCategory).default(ExpenseCategory.SAAS_SUBSCRIPTION),
  amount: z.number().positive("Expense amount must be greater than 0."),
  currency: currencyCodeSchema,
  exchangeRateToBase: z.number().positive().optional(),
  billingCycle: z.nativeEnum(BillingCycle).default(BillingCycle.MONTHLY),
  expenseDate: z.string().optional(),
  nextRenewalDate: z.string().optional(),
  notes: z.string().max(1500).optional(),
});

export const agencySettingsSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required.").max(150),
  address: z.string().trim().max(1000).optional(),
  taxId: z.string().trim().max(80).optional(),
  bankDetails: z.string().trim().max(2000).optional(),
  intlBankDetails: z.string().trim().max(2000).optional(),
  termsAndConditions: z.string().trim().max(4000).optional(),
  defaultCurrency: currencyCodeSchema,
  fxRates: z.record(z.string(), z.number().positive()).optional(),
});
