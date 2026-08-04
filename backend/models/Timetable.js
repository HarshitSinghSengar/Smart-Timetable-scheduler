// backend/models/Timetable.js
const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  return sequelize.define("Timetable", {
    generatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    name: DataTypes.STRING,
    createdBy: DataTypes.INTEGER,
    structure: { type: DataTypes.JSON }, // { MON: { "1": [ { batchName, subjectCode, facultyId, facultyName, roomId } ] }, ... }
    score: DataTypes.FLOAT,
    meta: { type: DataTypes.JSON },
    status: { type: DataTypes.ENUM("proposed","approved"), defaultValue: "proposed" }
  }, {
    tableName: 'timetables'
  });
};
