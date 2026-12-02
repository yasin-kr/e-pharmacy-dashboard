import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
const app = createApp({
  jwtSecret: process.env.JWT_SECRET,
  origins: (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim()),
  trustProxy: process.env.TRUST_PROXY === "1" ? 1 : false,
  revision: process.env.RENDER_GIT_COMMIT || null,
});
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
await mongoose.connect(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 10000,
});
const server = app.listen(Number(process.env.PORT) || 3000, "0.0.0.0", () =>
  console.log("E-Pharmacy API is ready."),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
