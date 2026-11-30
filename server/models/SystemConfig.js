import mongoose from "mongoose";

const SystemConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    broadcast: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export const SystemConfig = mongoose.model("SystemConfig", SystemConfigSchema);
export default SystemConfig;

