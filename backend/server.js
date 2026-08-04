// backend/server.js
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const config = require("./config");
const db = require("./models"); // loads models and sequelize

// routes
const authRoutes = require("./routes/auth");
const dataRoutes = require("./routes/data");
const scheduleRoutes = require("./routes/schedule");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// mount routes
app.use("/api/auth", authRoutes);
app.use("/api/data", dataRoutes);
app.use("/api/schedule", scheduleRoutes);

app.get("/", (req, res) => res.json({ message: "Smart Timetable Backend is running ✅" }));

// sync DB and start
db.sequelize.sync({ alter: true }) // alter:true updates schema safely; use force:true only when you want to drop tables
  .then(() => {
    console.log("✅ Database synced");
    app.listen(config.port, () => console.log(`🚀 Server running on port ${config.port}`));
  })
  .catch(err => {
    console.error("❌ DB sync error:", err);
    process.exit(1);
  });
