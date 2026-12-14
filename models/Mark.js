const mongoose = require("mongoose");

const markSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    subject: { type: String, required: true, trim: true },
    testName: { type: String, required: true, trim: true },
    academicYear: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    marksObtained: { type: Number, required: true, min: 0 },
    maximumMarks: { type: Number, required: true, min: 1 }
  },
  { timestamps: true }
);

markSchema.index({ student: 1, subject: 1, testName: 1, academicYear: 1 }, { unique: true });

module.exports = mongoose.model("Mark", markSchema);
