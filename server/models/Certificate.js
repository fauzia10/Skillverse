import mongoose from "mongoose";

const CertificateSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    issuer: { type: String, default: "" },
    issueDate: { type: String, default: "" },
    credentialId: { type: String, default: "" },
    credentialUrl: { type: String, default: "" },
    verified: { type: Boolean, default: false },
    skills: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const Certificate = mongoose.model("Certificate", CertificateSchema);
export default Certificate;

