import mongoose from "mongoose";

const ProfileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, default: "Student Developer" },
    email: { type: String, default: "" },
    college: { type: String, default: "" },
    degree: { type: String, default: "" },
    graduationYear: { type: Number, default: () => new Date().getFullYear() + 2 },
    cgpa: { type: String, default: "8.5" },
    targetRole: { type: String, default: "Full Stack Engineer" },
    bio: { type: String, default: "Aspiring software engineer passionate about building impactful technology." },
    githubUsername: { type: String, default: "" },
    leetcodeUsername: { type: String, default: "" },
    codeforcesUsername: { type: String, default: "" },
    hackerrankUsername: { type: String, default: "" },
    gfgUsername: { type: String, default: "" },
    codechefUsername: { type: String, default: "" },
    coursework: {
      type: [String],
      default: [
        "Data Structures & Algorithms",
        "Database Management Systems",
        "Operating Systems",
        "Computer Networks",
      ],
    },
    avatar: { type: String, default: null },
    github: { type: String, default: "" },
    githubRepos: { type: Number, default: 0 },
    githubContributions: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Profile = mongoose.model("Profile", ProfileSchema);
export default Profile;

