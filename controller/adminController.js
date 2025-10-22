const adminCollection = require("../models/adminModel");
const userCollection = require("../models/userModel");
const bcrypt = require("bcrypt");
const fs = require("fs");

// 🏠 ADMIN HOME
const adminHome = async (req, res) => {
  try {
    if (!req.session.admin) {
      return res.redirect("/admin");
    }

    let allUsers;

    // ✅ Show search results only if search was just performed
    if (req.session.searchTriggered) {
      allUsers = req.session.search;
      req.session.search = null;
      req.session.searchTriggered = false;
    } else {
      // ✅ Always fetch fresh data from DB
      allUsers = await userCollection.find();
    }

    res.render("adminViews/adminHomepage", { allUsers });
  } catch (err) {
    console.log("Error loading admin home:", err);
    res.status(500).send("Internal Server Error");
  }
};

// 🔐 ADMIN LOGIN PAGE
const adminLogin = async (req, res) => {
  if (req.session.admin) {
    return res.redirect("/adminHome");
  }

  res.render("adminViews/adminLoginPage", {
    invalidCredentials: req.session.adminInvalidCredentials || false,
  });

  req.session.adminInvalidCredentials = false;
};



// ✅ VERIFY ADMIN LOGIN
const adminVerification = async (req, res) => {
  try {
    const existingAdmin = await adminCollection.findOne({ email: req.body.email });

    if (!existingAdmin) {
      req.session.adminInvalidCredentials = true;
      return res.redirect("/admin");
    }

    if (
      existingAdmin.email === req.body.email &&
      existingAdmin.password === req.body.password
    ) {
      req.session.admin = true;

      fs.appendFile(
        "./adminLog.txt",
        `Admin Praveen logged in at ${new Date().toLocaleString()}\n`,
        (err) => err && console.log(err)
      );

      return res.redirect("/adminHome");
    } else {
      req.session.adminInvalidCredentials = true;
      return res.redirect("/admin");
    }
  } catch (err) {
    console.log("Login error:", err);
    res.redirect("/admin");
  }
};

// 🚪 LOGOUT
const adminLogout = async (req, res) => {
  req.session.admin = false;
  res.redirect("/admin");
};

// 🔎 SEARCH USER
const searchUser = async (req, res) => {
  try {
    const search = req.body.search.trim();
    const searchedUser = await userCollection.find({
      $or: [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ],
    });

    // ✅ store search results + mark that search was triggered
    req.session.search = searchedUser;
    req.session.searchTriggered = true;

    res.redirect("/adminHome");
  } catch (err) {
    console.log("Search error:", err);
    res.redirect("/adminHome");
  }
};

// ➕ ADD USER
const addUser = async (req, res) => {
  try {
    const { username, email, phonenumber, password } = req.body;

    const existing = await userCollection.findOne({ email });
    if (existing) {
      return res.send("Email already exists");
    }

    const encryptedPassword = bcrypt.hashSync(password, 10);
    const newUser = new userCollection({
      username,
      email,
      phonenumber,
      password: encryptedPassword,
    });

    await newUser.save();
    console.log("New user added:", newUser.username);

    // ✅ clear search cache before redirect
    req.session.search = null;
    req.session.searchTriggered = false;
    req.session.save(() => res.redirect("/adminHome"));
  } catch (err) {
    console.log("Add user error:", err);
    res.status(500).send("Error adding user");
  }
};

// ✏️ EDIT USER
const editUser = async (req, res) => {
  try {
    const { id, username, email, phonenumber, password } = req.body;

    // Re-hash only if password is changed
    const updateData = { username, email, phonenumber };
    if (password && password.trim() !== "") {
      updateData.password = bcrypt.hashSync(password, 10);
    }

    await userCollection.findByIdAndUpdate(id, { $set: updateData });

    // ✅ clear search cache and refresh DB view
    req.session.search = null;
    req.session.searchTriggered = false;
    req.session.save(() => res.redirect("/adminHome"));
  } catch (err) {
    console.log("Edit user error:", err);
    res.status(500).send("Error updating user");
  }
};

// ✏️ EDIT USER PAGE
const editUserPage = async (req, res) => {
  try {
    if (!req.session.admin) {
      return res.redirect("/admin");
    }

    const userData = await userCollection.findOne({ _id: req.query.id });
    if (!userData) return res.redirect("/adminHome");

    res.render("adminViews/adminHomepage_editUser", { userData });
  } catch (err) {
    console.log("Error loading edit page:", err);
    res.redirect("/adminHome");
  }
};

// ❌ DELETE USER
const deleteUser = async (req, res) => {
  try {
    if (!req.session.admin) return res.redirect("/admin");

    await userCollection.findByIdAndDelete(req.query.id);

    // ✅ clear cache and reload DB view
    req.session.search = null;
    req.session.searchTriggered = false;
    req.session.save(() => res.redirect("/adminHome"));
  } catch (err) {
    console.log("Delete user error:", err);
    res.redirect("/adminHome");
  }
};

module.exports = {
  adminHome,
  adminLogin,
  adminVerification,
  adminLogout,
  addUser,
  editUser,
  editUserPage,
  deleteUser,
  searchUser,
};
