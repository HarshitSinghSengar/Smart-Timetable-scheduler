// backend/routes/data.js
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const config = require("../config");
const db = require("../models");
const { Classroom, Faculty, Subject, Batch, Timetable, User } = db;

function auth(req, res, next) {
  const auth = req.headers.authorization;
  if(!auth) return res.status(401).json({ error: "no token" });
  try {
    req.user = jwt.verify(auth.split(" ")[1], config.jwtSecret);
    next();
  } catch (e) {
    res.status(401).json({ error: "invalid token" });
  }
}
router.use(auth);

// Users listing (admin)
router.get("/users", async (req, res) => {
  const users = await User.findAll({ attributes: ["id","name","email","role","department"] });
  res.json({ users });
});

// Classrooms
router.get("/classrooms", async (req, res) => res.json(await Classroom.findAll()));
router.post("/classrooms", async (req, res) => {
  try { const r = await Classroom.create(req.body); res.json(r); } catch(e){ res.status(400).json({error:e.message}); }
});
router.delete("/classrooms/:id", async (req,res)=> { await Classroom.destroy({ where:{ id: req.params.id } }); res.json({ok:true}); });

// Faculty
router.get("/faculty", async (req,res)=> res.json(await Faculty.findAll()));
router.post("/faculty", async (req,res)=> {
  try { const f = await Faculty.create(req.body); res.json(f); } catch(e){ res.status(400).json({error:e.message}); }
});
router.delete("/faculty/:id", async (req,res)=> { await Faculty.destroy({ where:{ id: req.params.id } }); res.json({ok:true}); });

// Subjects
router.get("/subjects", async (req,res)=> res.json(await Subject.findAll({ include: { model: Faculty, as: "Faculty" } })));
router.post("/subjects", async (req,res)=> { try { const s = await Subject.create(req.body); res.json(s); } catch(e){ res.status(400).json({error:e.message}); }});
router.delete("/subjects/:id", async (req,res)=> { await Subject.destroy({ where:{ id: req.params.id } }); res.json({ok:true}); });

// Batches
router.get("/batches", async (req,res)=> res.json(await Batch.findAll()));
router.post("/batches", async (req,res)=> { try { const b = await Batch.create(req.body); res.json(b); } catch(e){ res.status(400).json({error:e.message}); }});
router.delete("/batches/:id", async (req,res)=> { await Batch.destroy({ where:{ id: req.params.id } }); res.json({ok:true}); });

// Departments
router.get("/departments", async (req, res) => {
  try {
    const departments = await db.sequelize.query(
      'SELECT DISTINCT department FROM (SELECT department FROM Subjects UNION SELECT department FROM Faculty UNION SELECT department FROM Batches UNION SELECT department FROM Classrooms) AS depts WHERE department IS NOT NULL',
      { type: db.sequelize.QueryTypes.SELECT }
    );
    res.json({ departments: departments.map(d => d.department) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Timetables (list & approve)
router.get("/timetables", async (_,res)=> res.json(await Timetable.findAll({ order:[["score","DESC"],["generatedAt","DESC"]] })));
router.post("/timetables/:id/approve", async (req,res)=>{
  const t = await Timetable.findByPk(req.params.id);
  if(!t) return res.status(404).json({error:"not found"});
  t.status="approved"; await t.save();
  res.json(t);
});

module.exports = router;
