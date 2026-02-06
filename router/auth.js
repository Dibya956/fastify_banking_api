import bcryptjs from "bcrypt";
import { loginUser, registerUser } from "../validations/AuthValidation.js";
import ApiError from "../utils/apiError.js";
import { authenticate } from "../utils/jwtauth.js";

export async function authRouter(fastify, opts) {
    fastify.post('/auth/login', async (req, reply) => {
        const result = loginUser.safeParse(req.body)

        if (!result.success) {
            throw new ApiError(400, "Invalid input")
        }

        const { email, password } = result.data
        const userCollection = fastify.mongo.db.collection('users');

        const user = await userCollection.findOne({ email })
        if (!user) {
            throw new ApiError(400, "No account found")
        }

        const isMatch = await bcryptjs.compare(password, user.password)
        if (!isMatch) {
            throw new ApiError(400, "Invalid credentials")
        }

        const token = await reply.jwtSign({ _id: user._id })

        return reply.setCookie('token', token, {
            path: '/',
            httpOnly: true,
            secure: true,
            sameSite: 'strict'
        })
            .code(200).send({
                msg: "Login Success",
                token
            })
    })


    fastify.post('/auth/register', async (req, reply) => {
        const result = registerUser.safeParse(req.body)
        if (!result.success) {
            throw new ApiError(400, "Invalid input")
        }

        const { email, password, ac_type, ...rest } = result.data

        const userCollection = fastify.mongo.db.collection('users');

        const existingUser = await userCollection.findOne({ email })
        if (existingUser) {
            throw new ApiError(400, "Email already exists")
        }


        const hashedPassword = await bcryptjs.hash(password, 10)

        const accountCollection = fastify.mongo.db.collection('accounts');
        const transactionCollection = fastify.mongo.db.collection('transactions')

        const now = new Date()
        const userResult = await userCollection.insertOne(
            {
                email,
                password: hashedPassword,
                ...rest,
                ac_type: ac_type || 'saving',
                createdAt: now,
                updatedAt: now
            }
        )

        const accountResult = await accountCollection.insertOne(
            {
                user: userResult.insertedId,
                amount: 0,
                ac_type: ac_type || 'saving',
                createdAt: now,
                updatedAt: now
            }
        )

        await transactionCollection.insertOne(
            {
                user: userResult.insertedId,
                account: accountResult.insertedId,
                amount: 0,
                type: "credit",
                isSuccess: true,
                remark: "Account Opening",
                createdAt: now,
                updatedAt: now
            }
        )

        const token = await reply.jwtSign({ _id: userResult.insertedId })
        return reply.code(201).send({ msg: "Register Success", token })
    })

    fastify.get('/auth/getaccountnum', { preHandler: [authenticate] }, async (req, reply) => {
        const { ObjectId } = fastify.mongo;
        const accountCollection = fastify.mongo.db.collection('accounts');
        const accountnums = await accountCollection.find(
            { user: new ObjectId(req.user._id)},
            { projection: { _id: 1 } }
        ).toArray()

        reply.code(200).send({accountnums})
    })

    fastify.get('/auth/profile', { preHandler: [authenticate] }, async (req, reply) => {
        const profile_obj = {}

        const { ObjectId } = fastify.mongo;
        const userCollection = fastify.mongo.db.collection('users');
        const user = await userCollection.findOne(
            { _id: new ObjectId(req.user._id) },
            { projection: { name: 1, email: 1, ac_type: 1, createdAt: 1 } }
        )

        if (!user) {
            throw new ApiError(401, "Profile Not Found")
        }

        const accountCollection = fastify.mongo.db.collection('accounts');
        const account = await accountCollection.findOne(
            { user: new ObjectId(req.user._id) },
            { projection: { _id: 1, amount: 1 } }
        )

        if (account) {
            profile_obj['account_no'] = [{
                _id: account._id,
                amount: account.amount
            }]
        } else {
            profile_obj['account_no'] = []
        }


        const fixdepositCollection = fastify.mongo.db.collection('fix-deposits');

        const fixDeposits = await fixdepositCollection.find({ user: new ObjectId(req.user._id), isClaimed: false }).toArray();

        if (fixDeposits.length > 0) {
            const fd_amount = fixDeposits.map((cur) => cur.amount).reduce((pre, cur) => pre + cur, 0);
            profile_obj['fd_amount'] = fd_amount
        } else {
            profile_obj['fd_amount'] = 0
        }

        const atmCollection = fastify.mongo.db.collection('atms');

        const atms = await atmCollection.find(
            { user: new ObjectId(req.user._id) },
            { projection: { card_no: 1, card_type: 1 } }
        ).toArray();

        return { ...user, ...profile_obj, atms }
    })

    fastify.post('/auth/logout', { preHandler: [authenticate] }, async (req, reply) => {
        reply.clearCookie("token").send({ success: true })
    })

}

