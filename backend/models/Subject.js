const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  return sequelize.define("Subject", {
    code: DataTypes.STRING,
    title: DataTypes.STRING,
    department: DataTypes.STRING,
    isLab: { type: DataTypes.BOOLEAN, defaultValue: false },
    teachingLoadPerWeek: DataTypes.INTEGER,
    allowedCombinations: { type: DataTypes.JSON, defaultValue: [] }
  }, {
    tableName: 'subjects'
  });
};

