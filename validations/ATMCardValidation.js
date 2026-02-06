import * as z from 'zod'
import { CARD_TYPE } from '../utils/constant.js'

// export const atmId = z.object({
//     id: z.string().min(1, "ID is Required").regex(/^[0-9a-fA-F]{24}$/, "Account should be a valid mongodb id")
// })

export const atmType = z.object({
    card_type: z.string().min(1, "Card Type is Required")
                .refine((val) => Object.keys(CARD_TYPE).includes(val), "SelectValid Card Type")
})

export const withdrawalByATM = z.object({
    pin: z.string().min(1, "Pin is required").length(4, "Pin length should be elqual to 4"),
    amount: z.preprocess((val) => (val === "" ? undefined : val), 
                            z.number("Amount is Required")),
    card_no: z.string().length(16, "Must be exactly 16 digits").regex(/^\d+$/, "Must contain only numbers"),
    account: z.string().min(1, "Account is requied").regex(/^[0-9a-fA-F]{24}$/, "Account should be a valid mongodb id")
})

export const addNewATM = z.object({
    account: z.string().min(1, "Account is requied").regex(/^[0-9a-fA-F]{24}$/, "Account should be a valid mongodb id"),
    pin: z.string().min(1, "Pin is Required").length(4, "PIN Length Should be equal to 4"),
    card_type: z.string().min(1, "Card Type is Required")
                .refine((val) => Object.keys(CARD_TYPE).includes(val), "SelectValid Card Type")
})