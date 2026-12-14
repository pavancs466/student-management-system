const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    usn: { type: String, required: true, unique: true, uppercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    section: { type: String, trim: true, uppercase: true, default: "A" },
    age: { type: Number, min: 15, max: 100 },
    phone: { type: String, trim: true, default: "" }
  },
  { timestamps: true }
);

studentSchema.index({ department: 1, semester: 1 });

module.exports = mongoose.model("Student", studentSchema);
