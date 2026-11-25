import express from "express";
import { db } from "../config/db.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// GET /api/projects
router.get("/", protect, async (req, res) => {
  try {
    const projects = await db.getProjects(req.user.id);
    return res.json({
      success: true,
      projects,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch projects.",
      error: error.message,
    });
  }
});

// POST /api/projects
router.post("/", protect, async (req, res) => {
  try {
    const projectData = req.body;
    if (!projectData.title) {
      return res.status(400).json({
        success: false,
        message: "Project title is required.",
      });
    }

    const created = await db.addProject(req.user.id, projectData);
    return res.status(201).json({
      success: true,
      message: `Project "${created.title}" published successfully.`,
      project: created,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add project.",
      error: error.message,
    });
  }
});

// PUT /api/projects/:id
router.put("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const updated = await db.updateProject(req.user.id, id, updates);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    return res.json({
      success: true,
      message: "Project updated successfully.",
      project: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update project.",
      error: error.message,
    });
  }
});

// DELETE /api/projects/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    await db.deleteProject(req.user.id, id);
    return res.json({
      success: true,
      message: "Project deleted successfully.",
      id,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete project.",
      error: error.message,
    });
  }
});

export default router;
