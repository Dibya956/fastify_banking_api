import { ObjectId } from "@fastify/mongodb";
import { authenticate } from "../utils/jwtauth.js";
import { FD_id, AddNewFD } from "../validations/FixDepositValidation.js";
import ApiError from "../utils/apiError.js";

export async function fdRouter(fastify, opts) {
    fastify.post('/fd/add-new', { preHandler: [authenticate] }, async (req, reply) => {
        const result = AddNewFD.safeParse(req.body);

        if (!result.success) {
            throw new ApiError(400, "Invalid input")
        }
        const { account, amount, apply_for } = result.data

        const { ObjectId } = fastify.mongo;
        const accountCollection = fastify.mongo.db.collection('accounts');
        const existAccount = await accountCollection.findOne({ _id: new ObjectId(account) })

        if (!existAccount) {
            throw new ApiError(404, "Account Not Found")
        }

        if (parseFloat(amount) >= existAccount.amount) {
            throw new ApiError(400, "Insufficient Balanace Please Add Money ")
        }

        if (existAccount.ac_type === 'current') {
            if (existAccount.amount <= Account_LIMIT.current) {
                throw new ApiError(400, "Insufficient Balanace ")
            }
        }

        const interest_amount = parseFloat(amount) * (0.1 / 100)

        const transactionCollection = fastify.mongo.db.collection('transactions')
        const fixdepositCollection = fastify.mongo.db.collection('fix-deposits');

        const now = new Date()

        await fixdepositCollection.insertOne({
            account: new ObjectId(account),
            amount: parseFloat(amount),
            apply_for: apply_for,
            user: new ObjectId(req.user._id),
            remark: `Fund deposit ${amount}`,
            interest_amount: interest_amount,
            isClaimed: false,
            date: now,
            claimed_date: null,
            createdAt: now,
            updatedAt: now
        })

        await transactionCollection.insertOne({
            account: new ObjectId(account),
            amount: parseFloat(amount),
            isSuccess: true,
            type: 'fix_deposit',
            user: new ObjectId(req.user._id),
            remark: `Fund deposit ${amount}`,
            createdAt: now,
            updatedAt: now
        })

        await accountCollection.findOneAndUpdate(
            { _id: new ObjectId(existAccount._id) },
            { $inc: { amount: -1 * parseFloat(amount) }, $set: { updatedAt: now } }
        )

        reply.code(200).send({ msg: "Fund deposit success" })
    })

    fastify.get('/fd/get-all', { preHandler: [authenticate] }, async (req, reply) => {
        const fixdepositCollection = fastify.mongo.db.collection('fix-deposits');
        const fix_deposits = await fixdepositCollection.find(
            { user: new ObjectId(req.user._id), isClaimed: false },
            { projection: { _id: 1, apply_for: 1, amount: 1, isClaimed: 1, date: 1 } }
        ).toArray()
        reply.code(200).send({ fix_deposits })
    })

    fastify.get('/fd/get/:id', { preHandler: [authenticate] }, async (req, reply) => {
        const result = FD_id.safeParse(req.params);

        if (!result.success) {
            throw new ApiError("Invalid imput")
        }

        const { ObjectId } = fastify.mongo;
        const fixdepositCollection = fastify.mongo.db.collection('fix-deposits');
        const foundFD = await fixdepositCollection.findOne({
            user: new ObjectId(req.user._id),
            _id: new ObjectId(result.data.id),
            isClaimed: false
        })

        if (!foundFD) {
            throw new ApiError(404, "Fd not Found")
        }

        const interest_amount_per_day = Number(foundFD.amount * (0.1 / 100))

        const currentDate = new Date();
        const depositDate = new Date(foundFD.date);
        const date_difference = Math.floor((currentDate - depositDate) / (1000 * 60 * 60 * 24));
        const totalamount = interest_amount_per_day * date_difference

        reply.code(200).send({ ...foundFD, interest_amount_per_day, totalamount })
    })

    fastify.get('/fd/claim/:id', { preHandler: [authenticate] }, async (req, reply) => {
        const result = FD_id.safeParse(req.params)
        if (!result.success) {
            throw new ApiError("Invalid input")
        }

        const { ObjectId } = fastify.mongo;
        const fixdepositCollection = fastify.mongo.db.collection('fix-deposits');
        const foundFD = await fixdepositCollection.findOne({
            user: new ObjectId(req.user._id),
            _id: new ObjectId(result.data.id),
            isClaimed: false
        })

        if (!foundFD) {
            throw new ApiError(404, "FD not found")
        }

        const interest_amount_per_day = Number(foundFD.amount * (0.1 / 100))

        const currentDate = new Date();
        const depositDate = new Date(foundFD.date);
        const date_difference = Math.floor((currentDate - depositDate) / (1000 * 60 * 60 * 24));
        const totalamount = interest_amount_per_day * date_difference
        const totalClaimAmount = foundFD.amount + totalamount

        const transactionCollection = fastify.mongo.db.collection('transactions')

        await transactionCollection.insertOne({
            account: new ObjectId(foundFD.account),
            amount: parseFloat(totalClaimAmount),
            isSuccess: true,
            type: "fix_deposit",
            user: new ObjectId(req.user._id),
            remark: `Fund Claimed ${totalClaimAmount}`,
            createdAt: new Date(),
            updatedAt: new Date()
        })

        const accountCollection = fastify.mongo.db.collection('accounts');

        await accountCollection.findOneAndUpdate(
            { _id: new ObjectId(foundFD.account) },
            { $inc: { amount: parseFloat(totalClaimAmount) }, $set: { updatedAt: new Date() } }
        )

        await fixdepositCollection.findOneAndUpdate(
            { _id: new ObjectId(result.data.id) },
            { $set: { isClaimed: true, claimed_date: new Date(), updatedAt: new Date() } }
        )


        reply.code(200).send({ msg: "FD Claimed" })
    })
}