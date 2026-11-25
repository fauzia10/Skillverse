import express from "express";
import { db } from "../config/db.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// GET /api/skills
router.get("/", protect, async (req, res) => {
  try {
    const skills = await db.getSkills(req.user.id);
    return res.json({
      success: true,
      skills,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch skills.",
      error: error.message,
    });
  }
});

// POST /api/skills
router.post("/", protect, async (req, res) => {
  try {
    const skillData = req.body;
    if (!skillData.name) {
      return res.status(400).json({
        success: false,
        message: "Skill name is required.",
      });
    }

    const created = await db.addSkill(req.user.id, skillData);
    return res.status(201).json({
      success: true,
      message: `Skill "${created.name}" added successfully.`,
      skill: created,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add skill.",
      error: error.message,
    });
  }
});

// PUT /api/skills/:id (Update skill or verify)
router.put("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const updated = await db.updateSkill(req.user.id, id, updates);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Skill not found.",
      });
    }

    return res.json({
      success: true,
      message: "Skill updated successfully.",
      skill: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update skill.",
      error: error.message,
    });
  }
});

// DELETE /api/skills/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    await db.deleteSkill(req.user.id, id);
    return res.json({
      success: true,
      message: "Skill deleted successfully.",
      id,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete skill.",
      error: error.message,
    });
  }
});

export default router;
