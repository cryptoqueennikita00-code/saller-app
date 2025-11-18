import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { refresh } from "../middleware/refresh.js";

const router = express.Router();

// Register with role
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = new User({ name, email, password, role });
    await user.save();

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    const refresh_token = jwt.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET)

    res.status(201).json({
      token,
      refresh_token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ message: "Account is deactivated. Please contact administrator." });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
    const refresh_token = jwt.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET)

    res.json({
      token,
      refresh_token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        isActive: user.isActive
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get current user profile
router.get("/me", async (req, res) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        isActive: user.isActive
      }
    });
  } catch (error) {
    res.status(401).json({ message: "Invalid token" });
  }
});

// Change password
router.post("/change-password", async (req, res) => {
  try {
    const { currentPassword, newPassword, token } = req.body;

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create admin (super admin only) - Keep your existing route
router.post("/create-admin", async (req, res) => {
  try {
    const { name, email, password, superAdminToken } = req.body;

    // Verify super admin (simple check)
    if (superAdminToken !== process.env.SUPER_ADMIN_TOKEN) {
      return res.status(403).json({ message: "Access denied" });
    }

    const admin = new User({
      name,
      email,
      password,
      role: "admin"
    });

    await admin.save();
    res.status(201).json({ message: "Admin created successfully", admin });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Refresh User Token
router.post("/refresh-token", refresh, (req, res) => {
  try {
    const user = req.user
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET)
    return res.status(200).json({ token })
  } catch (error) {
    console.log(error)
    return res.status(500).json({ ServerError: "An error occured while fetching token" })
  }
}) 
export default router;