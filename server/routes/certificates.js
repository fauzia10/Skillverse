import express from "express";
import { db } from "../config/db.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// GET /api/certificates
router.get("/", protect, async (req, res) => {
  try {
    const certificates = await db.getCertificates(req.user.id);
    return res.json({
      success: true,
      certificates,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch certificates.",
      error: error.message,
    });
  }
});

// POST /api/certificates
router.post("/", protect, async (req, res) => {
  try {
    const certData = req.body;
    if (!certData.title) {
      return res.status(400).json({
        success: false,
        message: "Certificate title is required.",
      });
    }

    const created = await db.addCertificate(req.user.id, certData);
    return res.status(201).json({
      success: true,
      message: `Certificate "${created.title}" added successfully.`,
      certificate: created,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to add certificate.",
      error: error.message,
    });
  }
});

// DELETE /api/certificates/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    await db.deleteCertificate(req.user.id, id);
    return res.json({
      success: true,
      message: "Certificate deleted successfully.",
      id,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete certificate.",
      error: error.message,
    });
  }
});

export default router;
