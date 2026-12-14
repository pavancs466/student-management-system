const env = require("./config/env");
const mongoose = require("mongoose");
const app = require("./app");
const connectDB = require("./config/database");

let server;

async function startServer() {
  try {
    await connectDB();
    server = app.listen(env.port, () => {
      console.log(`Student Management System running at http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error("Unable to start application:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received, shutting down...`);
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));

startServer();
