import ApiError from "../utils/apiError.js"
import { Account_LIMIT } from "../utils/constant.js"
import { authenticate } from "../utils/jwtauth.js"
import { addMoney, transferAccount } from "../validations/AmountValidation.js"


export async function amountRouter(fastify, opts) {
    fastify.post('/amount/add-money', { preHandler: [authenticate] }, async (req, reply) => {
        const result = addMoney.safeParse(req.body)
        if (!result.success) {
            throw new ApiError(400, "Invalid data")
        }

        const { amount, account_no } = result.data
        const { ObjectId } = fastify.mongo
        const transactionCollection = fastify.mongo.db.collection('transactions')
        const accountCollection = fastify.mongo.db.collection('accounts')

        const varified_account = await accountCollection.findOne({
            _id: new ObjectId(account_no),
            user: new ObjectId(req.user._id)
        })

        if (!varified_account) {
            throw new ApiError(400, "Use your account")
        }

        const now = new Date()
        await transactionCollection.insertOne({
            account: new ObjectId(account_no),
            user: new ObjectId(req.user._id),
            amount: parseFloat(amount),
            isSuccess: true,
            type: 'Add Money',
            remart: 'Add money',
            createdAt: now,
            updatedAt: now
        })

        await accountCollection.findOneAndUpdate(
            { _id: new ObjectId(account_no) },
            { $inc: { amount: parseFloat(amount) } , $set: { updatedAt: now } }
        )

        reply.code(200).send({ msg: 'Fund deposit succes' })
    })

    fastify.post('/amount/withdrw', { preHandler: [authenticate] }, async (req, reply) => {
        const result = addMoney.safeParse(req.body)
        if (!result.success) {
            throw new ApiError(400, "Invalid data")
        }

        const { amount, account_no } = result.data
        const { ObjectId } = fastify.mongo
        const transactionCollection = fastify.mongo.db.collection('transactions')
        const accountCollection = fastify.mongo.db.collection('accounts')

        const varified_account = await accountCollection.findOne({
            _id: new ObjectId(account_no),
            user: new ObjectId(req.user._id)
        })

        if (!varified_account) {
            throw new ApiError(400, "Use your account")
        }

        const now = new Date()
        await transactionCollection.insertOne({
            account: new ObjectId(account_no),
            amount: parseFloat(amount),
            isSuccess: true,
            type: 'withdrw Money',
            user: new ObjectId(req.user._id),
            remart: 'widthdrw money',
            createdAt: now,
            updatedAt: now
        })

        await accountCollection.findOneAndUpdate(
            { _id: new ObjectId(account_no) },
            { $inc: { amount: -1 * parseFloat(amount) } , $set: { updatedAt: now } }
        )

        reply.code(200).send({ msg: 'Fund withdrw succes' })
    })

    fastify.post('/amount/payment', { preHandler: [authenticate] }, async (req, reply) => {
        const result = transferAccount.safeParse(req.body)

        if (!result.success) {
            throw new ApiError(400, "Invalid data")
        }

        const { sender_account_no, reciver_account_no, ac_type, amount } = result.data

        const { ObjectId } = fastify.mongo
        const accountCollection = fastify.mongo.db.collection('accounts')
        const transactionCollection = fastify.mongo.db.collection('transactions')

        const sender = await accountCollection.findOne({ _id: new ObjectId(sender_account_no), user: new ObjectId(req.user._id) })
        const reciver = await accountCollection.findOne({ _id: new ObjectId(reciver_account_no) })

        if (!sender || !reciver) {
            throw new ApiError(400, "Invalid sender or reciver")
        }


        if (sender.ac_type === ac_type) {
            if (ac_type === 'current' && parseFloat(amount) > sender.amount - Account_LIMIT.current) {
                throw new ApiError(400, "Insufficient balance")
            }
            else if (parseFloat(amount) > sender.amount - Account_LIMIT.saving) {
                throw new ApiError(400, "Insufficient balance")
            }
        }

        const now = new Date()

        await transactionCollection.insertOne({
            account: new ObjectId(sender_account_no),
            amount: parseFloat(amount),
            isSuccess: true,
            type: new ObjectId(reciver_account_no),
            user: new ObjectId(req.user._id),
            remark: `Fund transered ${amount}`,
            createdAt: now,
            updatedAt: now
        })

        await transactionCollection.insertOne({
            account: new ObjectId(reciver_account_no),
            amount: parseFloat(amount),
            isSuccess: true,
            type: new ObjectId(sender_account_no),
            user: new ObjectId(reciver.user),
            remark: `Fund gained ${amount}`,
            createdAt: now,
            updatedAt: now
        })

        // await accountCollection.findOneAndUpdate(
        //     { _id: new ObjectId(sender_account_no) },
        //     { $inc: { amount: -1 * parseFloat(amount) } },
        //     { $set: { updatedAt: now } }
        // )

        await accountCollection.findOneAndUpdate(
            { _id: new ObjectId(sender_account_no) }, 
            {                                         
                $inc: { amount: -1 * parseFloat(amount) },
                $set: { updatedAt: now }       
            }               
        );

        await accountCollection.findOneAndUpdate(
            { _id: new ObjectId(reciver_account_no) },
            {
                $inc: { amount: parseFloat(amount) } ,
                $set: { updatedAt: now } 
            }
        )


        reply.code(200).send({ msg: "Fund transfer sucess" })
    })

    fastify.get('/amount/transactions', { preHandler: [authenticate] }, async (req, reply) => {
        const { ObjectId } = fastify.mongo

        const transactionCollection = fastify.mongo.db.collection('transactions')
        const transactions = await transactionCollection.find({ user: new ObjectId(req.user._id) }).toArray()

        reply.code(200).send({ transactions })
    })
}