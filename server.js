import Fastify from "fastify";
import fastifyMongodb from "@fastify/mongodb";
import jwt from "@fastify/jwt";
import cookies from '@fastify/cookie';

import { authRouter } from "./router/auth.js";
import { fdRouter } from "./router/fd.js";
import { atmRouter } from "./router/atm_card.js";
import { amountRouter } from "./router/amount.js";

const fastify = new Fastify({
  logger: false,
});

fastify.register(fastifyMongodb, {
  forceClose: true,
  url: process.env.MONGO_URI,
});

fastify.register(cookies);

fastify.register(jwt, {
  secret: process.env.JWT_SECRET,
  cookie: {
    cookieName: 'token',
    signed: false
  }
});

fastify.register(authRouter);
fastify.register(fdRouter);
fastify.register(atmRouter);
fastify.register(amountRouter);

const start = async () => {
  const PORT = process.env.PORT || 4000;
  try {
    await fastify.listen({ port: PORT, host: "0.0.0.0" });
    console.log(`Server listening on port ${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
