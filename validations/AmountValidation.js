import * as z from "zod";

export const addMoney = z.object({
    amount: z.preprocess((val) => (val === "" ? undefined : val),
        z.number("Amount is Required")),
    account_no: z.string().min(1, "Account No???").regex(/^[0-9a-fA-F]{24}$/, "Account No is Required")
})

export const transferAccount = z.object({
    sender_account_no: z.string().min(1, "Account No???").regex(/^[0-9a-fA-F]{24}$/, "Account No is Required"),
    reciver_account_no: z.string().min(1, "Account No???").regex(/^[0-9a-fA-F]{24}$/, "Account No is Required"),
    ac_type: z.enum(["saving", "current"], "Account should be a saving or current"),
    amount: z.preprocess((val) => (val === "" ? undefined : val),
        z.number("Amount is Required")),
})