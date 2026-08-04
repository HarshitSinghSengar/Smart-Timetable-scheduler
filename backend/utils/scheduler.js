// backend/utils/scheduler.js
const { v4: uuidv4 } = require("uuid");
const _ = require("lodash");
const config = require("../config");

function deepClone(o){ return JSON.parse(JSON.stringify(o)); }

async function generateSchedules({ rooms, faculties, subjects, batches, candidates = 3 }) {
  // normalize .toJSON if passed as model instances
  rooms = rooms.map(r => (r.toJSON ? r.toJSON() : r));
  faculties = faculties.map(f => (f.toJSON ? f.toJSON() : f));
  subjects = subjects.map(s => (s.toJSON ? s.toJSON() : s));
  batches = batches.map(b => (b.toJSON ? b.toJSON() : b));

  const days = config.scheduleDays;
  const slotsCount = config.slotsPerDay;

  // Map subjects by code for lookup
  const subjMap = {};
  subjects.forEach(s => subjMap[s.code] = s);

  // Build tasks = each required slot for each batch-subject
  const tasks = [];
  batches.forEach(batch => {
    (batch.subjects || []).forEach(sinfo => {
      const count = sinfo.requiredSlots || (subjMap[sinfo.subjectCode] && subjMap[sinfo.subjectCode].teachingLoadPerWeek) || 1;
      for(let i=0;i<count;i++){
        tasks.push({
          id: uuidv4(),
          batchId: batch.id,
          batchName: batch.name,
          subjectCode: sinfo.subjectCode,
          isLab: (subjMap[sinfo.subjectCode] && subjMap[sinfo.subjectCode].isLab) || false,
          size: batch.size
        });
      }
    });
  });

  // simple candidate generator - randomized placement
  const results = [];
  for(let c=0;c<candidates;c++){
    // create empty structure
    const structure = {};
    days.forEach(d => {
      structure[d] = {};
      for(let s=1;s<=slotsCount;s++) {
        structure[d][String(s)] = [];
      }
    });

    // shuffle tasks
    const order = _.shuffle(tasks);
    order.forEach(t => {
      let day, slot;
      // keep picking until not slot 5
      do {
        day = _.sample(days);
        slot = String(Math.ceil(Math.random() * slotsCount));
      } while (slot === "5");

      // pick room matching lab requirement if possible
      const possibleRooms = rooms.filter(r => {
        if(t.isLab && !r.isLab) return false;
        if(r.shift && batchShiftMismatch(r)) return false;
        return true;
      });
      const room = (possibleRooms.length ? _.sample(possibleRooms) : _.sample(rooms));
      const faculty = faculties.length ? _.sample(faculties) : { id:null, name:"TBA", abbr:"TBA" };
      // place entry
      structure[day][slot].push({
        taskId: t.id,
        batchName: t.batchName,
        subjectCode: t.subjectCode,
        subjectAbbr: (subjMap[t.subjectCode] && subjMap[t.subjectCode].abbr) || t.subjectCode,
        subjectName: (subjMap[t.subjectCode] && subjMap[t.subjectCode].title) || "",
        subjectTitle: (subjMap[t.subjectCode] && subjMap[t.subjectCode].title) || "",
        facultyId: faculty.id || null,
        facultyName: faculty.name || "",
        facultyAbbr: faculty.abbr || (faculty.name ? faculty.name.split(" ").map(n=>n[0]).join("").toUpperCase() : ""),
        roomId: room.code || ""
      });
    });

    results.push({
      name: `Candidate-${c+1}`,
      structure,
      score: 0,
      meta: { generatedAt: new Date() }
    });
  }

  return results;
}

function batchShiftMismatch(room){
  // placeholder - here you could check room.shift vs batch.shift; left false so nothing excluded
  return false;
}

module.exports = { generateSchedules };
