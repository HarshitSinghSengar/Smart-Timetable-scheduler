// backend/seed.js
const bcrypt = require("bcryptjs");
const db = require("./models");
const { User, Classroom, Faculty, Subject, Batch } = db;

async function run(){
  // Drop all tables in correct order to avoid foreign key constraints
  await db.sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  await db.sequelize.sync({ force: true });
  await db.sequelize.query('SET FOREIGN_KEY_CHECKS = 1');

  const adminPass = await bcrypt.hash("admin123", 10);
  await User.create({ name:"Admin", email:"admin@college.edu", passwordHash: adminPass, role:"admin" });

  await Classroom.bulkCreate([
    { code:"008 D", capacity:60, isLab:false, shift:"A", department:"IT" },
    { code:"003 D", capacity:30, isLab:true, shift:"A", department:"IT" },
    { code:"101 A", capacity:50, isLab:false, shift:"A", department:"CSE" },
    { code:"102 A", capacity:40, isLab:true, shift:"A", department:"CSE" },
    { code:"201 B", capacity:45, isLab:false, shift:"B", department:"ECE" },
    { code:"202 B", capacity:35, isLab:true, shift:"B", department:"ECE" },
    { code:"301 C", capacity:55, isLab:false, shift:"A", department:"ME" },
    { code:"302 C", capacity:25, isLab:true, shift:"A", department:"ME" }
  ]);

  await Faculty.bulkCreate([
    { name:"Mr. K. P. Prabhanjan", abbr:"KPJ", department:"IT", maxLoadPerWeek:12 },
    { name:"Mr. Siddharth", abbr:"SID", department:"IT", maxLoadPerWeek:10 },
    { name:"Mr. Alok Raj", abbr:"ALK", department:"IT", maxLoadPerWeek:10 },
    { name:"Ms. Sarika", abbr:"SRK", department:"IT", maxLoadPerWeek:8 },
    { name:"Dr. Rajesh Kumar", abbr:"RK", department:"CSE", maxLoadPerWeek:12 },
    { name:"Ms. Priya Sharma", abbr:"PS", department:"CSE", maxLoadPerWeek:10 },
    { name:"Mr. Amit Singh", abbr:"AS", department:"CSE", maxLoadPerWeek:8 },
    { name:"Dr. Neha Gupta", abbr:"NG", department:"ECE", maxLoadPerWeek:12 },
    { name:"Mr. Vikram Patel", abbr:"VP", department:"ECE", maxLoadPerWeek:10 },
    { name:"Ms. Anjali Verma", abbr:"AV", department:"ECE", maxLoadPerWeek:8 },
    { name:"Dr. Ravi Kumar", abbr:"RK", department:"ME", maxLoadPerWeek:12 },
    { name:"Mr. Suresh Yadav", abbr:"SY", department:"ME", maxLoadPerWeek:10 }
  ]);

  await Subject.bulkCreate([
    { code:"ACSE0701", title:"COMPUTER VISION", abbr:"CV", department:"IT", isLab:false, teachingLoadPerWeek:4 },
    { code:"ACSE0751", title:"COMPUTER VISION LAB", abbr:"CV LAB", department:"IT", isLab:true, teachingLoadPerWeek:2 },
    { code:"AOE0761", title:"PROJECT MANAGEMENT", abbr:"PM", department:"IT", isLab:false, teachingLoadPerWeek:3 },
    { code:"AOE0765", title:"HUMAN PSYCHOLOGY", abbr:"HP", department:"IT", isLab:false, teachingLoadPerWeek:3 },
    { code:"CSE1001", title:"DATA STRUCTURES", abbr:"DS", department:"CSE", isLab:false, teachingLoadPerWeek:4 },
    { code:"CSE1002", title:"DATA STRUCTURES LAB", abbr:"DS LAB", department:"CSE", isLab:true, teachingLoadPerWeek:2 },
    { code:"CSE1003", title:"ALGORITHMS", abbr:"ALGO", department:"CSE", isLab:false, teachingLoadPerWeek:3 },
    { code:"ECE2001", title:"DIGITAL ELECTRONICS", abbr:"DE", department:"ECE", isLab:false, teachingLoadPerWeek:4 },
    { code:"ECE2002", title:"DIGITAL ELECTRONICS LAB", abbr:"DE LAB", department:"ECE", isLab:true, teachingLoadPerWeek:2 },
    { code:"ECE2003", title:"SIGNALS & SYSTEMS", abbr:"SS", department:"ECE", isLab:false, teachingLoadPerWeek:3 },
    { code:"ME3001", title:"THERMODYNAMICS", abbr:"TD", department:"ME", isLab:false, teachingLoadPerWeek:4 },
    { code:"ME3002", title:"THERMODYNAMICS LAB", abbr:"TD LAB", department:"ME", isLab:true, teachingLoadPerWeek:2 },
    { code:"ME3003", title:"MACHINE DESIGN", abbr:"MD", department:"ME", isLab:false, teachingLoadPerWeek:3 }
  ]);

  await Batch.bulkCreate([
    {
      name:"BTech-IT-2023-A",
      program:"UG",
      department:"IT",
      semester:5,
      size:55,
      shift:"A",
      subjects: [
        { subjectCode:"ACSE0701", requiredSlots:4 },
        { subjectCode:"ACSE0751", requiredSlots:2 },
        { subjectCode:"AOE0761", requiredSlots:3 }
      ]
    },
    {
      name:"BTech-CSE-2023-A",
      program:"UG",
      department:"CSE",
      semester:5,
      size:60,
      shift:"A",
      subjects: [
        { subjectCode:"CSE1001", requiredSlots:4 },
        { subjectCode:"CSE1002", requiredSlots:2 },
        { subjectCode:"CSE1003", requiredSlots:3 }
      ]
    },
    {
      name:"BTech-ECE-2023-B",
      program:"UG",
      department:"ECE",
      semester:5,
      size:50,
      shift:"B",
      subjects: [
        { subjectCode:"ECE2001", requiredSlots:4 },
        { subjectCode:"ECE2002", requiredSlots:2 },
        { subjectCode:"ECE2003", requiredSlots:3 }
      ]
    },
    {
      name:"BTech-ME-2023-A",
      program:"UG",
      department:"ME",
      semester:5,
      size:45,
      shift:"A",
      subjects: [
        { subjectCode:"ME3001", requiredSlots:4 },
        { subjectCode:"ME3002", requiredSlots:2 },
        { subjectCode:"ME3003", requiredSlots:3 }
      ]
    }
  ]);

  console.log("✅ Seed complete");
  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
