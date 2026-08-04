const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  return sequelize.define("Classroom", {
    code: DataTypes.STRING,
    capacity: DataTypes.INTEGER,
    isLab: { type: DataTypes.BOOLEAN, defaultValue: false },
    department: DataTypes.STRING,
    shift: { type: DataTypes.STRING, defaultValue: "A" }
  }, {
    tableName: 'classrooms'
  });
};

