const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  return sequelize.define("Batch", {
    name: DataTypes.STRING,
    program: DataTypes.STRING,
    department: DataTypes.STRING,
    semester: DataTypes.INTEGER,
    size: DataTypes.INTEGER,
    shift: { type: DataTypes.STRING, defaultValue: "A" },
    subjects: { type: DataTypes.JSON, defaultValue: [] }
  }, {
    tableName: 'batches'
  });
};

