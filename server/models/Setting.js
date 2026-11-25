import mongoose from "mongoose";

const SettingSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    profileVisibility: { type: String, default: "Public" },
    emailNotifications: { type: Boolean, default: true },
    assessmentReminders: { type: Boolean, default: true },
    githubAutoSync: { type: Boolean, default: true },
    darkMode: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Setting = mongoose.model("Setting", SettingSchema);
export default Setting;

