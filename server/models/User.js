import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "student"], default: "student" },
    isVerified: { type: Boolean, default: false },
    status: { type: String, default: "active" },
    college: { type: String, default: "" },
    degree: { type: String, default: "" },
    provider: { type: String, default: "SkillVerse Credentials" },
    githubId: { type: String, default: "", index: true },
    githubUsername: { type: String, default: "" },
    googleId: { type: String, default: "" },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", UserSchema);
export default User;

