import express from "express";
import { db } from "../config/db.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// GET /api/profile
router.get("/", protect, async (req, res) => {
  try {
    const profile = await db.getProfile(req.user.id);
    const avatar = await db.getAvatar(req.user.id);

    return res.json({
      success: true,
      profile: profile || {},
      avatar: avatar || null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch profile.",
      error: error.message,
    });
  }
});

// PUT /api/profile
router.put("/", protect, async (req, res) => {
  try {
    const updates = req.body;
    const updatedProfile = await db.setProfile(req.user.id, updates);

    // Also sync name/college on user record if changed
    if (updates.name || updates.college) {
      await db.updateUser(req.user.id, {
        ...(updates.name ? { name: updates.name } : {}),
        ...(updates.college ? { college: updates.college } : {}),
      });
    }

    return res.json({
      success: true,
      message: "Profile updated successfully.",
      profile: updatedProfile,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
      error: error.message,
    });
  }
});

// PUT /api/profile/avatar
router.put("/avatar", protect, async (req, res) => {
  try {
    const { avatar } = req.body;
    if (!avatar) {
      return res.status(400).json({
        success: false,
        message: "Avatar data is required.",
      });
    }

    const savedAvatar = await db.setAvatar(req.user.id, avatar);
    return res.json({
      success: true,
      message: "Avatar updated successfully.",
      avatar: savedAvatar,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update avatar.",
      error: error.message,
    });
  }
});

export default router;
