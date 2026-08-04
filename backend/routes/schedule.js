// backend/routes/schedule.js
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const config = require("../config");
const scheduler = require("../utils/scheduler");
const ExcelJS = require("exceljs");
const db = require("../models");
const { Timetable, Subject, Faculty } = db;

function auth(req,res,next){
  const auth = req.headers.authorization;
  if(!auth) return res.status(401).json({error:"no token"});
  try { req.user = jwt.verify(auth.split(" ")[1], config.jwtSecret); next(); }
  catch(e){ return res.status(401).json({error:"invalid token"})}
}
router.use(auth);

// Run scheduler: returns saved timetables
router.post("/run", async (req,res) => {
  try {
    const opts = req.body || {};
    const candidates = opts.candidates || 3;
    const department = opts.department;
    
    // Build where conditions
    const whereConditions = {};
    if (opts.shift) whereConditions.shift = opts.shift;
    if (department) whereConditions.department = department;
    
    const rooms = await db.Classroom.findAll({ where: whereConditions });
    const faculties = await db.Faculty.findAll({ where: department ? { department } : {} });
    const subjects = await db.Subject.findAll({ where: department ? { department } : {} });
    const batches = await db.Batch.findAll({ where: whereConditions });

    // Check for missing data
    if (!batches.length) return res.json({ ok: false, error: "No batches found for selected criteria. Please add at least one batch." });
    if (!rooms.length) return res.json({ ok: false, error: "No classrooms found for selected criteria. Please add at least one classroom." });
    if (!subjects.length) return res.json({ ok: false, error: "No subjects found. Please add at least one subject." });
    if (!faculties.length) return res.json({ ok: false, error: "No faculty found. Please add at least one faculty." });

    // If department is specified, generate timetable for that department only
    if (department) {
      const results = await scheduler.generateSchedules({ rooms, faculties, subjects, batches, candidates, config });
      const saved = [];
      for(const r of results){
        const t = await Timetable.create({
          name: `${department} - ${r.name}`,
          createdBy: req.user.id,
          structure: r.structure,
          score: r.score,
          meta: r.meta
        });
        saved.push(t);
      }
      if (!saved.length) return res.json({ ok: false, error: "Scheduler could not generate any timetable. Please check your data." });
      return res.json({ ok: true, results: saved });
    }

    // Group batches by department (branch) - for backward compatibility
    const branchGroups = {};
    batches.forEach(b => {
      if (!branchGroups[b.department]) branchGroups[b.department] = [];
      branchGroups[b.department].push(b);
    });

    const saved = [];
    for (const branch in branchGroups) {
      // Filter subjects and faculties for this branch
      const branchBatches = branchGroups[branch];
      const branchSubjects = subjects.filter(s => s.department === branch);
      const branchFaculties = faculties.filter(f => f.department === branch);
      const branchRooms = rooms.filter(r => r.department === branch);
      // If no subjects/faculties/rooms for branch, skip
      if (!branchSubjects.length || !branchFaculties.length || !branchRooms.length) continue;
      const results = await scheduler.generateSchedules({ rooms: branchRooms, faculties: branchFaculties, subjects: branchSubjects, batches: branchBatches, candidates, config });
      for(const r of results){
        const t = await Timetable.create({
          name: `${branch} - ${r.name}`,
          createdBy: req.user.id,
          structure: r.structure,
          score: r.score,
          meta: r.meta
        });
        saved.push(t);
      }
    }
    if (!saved.length) return res.json({ ok: false, error: "Scheduler could not generate any timetable. Please check your data." });
    res.json({ ok: true, results: saved });
  } catch(e){ console.error(e); res.status(500).json({ error: e.message }); }
});

