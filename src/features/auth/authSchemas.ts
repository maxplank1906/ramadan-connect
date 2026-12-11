import { z } from "zod";

export const activityValues = ["donor", "volunteer", "organizer", "assistance_seeker"] as const;
export const cityValues = ["Islamabad", "Rawalpindi", "Lahore", "Karachi", "Other"] as const;

export const activityLabels: Record<(typeof activityValues)[number], string> = {
  donor: "Donor",
  volunteer: "Volunteer",
  organizer: "Organizer",
  assistance_seeker: "Assistance seeker",
};

const phoneSchema = z.string()
  .trim()
  .max(32, "Phone number must be 32 characters or fewer.")
  .refine((value) => value === "" || /^[0-9+().\-\s]+$/.test(value), "Enter a valid phone number.");

const activitySchema = z.array(z.enum(activityValues))
  .min(1, "Select at least one activity.")
  .max(activityValues.length);

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(100, "Name must be 100 characters or fewer."),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(10, "Use at least 10 characters.").max(72, "Password must be 72 characters or fewer."),
  confirmPassword: z.string(),
  phone: phoneSchema,
  preferredCity: z.enum(cityValues),
  intendedActivities: activitySchema,
}).superRefine((values, context) => {
  if (values.password !== values.confirmPassword) {
    context.addIssue({ code: "custom", message: "Passwords do not match.", path: ["confirmPassword"] });
  }
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
});

export const passwordResetSchema = z.object({
  password: z.string().min(10, "Use at least 10 characters.").max(72, "Password must be 72 characters or fewer."),
  confirmPassword: z.string(),
}).superRefine((values, context) => {
  if (values.password !== values.confirmPassword) {
    context.addIssue({ code: "custom", message: "Passwords do not match.", path: ["confirmPassword"] });
  }
});

export const profileSetupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(100, "Name must be 100 characters or fewer."),
  phone: phoneSchema,
  preferredCity: z.enum(cityValues),
  intendedActivities: activitySchema,
});

export type SignUpValues = z.infer<typeof signUpSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type ProfileSetupValues = z.infer<typeof profileSetupSchema>;
export type RequestedActivity = (typeof activityValues)[number];
export type PreferredCity = (typeof cityValues)[number];
export type AppRole = "donor" | "volunteer" | "organizer" | "admin";
