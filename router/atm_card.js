import { authenticate } from "../utils/jwtauth.js";
import { addNewATM, atmType, withdrawalByATM } from "../validations/ATMCardValidation.js";
import ApiError from "../utils/apiError.js";
import { Account_LIMIT, CARD_TYPE } from "../utils/constant.js";

export async function atmRouter(fastify, opts) {
    fastify.post('/atm/add-new', { preHandler: [authenticate] }, async (req, reply) => {
        const result = addNewATM.safeParse(req.body);

        if (!result.success) {
            throw new ApiError(400, "Invalid input")
        }

        const { account, pin, card_type } = result.data

        const { ObjectId } = fastify.mongo;
        const atmCollection = fastify.mongo.db.collection('atms');
        const accountCollection = fastify.mongo.db.collection('accounts');

        // Verify account exists and belongs to user
        const existingAccount = await accountCollection.findOne({
            _id: new ObjectId(account),
            user: new ObjectId(req.user._id)
        });

        if (!existingAccount) {
            throw new ApiError(404, "Account Not Found or Invalid")
        }

        const exists_atm = await atmCollection.findOne({ account: new ObjectId(account), card_type })
        if (exists_atm) {
            throw new ApiError(400, "Card already exists")
        }
        // Generate card details
        // const card_no = Math.floor(1000000000000000 + Math.random() * 9000000000000000).toString();
        const card_no = process.hrtime.bigint().toString().slice(-16);
        const cvv = Math.floor(100 + Math.random() * 900);
        const now = new Date();
        const expiry = new Date(now.getFullYear() + 5, now.getMonth(), now.getDate());

        await atmCollection.insertOne({
            user: new ObjectId(req.user._id),
            account: new ObjectId(account),
            date: now,
            card_no: card_no,
            cvv: cvv,
            pin: parseInt(pin),
            card_type: card_type,
            expiry: expiry,
            createdAt: now,
            updatedAt: now
        });

        reply.code(201).send({ msg: "ATM Card Created Successfully" });
    });

    fastify.get('/atm/getallatms', { preHandler: [authenticate] }, async (req, reply) => {
        const { ObjectId } = fastify.mongo
        const atmCollection = fastify.mongo.db.collection('atms');

        const atmCard = await atmCollection.find(
            { user: new ObjectId(req.user._id) },
            { projection: { date: 1, card_no: 1, cvv: 1, card_type: 1, expiry: 1 } }
        ).toArray()

        reply.code(200).send(atmCard)
    })

    fastify.post('/atm/withdrawal/:cardtype', async (req, reply) => {
        const result1 = atmType.safeParse({ card_type: req.params.cardtype })
        if (!result1.success) {
            throw new ApiError(400, "Invalid input1")
        }

        const result2 = withdrawalByATM.safeParse(req.body)
        if (!result2.success) {
            throw new ApiError(400, "Invalid input2")
        }

        const { pin, amount, card_no, account } = result2.data
        const { ObjectId } = fastify.mongo

        const atmCollection = fastify.mongo.db.collection('atms');
        const atm_details = await atmCollection.findOne({ card_no: String(card_no), account: new ObjectId(account), card_type: result1.data.card_type })
        if (!atm_details) {
            throw new ApiError(400, "Details not found")
        }

        if (parseInt(pin) !== atm_details.pin) {
            throw new ApiError(401, "Invalid PIN")
        }

        const accountCollection = fastify.mongo.db.collection('accounts');
        const account_details = accountCollection.findOne({ _id: new ObjectId(account) })

        if (account_details.ac_type === 'current') {
            if (account_details.amount <= Account_LIMIT.current) {
                throw ApiError(400, "Insufficient balance")
            }
        }
        if (amount >= account_details.amount) {
            throw ApiError(400, "Insufficient fund")
        }

        switch (atm_details.card_type) {
            case 'basic':

                if ((amount < CARD_TYPE.basic.min)) {
                    throw new ApiError(400, "Amount in Minimum ")
                }
                if ((amount > CARD_TYPE.basic.max)) {
                    throw new ApiError(400, "Amount in Maxmimum ")
                }
                break
            case 'classic':
                if ((amount < CARD_TYPE.classic.min)) {
                    throw new ApiError(400, "Amount in Minimum ")
                }
                if ((amount > CARD_TYPE.classic.max)) {
                    throw new ApiError(400, "Amount in Maxmimum ")
                }
                break
            case 'platinum':
                if ((amount < CARD_TYPE.platinum.min)) {
                    throw new ApiError(400, "Amount in Minimum ")
                }
                if ((amount > CARD_TYPE.platinum.max)) {
                    throw new ApiError(400, "Amount in Maxmimum ")
                }
                break
            default:
                throw new ApiError(400, "Card Invalid")
        }

        const now = new Date()
        const transactionCollection = fastify.mongo.db.collection('transactions')
        await transactionCollection.insertOne({
            type: 'debit',
            account: new ObjectId(account_details._id),
            user: new ObjectId(account_details.user),
            isSuccess: true,
            amount: amount,
            remark: `amount withdrawl ${amount}`,
            createdAt: now,
            updatedAt: now
        })
        const x = await accountCollection.findOneAndUpdate(
            { _id: new ObjectId(account) },
            { $inc: { amount: -1 * amount }, $set: { updatedAt: now } }
        )

        console.log(x)
        reply.code(200).send({ msg: "Withdrawal sucessful"})
    })
}
