import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../server/app.js";
import { seed } from "../server/seed.js";
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
await seed({ email: "vendor@gmail.com", password: "Integration123!" });
const app = createApp({
  jwtSecret: "browser-tests-only-secret-over-thirty-two-characters",
  origins: ["http://127.0.0.1:5174"],
});
const server = app.listen(3001, "127.0.0.1");
async function shutdown() {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(0);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
