import React, { useMemo } from "react";
import { ArrowRight, TrendingUp, Award, CheckCircle2, Zap } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card } from "../components/common/Card";
import { SectionHeading } from "../components/common/SectionHeading";
import { LevelBadge } from "../components/common/Badges";
import {
  calculateReadinessScore,
  calculateReadinessTrajectory,
} from "../utils/readinessCalculator";

export function ProgressPage({ skills = [], projects = [], certificates = [], profile = {} }) {
  const readiness = useMemo(
    () => calculateReadinessScore(skills, projects, certificates, profile),
    [skills, projects, certificates, profile]
  );
  const readinessScore = readiness.score;

  const progressData = useMemo(
    () => calculateReadinessTrajectory(skills, projects, certificates, profile),
    [skills, projects, certificates, profile]
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <SectionHeading title="Career Readiness & Growth Trajectory" />
            <p className="text-xs text-[#94A3B8] -mt-2">
              Monthly skill and credential accumulation tracked in real-time.
            </p>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-[#00C0F3]/10 border border-[#00C0F3]/30 text-[#00C0F3] font-bold text-sm">
            Current Score: {readinessScore}%
          </div>
        </div>

        <div className="h-64" role="img" aria-label="Line chart showing career readiness score rising">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={progressData} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="#1F293D" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={{ stroke: "#1F293D" }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  borderRadius: 16,
                  backgroundColor: "#131824",
                  borderColor: "#1F293D",
                  color: "#F1F5F9",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                }}
                itemStyle={{ color: "#00C0F3", fontWeight: 700 }}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#00C0F3"
                strokeWidth={3}
                dot={{ fill: "#00C0F3", r: 5, stroke: "#131824", strokeWidth: 2 }}
                activeDot={{ r: 7, fill: "#A3E635", stroke: "#131824", strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 p-4 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[#10B981] shrink-0" />
            <p className="text-xs text-[#10B981] font-bold">
              Benchmark Rating: {readiness.rating} ({readinessScore}%)
            </p>
          </div>
          <span className="text-[11px] text-[#94A3B8]">
            {skills.length} Skills · {projects.length} Projects · {certificates.length} Certs
          </span>
        </div>
      </Card>

      <Card className="p-6 sm:p-8">
        <SectionHeading title="Verified Skill Levels & Progression" />
        {skills.length > 0 ? (
          <div className="space-y-3">
            {skills.map((s) => (
              <div
                key={s.id || s.name}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#182030] border border-[#1F293D] hover:border-[#2A3754] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-[#F1F5F9] font-display">{s.name}</span>
                  {s.verified && <CheckCircle2 size={13} className="text-[#10B981]" />}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <LevelBadge level={typeof s.level === "number" ? (s.level >= 80 ? "Advanced" : s.level >= 50 ? "Intermediate" : "Beginner") : (s.level || "Intermediate")} />
                  {s.verified && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30">
                      Verified ✓
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center border border-dashed border-[#1F293D] rounded-2xl bg-[#182030]/40">
            <Award size={32} className="mx-auto text-[#00C0F3] mb-2" />
            <p className="text-xs font-bold text-[#F1F5F9]">No skills added yet</p>
            <p className="text-[11px] text-[#94A3B8] mt-1">
              Add your technical skills and verify assessments to populate your verified progression ledger.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

export default ProgressPage;
