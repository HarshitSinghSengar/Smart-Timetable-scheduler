const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  return sequelize.define("User", {
    name: DataTypes.STRING,
    email: { type: DataTypes.STRING, unique: true },
    passwordHash: DataTypes.STRING,
    role: { type: DataTypes.ENUM("admin","dept-admin","scheduler"), defaultValue: "scheduler" },
    department: DataTypes.STRING
  }, {
    tableName: 'users'
  });
};
