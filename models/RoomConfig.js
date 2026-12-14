const mongoose = require("mongoose");

const roomConfigSchema = new mongoose.Schema(
  {
    building: { type: String, required: true, default: "Main Block" },
    floorCount: { type: Number, required: true, min: 1, max: 30 },
    roomStart: { type: Number, required: true, min: 1 },
    roomEnd: { type: Number, required: true, min: 1 },
    studentsPerRoom: { type: Number, required: true, min: 1 },
    teacherIdPrefix: { type: String, default: "T" },
    teacherIdStart: { type: Number, default: 1 },
    teacherIdEnd: { type: Number, default: 50 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("RoomConfig", roomConfigSchema);
