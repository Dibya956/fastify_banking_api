import * as z from "zod"


export const FD_id = z.object({
    id: z.string().min(1, "ID is Required").regex(/^[0-9a-fA-F]{24}$/, "Account should be a valid mongodb id")
})

export const AddNewFD = z.object({
    apply_for: z.string().min(1, "Purpose is Required"),
    amount: z.preprocess((val) => (val === "" ? undefined : val), 
                                z.number("Amount is Required")),
    account: z.string().min(1, "Account is requied").regex(/^[0-9a-fA-F]{24}$/, "Account should be a valid mongodb id")
})