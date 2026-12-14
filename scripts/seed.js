const env = require("../config/env");
const mongoose = require("mongoose");
const connectDB = require("../config/database");
const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const Attendance = require("../models/Attendance");
const ExamAllotment = require("../models/ExamAllotment");
const Mark = require("../models/Mark");
const RoomConfig = require("../models/RoomConfig");
const Timetable = require("../models/Timetable");

async function seed() {
  if (env.isProd && process.env.ALLOW_SEED !== "true") {
    throw new Error("Refusing to seed in production: this script deletes ALL data. Set ALLOW_SEED=true to override.");
  }
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Student.deleteMany({}),
    Teacher.deleteMany({}),
    Attendance.deleteMany({}),
    ExamAllotment.deleteMany({}),
    Mark.deleteMany({}),
    RoomConfig.deleteMany({}),
    Timetable.deleteMany({})
  ]);

  const student = await Student.create({
    name: "Aarav Sharma",
    usn: "4VV24CS001",
    email: "student@sms.local",
    department: "CSE",
    semester: 4,
    section: "A",
    age: 20,
    phone: "9876543210"
  });

  const teacher = await Teacher.create({
    teacherCode: "T001",
    name: "Dr. Meena Rao",
    email: "teacher@sms.local",
    department: "CSE",
    subject: "Data Structures"
  });

  // Demo accounts keep fixed passwords so the README instructions work; real accounts created
  // from the admin screens get random temporary passwords and must change them at first login.
  await User.create([
    { name: "System Admin", email: "admin@sms.local", password: "Admin@12345", role: "admin" },
    { name: teacher.name, email: teacher.email, password: "Teacher@12345", role: "teacher", teacherId: teacher._id },
    { name: student.name, email: student.email, password: "Student@12345", role: "student", studentId: student._id }
  ]);

  await RoomConfig.create({
    building: "Main Academic Block",
    floorCount: 3,
    roomStart: 201,
    roomEnd: 210,
    studentsPerRoom: 30,
    teacherIdPrefix: "T",
    teacherIdStart: 1,
    teacherIdEnd: 50
  });

  await ExamAllotment.create({
    examName: "Second Internal Assessment",
    subject: "Data Structures",
    examDate: new Date(Date.UTC(2027, 0, 15)),
    startTime: "10:00",
    endTime: "11:30",
    semester: 4,
    department: "CSE",
    roomNumber: "204",
    floor: 2,
    building: "Main Academic Block",
    seatNumber: "12",
    invigilator: teacher.name,
    instructions: "Carry your college ID card and arrive 15 minutes early.",
    student: student._id
  });

  await Mark.create([
    { student: student._id, subject: "Data Structures", testName: "Test 1", academicYear: "2026-27", semester: 4, marksObtained: 24, maximumMarks: 30 },
    { student: student._id, subject: "Database Management Systems", testName: "Test 1", academicYear: "2026-27", semester: 4, marksObtained: 26, maximumMarks: 30 },
    { student: student._id, subject: "Data Structures", testName: "Test 2", academicYear: "2026-27", semester: 4, marksObtained: 27, maximumMarks: 30 }
  ]);

  await Timetable.create({
    academicYear: "2026-27",
    semester: 4,
    department: "CSE",
    section: "A",
    day: "Monday",
    subject: "Data Structures",
    teacher: teacher._id,
    room: "204",
    startTime: "09:00",
    endTime: "10:00"
  });

  const today = new Date();
  const day = (offset) => new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - offset));
  await Attendance.create([
    { student: student._id, date: day(2), status: "Present" },
    { student: student._id, date: day(1), status: "Absent" },
    { student: student._id, date: day(0), status: "Present" }
  ]);

  console.log("\nDemo data created.");
  console.log("Admin:   admin@sms.local / Admin@12345");
  console.log("Teacher: teacher@sms.local / Teacher@12345");
  console.log("Student: student@sms.local / Student@12345");
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
