import * as z from "zod"

export const loginUser = z.object({
    email: z.string().min(1, "Email is required"),
    password: z.string().min(1, "Password is Required")
})

export const registerUser = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().min(1, "Email is required"),
    password: z.string().min(1, "Password is Required"),
    ac_type: z.enum(["saving", "current"], "Account should be a saving or current")
})