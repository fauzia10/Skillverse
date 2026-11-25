import express from "express";
import { db } from "../config/db.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// GET /api/settings
router.get("/", protect, async (req, res) => {
  try {
    const settings = await db.getSettings(req.user.id);
    return res.json({
      success: true,
      settings: settings || {},
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch settings.",
      error: error.message,
    });
  }
});

// PUT /api/settings
router.put("/", protect, async (req, res) => {
  try {
    const updates = req.body;
    const updatedSettings = await db.setSettings(req.user.id, updates);
    return res.json({
      success: true,
      message: "Settings updated successfully.",
      settings: updatedSettings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update settings.",
      error: error.message,
    });
  }
});

export default router;
