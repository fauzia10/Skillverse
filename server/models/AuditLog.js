import mongoose from "mongoose";

const AuditLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    timestamp: { type: String, default: () => new Date().toISOString() },
    action: { type: String, required: true },
    details: { type: String, default: "" },
    actor: { type: String, default: "SYSTEM" },
  },
  { timestamps: true }
);

export const AuditLog = mongoose.model("AuditLog", AuditLogSchema);
export default AuditLog;

