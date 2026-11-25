import mongoose from "mongoose";

const SkillSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    category: { type: String, default: "Development" },
    level: { type: mongoose.Schema.Types.Mixed, default: "Intermediate" },
    proficiency: { type: Number, default: 75 },
    verified: { type: Boolean, default: false },
    endorsements: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Skill = mongoose.model("Skill", SkillSchema);
export default Skill;

