import { z } from 'zod';
const sharedProfileSchema = z.object({
    host: z.string().min(1),
    port: z.number().int().positive().optional(),
    secure: z.boolean(),
    shardDefault: z.string().min(1).optional()
});
const tokenProfileSchema = sharedProfileSchema.extend({
    token: z.string().min(1),
    username: z.never().optional(),
    password: z.never().optional()
});
const usernameProfileSchema = sharedProfileSchema.extend({
    username: z.string().min(1),
    password: z.string().min(1),
    token: z.never().optional()
});
export const profileSchema = z.union([tokenProfileSchema, usernameProfileSchema]);
export const configSchema = z
    .object({
    defaultProfile: z.string().min(1),
    profiles: z.record(z.string().min(1), profileSchema)
})
    .superRefine((value, context) => {
    if (value.profiles[value.defaultProfile] !== undefined) {
        return;
    }
    context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['defaultProfile'],
        message: 'defaultProfile must reference an existing profile.'
    });
});
