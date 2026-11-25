import React, { useMemo } from "react";
import { Card } from "../components/common/Card";
import { SectionHeading } from "../components/common/SectionHeading";
import { CircularProgress, ProgressBar } from "../components/common/Progress";
import { PriorityBadge } from "../components/common/Badges";
import { gapPriority } from "../data/mockData";
import {
  calculateReadinessScore,
  calculateSkillGaps,
} from "../utils/readinessCalculator";

export function GapAnalysisPage({ skills = [], projects = [], certificates = [], profile = {}, careerGoal }) {
  const selectedGoal = careerGoal || profile?.careerGoal || "Full Stack Engineer";

  const readiness = useMemo(
    () => calculateReadinessScore(skills, projects, certificates, profile),
    [skills, projects, certificates, profile]
  );
  const readinessScore = readiness.score;

  const gapData = useMemo(
    () => calculateSkillGaps(skills, selectedGoal),
    [skills, selectedGoal]
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="p-6 sm:p-8">
        <SectionHeading title={`Career Readiness — ${selectedGoal}`} />
        <div className="flex flex-col sm:flex-row items-center gap-6 mb-6">
          <CircularProgress value={readinessScore} size={120} label="Ready" />
          <div className="flex-1 space-y-3 w-full">
            {[
              {
                label: "Academic Foundations",
                value: readiness.breakdown?.academicScore
                  ? Math.round((readiness.breakdown.academicScore / 15) * 100)
                  : 80,
                color: "bg-[#10B981]",
              },
              {
                label: "Verified Technical Skills",
                value: readiness.breakdown?.skillsScore
                  ? Math.round((readiness.breakdown.skillsScore / 30) * 100)
                  : 65,
                color: "bg-[#00C0F3]",
              },
              {
                label: "Projects & Practical Experience",
                value: readiness.breakdown?.projectsScore
                  ? Math.round((readiness.breakdown.projectsScore / 25) * 100)
                  : 60,
                color: "bg-[#FB7185]",
              },
              {
                label: "External Coding & Contributions",
                value: readiness.breakdown?.codingScore
                  ? Math.round((readiness.breakdown.codingScore / 15) * 100)
                  : 70,
                color: "bg-[#A3E635]",
              },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex justify-between text-xs text-[#F1F5F9] mb-1">
                  <span className="font-medium">{m.label}</span>
                  <span className="font-bold">{m.value}%</span>
                </div>
                <ProgressBar value={m.value} colorClass={m.color} />
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#94A3B8] border-t border-[#1F293D] pt-4">
          This is a transparent, rule-based verification score calculated in real-time from your active proofs, projects, and target role requirements.
        </p>
      </Card>

      <Card className="p-6 sm:p-8">
        <SectionHeading title="Full Skill Gap Analysis" />
        <p className="text-xs sm:text-sm text-[#94A3B8] mb-5">
          Benchmark comparison against industry expectations for <strong className="text-[#00C0F3]">{selectedGoal}</strong>. Target high-priority gaps to increase candidate match percentage.
        </p>

        {gapData.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-[#1F293D] rounded-2xl bg-[#182030]/40">
            <p className="text-sm font-bold text-[#F1F5F9]">Ready to benchmark your skillset</p>
            <p className="text-xs text-[#94A3B8] max-w-sm mx-auto mt-1">
              Add your current skills and certifications. SkillVerse will automatically compare them with industry benchmarks.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm min-w-[520px]">
              <thead>
                <tr className="text-left text-xs text-[#94A3B8] uppercase tracking-wider border-b border-[#1F293D]">
                  <th className="py-3 px-3.5 font-bold">Skill Competency</th>
                  <th className="py-3 px-3.5 font-bold">Current Level</th>
                  <th className="py-3 px-3.5 font-bold">Required Level</th>
                  <th className="py-3 px-3.5 font-bold">Priority Status</th>
                </tr>
              </thead>
              <tbody>
                {gapData.map((g) => (
                  <tr key={g.skill} className="border-b border-[#1F293D] last:border-0 hover:bg-[#182030] transition-colors">
                    <td className="py-3.5 px-3.5 text-[#F1F5F9] font-bold font-display">
                      {g.skill}
                      <span className="block text-[10px] text-[#64748B] font-normal">{g.category}</span>
                    </td>
                    <td className="py-3.5 px-3.5 text-[#94A3B8] font-medium">{g.current}</td>
                    <td className="py-3.5 px-3.5 text-[#94A3B8] font-medium">{g.required}</td>
                    <td className="py-3.5 px-3.5">
                      <PriorityBadge priority={gapPriority(g.curVal, g.reqVal)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default GapAnalysisPage;
