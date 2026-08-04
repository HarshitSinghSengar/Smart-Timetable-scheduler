// backend/models/Faculty.js
const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  return sequelize.define("Faculty", {
    name: DataTypes.STRING,
    email: DataTypes.STRING,
    department: DataTypes.STRING,
    maxLoadPerWeek: DataTypes.INTEGER,
    abbr: DataTypes.STRING, // KPJ, AKS, etc.
    unavailable: { type: DataTypes.JSON, defaultValue: [] },
    preferredSlots: { type: DataTypes.JSON, defaultValue: [] }
  }, {
    tableName: 'faculty'
  });
};