// Export timetable (Excel) by timetable id
router.get("/export/:id", async (req, res) => {
  try {
    const tid = req.params.id;
    const t = await Timetable.findByPk(tid);
    if(!t) return res.status(404).json({ error: "not found" });

    const structure = t.structure || {};
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Timetable");

    // Fetch batch info for user-friendly names
    const batchMap = {};
    const batches = await db.Batch.findAll();
    batches.forEach(b => {
      batchMap[b.name] = `${b.program} Sem ${b.semester} (${b.department})`;
    });

    // Header section (merged cells, custom fonts)
    sheet.mergeCells('A1:I1');
    sheet.getCell('A1').value = 'Noida Institute of Engineering & Technology, Greater Noida';
    sheet.getCell('A1').font = { bold: true, size: 14 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.mergeCells('A2:I2');
    sheet.getCell('A2').value = 'Department of Information Technology';
    sheet.getCell('A2').font = { italic: true, size: 12 };
    sheet.getCell('A2').alignment = { horizontal: 'center' };

    sheet.mergeCells('A3:I3');
    sheet.getCell('A3').value = 'Time Table Odd Semester 2025 - 26';
    sheet.getCell('A3').font = { bold: true, size: 12 };
    sheet.getCell('A3').alignment = { horizontal: 'center' };

    sheet.mergeCells('A4:I4');
    sheet.getCell('A4').value = '4th Year Coordinator : Mr. K.P. Prabhanjan';
    sheet.getCell('A4').alignment = { horizontal: 'left' };

    sheet.mergeCells('J1:N4');
    sheet.getCell('J1').value = 'B.Tech 3rd Year\nSem : VII\nRoom No : 008 D\nMode of Class : Offline';
    sheet.getCell('J1').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    sheet.getCell('J1').font = { bold: true, size: 12 };

    // Timetable grid header
    const slotTimes = config.slotTimes;
    const headerRow = ["DAY/TIME", ...slotTimes];
    sheet.addRow([]); // row 5 blank
    sheet.addRow(headerRow); // row 6
    sheet.getRow(6).font = { bold: true };

    // Create subject lookup map for names
    const subjectMap = {};
    const allSubjects = await Subject.findAll();
    allSubjects.forEach(s => {
      subjectMap[s.code] = s.title;
    });

    // Timetable grid
    const days = ["MON","TUE","WED","THU","FRI"];
    let rowIdx = 7;
    for (const d of days) {
      const row = [d];
      for (let i = 1; i <= slotTimes.length; i++) {
        const cellEntries = (structure[d] && structure[d][String(i)]) || [];
          const formatted = cellEntries.map(e => {
            const subjectAbbr = e.subjectAbbr || e.subjectCode || "";
            const subjectName = e.subjectName || e.subjectTitle || subjectMap[e.subjectCode] || "";
            const facultyName = e.facultyName || e.facultyAbbr || "";
            return `${subjectAbbr} - ${subjectName} (${facultyName})`;
          }).join("\n");
        row.push(formatted);
      }
      sheet.addRow(row);
      rowIdx++;
    }

    // Add LUNCH row after Wednesday
    sheet.addRow(["", "", "", "", "LUNCH", "", "", "", "", ""]);
    rowIdx++;

    // Subject/Faculty legend table
    sheet.addRow([]); // blank
    rowIdx++;
    sheet.addRow(["S.No","Sub Code","Abbreviation","Subject Name","Faculty Abbreviation"]);
    sheet.getRow(rowIdx+1).font = { bold: true };

    // fetch subjects with faculty
    const subjects = await Subject.findAll({ include: { model: Faculty, as: "Faculty" } });
    let idx = 1;
    for (const s of subjects) {
      const facAb = s.Faculty ? s.Faculty.abbr : "TBA";
      sheet.addRow([idx++, s.code, s.abbr || "", s.title, facAb]);
      rowIdx++;
    }

    // Signature rows
    sheet.addRow([]);
    sheet.addRow(["Signature of Time Table Coordinator", "Signature of HOD", "Signature of Dean"]);

    // Set column widths
    for(let i=1;i<=14;i++) sheet.getColumn(i).width = 18;

    // Response send
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="timetable-${t.id}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "export failed" });
  }
});

module.exports = router;
