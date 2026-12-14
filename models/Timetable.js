const mongoose = require("mongoose");
const { DAYS } = require("../utils/constants");

const timetableSchema = new mongoose.Schema(
  {
    academicYear: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    department: { type: String, required: true, trim: true },
    section: { type: String, default: "A", trim: true, uppercase: true },
    day: { type: String, enum: DAYS, required: true },
    subject: { type: String, required: true, trim: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
    room: { type: String, required: true, trim: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true }
  },
  { timestamps: true }
);

timetableSchema.index(
  { academicYear: 1, semester: 1, department: 1, section: 1, day: 1, startTime: 1 },
  { unique: true }
);
timetableSchema.index({ teacher: 1 });

module.exports = mongoose.model("Timetable", timetableSchema);
