const mongoose = require("mongoose");
const { mongoUri } = require("./env");

mongoose.set("strictQuery", true);

async function connectDB() {
  mongoose.connection.on("error", (err) => console.error("MongoDB error:", err.message));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected."));
  await mongoose.connect(mongoUri);
  console.log("MongoDB connected:", mongoose.connection.name);
}

module.exports = connectDB;
