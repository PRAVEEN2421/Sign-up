const express = require("express");
const app = express();
const session = require("express-session");
const path = require("path");
const userRoutes = require("./routes/userRoutes.js");
const adminRoutes = require("./routes/adminRoutes.js");
const dotenv = require("dotenv");
const morgan = require("morgan");

// 🌱 Load environment variables
dotenv.config();

// 🧠 Logger
app.use(morgan("dev"));

// 🗄️ Connect to DB
require("./models/databaseModel.js");
require("./models/userModel.js");

// ✅ Disable caching for all pages (important: place this BEFORE routes)
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

// 🖼️ View Engine setup
app.set("view engine", "hbs");
app.use(express.static(path.join(__dirname, "public")));

// 🧩 Session setup
app.use(
  session({
    secret: "my secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60, // 1 hour
    },
  })
);

// 🧾 Body parser (must come before routes)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🚦 Routes
app.use(userRoutes);
app.use(adminRoutes);

// 🚀 Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server started at http://localhost:${PORT}`);
});
