// backend/models/index.js
const { Sequelize } = require("sequelize");
const config = require("../config");

const sequelize = new Sequelize(
  config.db.database,
  config.db.user,
  config.db.password,
  {
    host: config.db.host,
    dialect: "mysql",
    logging: false
  }
);

sequelize.authenticate()
  .then(() => console.log("✅ MySQL connected"))
  .catch(err => console.error("❌ MySQL connection error:", err));

const db = {};
db.sequelize = sequelize;

// load models (each returns a model when invoked with sequelize)
db.User = require("./User")(sequelize);
db.Classroom = require("./Classroom")(sequelize);
db.Faculty = require("./Faculty")(sequelize);
db.Subject = require("./Subject")(sequelize);
db.Batch = require("./Batch")(sequelize);
db.Timetable = require("./Timetable")(sequelize);

// associations
// Subject belongs to Faculty (facultyId in Subject)
db.Subject.belongsTo(db.Faculty, { foreignKey: "facultyId", as: "Faculty" });
db.Faculty.hasMany(db.Subject, { foreignKey: "facultyId", as: "Subjects" });

module.exports = db;
