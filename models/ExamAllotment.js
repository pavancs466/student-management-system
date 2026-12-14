const mongoose = require("mongoose");
const { TIME_RE } = require("../utils/constants");

const timeField = { type: String, required: true, trim: true, match: [TIME_RE, "Time must be HH:MM (24-hour)."] };

const examAllotmentSchema = new mongoose.Schema(
  {
    examName: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    // Stored as midnight UTC of the exam day
    examDate: { type: Date, required: true },
    startTime: timeField,
    endTime: timeField,
    semester: { type: Number, required: true, min: 1, max: 8 },
    department: { type: String, required: true, trim: true },
    roomNumber: { type: String, required: true, trim: true },
    floor: { type: Number, default: 1 },
    building: { type: String, required: true, trim: true },
    seatNumber: { type: String, required: true, trim: true },
    invigilator: { type: String, default: "", trim: true },
    instructions: { type: String, default: "", trim: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

examAllotmentSchema.index({ student: 1, examName: 1, subject: 1 }, { unique: true });
examAllotmentSchema.index({ examDate: 1, roomNumber: 1, seatNumber: 1 });

module.exports = mongoose.model("ExamAllotment", examAllotmentSchema);
