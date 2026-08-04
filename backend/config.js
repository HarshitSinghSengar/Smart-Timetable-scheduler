// backend/config.js
module.exports = {
  db: {
    host: "localhost",
    user: "root",
    password: "YOUR_DB_PASSWORD_HERE", // <-- replace
    database: "smarttimetable"
  },
  jwtSecret: "change_this_secret_in_prod",
  port: process.env.PORT || 3000,
  scheduleDays: ["MON","TUE","WED","THU","FRI"],
  slotsPerDay: 9,
  // human readable slot times - exported columns will use these
  slotTimes: [
    "9:10-10:00",
    "10:00-10:50",
    "10:50-11:40",
    "11:40-12:30",
    "12:30-1:30",
    "1:30-2:30",
    "2:30-3:20",
    "3:20-4:10",
    "4:10-5:00"
  ]
};
