const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    teacherCode: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Teacher", teacherSchema);
