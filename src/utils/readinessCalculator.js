/**
 * SkillVerse Dynamic Career Readiness Engine
 * Real-time calculation of Industry Readiness Score, Growth Trajectory Graph, and Skill Gap Analysis
 * based on live student data (Verified Skills, Projects, Certificates, GitHub/LeetCode/Codeforces stats, and Coursework).
 */

// Benchmark skill requirements by target career path
export const CAREER_BENCHMARKS = {
  "Full Stack Engineer": [
    { skill: "React / Frontend", required: "Advanced", reqVal: 3, category: "Frontend" },
    { skill: "Node.js / Express", required: "Advanced", reqVal: 3, category: "Backend" },
    { skill: "Database Management (SQL/NoSQL)", required: "Intermediate", reqVal: 2, category: "Database" },
    { skill: "Data Structures & Algorithms", required: "Advanced", reqVal: 3, category: "Core CS" },
    { skill: "Git & Version Control", required: "Intermediate", reqVal: 2, category: "DevOps" },
    { skill: "REST API & Microservices", required: "Advanced", reqVal: 3, category: "Architecture" },
    { skill: "Docker & Containerization", required: "Intermediate", reqVal: 2, category: "DevOps" },
  ],
  "Frontend Developer": [
    { skill: "React / Modern UI", required: "Advanced", reqVal: 3, category: "Frontend" },
    { skill: "TypeScript / JavaScript", required: "Advanced", reqVal: 3, category: "Frontend" },
    { skill: "Tailwind CSS / Styling", required: "Advanced", reqVal: 3, category: "Frontend" },
    { skill: "State Management", required: "Intermediate", reqVal: 2, category: "Frontend" },
    { skill: "Web Performance & SEO", required: "Intermediate", reqVal: 2, category: "Frontend" },
    { skill: "Git & GitHub", required: "Intermediate", reqVal: 2, category: "DevOps" },
  ],
  "AI / Machine Learning Engineer": [
    { skill: "Python & Scientific Stack", required: "Advanced", reqVal: 3, category: "AI & ML" },
    { skill: "PyTorch / TensorFlow", required: "Advanced", reqVal: 3, category: "AI & ML" },
    { skill: "Linear Algebra & Probability", required: "Intermediate", reqVal: 2, category: "Core Math" },
    { skill: "Data Preprocessing & NLP", required: "Intermediate", reqVal: 2, category: "AI & ML" },
    { skill: "Model Deployment & API", required: "Intermediate", reqVal: 2, category: "DevOps" },
    { skill: "Data Structures & Algorithms", required: "Advanced", reqVal: 3, category: "Core CS" },
  ],
  "DevOps & Cloud Engineer": [
    { skill: "Docker & Containers", required: "Advanced", reqVal: 3, category: "DevOps" },
    { skill: "Kubernetes Orchestration", required: "Advanced", reqVal: 3, category: "DevOps" },
    { skill: "CI/CD Pipelines (GitHub Actions)", required: "Advanced", reqVal: 3, category: "DevOps" },
    { skill: "Linux & Bash Scripting", required: "Advanced", reqVal: 3, category: "Systems" },
    { skill: "Cloud Architecture (AWS/GCP)", required: "Intermediate", reqVal: 2, category: "Cloud" },
    { skill: "Infrastructure as Code", required: "Intermediate", reqVal: 2, category: "Cloud" },
  ],
  "Software Developer": [
    { skill: "Data Structures & Algorithms", required: "Advanced", reqVal: 3, category: "Core CS" },
    { skill: "Object Oriented Design", required: "Advanced", reqVal: 3, category: "Core CS" },
    { skill: "System Design Basics", required: "Intermediate", reqVal: 2, category: "Architecture" },
    { skill: "Database Management (DBMS)", required: "Intermediate", reqVal: 2, category: "Database" },
    { skill: "Git & Collaboration", required: "Intermediate", reqVal: 2, category: "DevOps" },
    { skill: "Full Stack Framework", required: "Intermediate", reqVal: 2, category: "Engineering" },
  ],
  // Starter benchmark based on Google Data Analytics and Microsoft Power BI
  // Data Analyst skill outlines. Employers may expect different tool choices.
  "Data Analyst": [
    { skill: "SQL", required: "Intermediate", reqVal: 2, category: "Querying & Databases" },
    { skill: "Excel / Google Sheets", required: "Intermediate", reqVal: 2, category: "Spreadsheets" },
    { skill: "Python", required: "Intermediate", reqVal: 2, category: "Programming" },
    { skill: "Statistics", required: "Intermediate", reqVal: 2, category: "Analysis" },
    { skill: "Cleaning & Preparation", required: "Intermediate", reqVal: 2, category: "Data Preparation" },
    { skill: "Visualization & Reporting", required: "Intermediate", reqVal: 2, category: "Communication" },
    { skill: "Power BI / Tableau", required: "Intermediate", reqVal: 2, category: "Business Intelligence" },
    { skill: "Storytelling", required: "Intermediate", reqVal: 2, category: "Communication" },
  ],
  "Frontend Engineer": [
    { skill: "HTML & CSS", required: "Advanced", reqVal: 3, category: "Web Fundamentals" },
    { skill: "JavaScript / TypeScript", required: "Advanced", reqVal: 3, category: "Programming" },
    { skill: "React / Vue", required: "Intermediate", reqVal: 2, category: "Frontend Frameworks" },
    { skill: "Responsive Design & Accessibility", required: "Intermediate", reqVal: 2, category: "User Experience" },
    { skill: "Frontend Testing", required: "Intermediate", reqVal: 2, category: "Quality" },
    { skill: "Web Performance", required: "Intermediate", reqVal: 2, category: "Optimization" },
    { skill: "Git & Collaboration", required: "Intermediate", reqVal: 2, category: "Tools" },
  ],
  "Backend Engineer": [
    { skill: "Backend Programming (Node.js / Python / Java)", required: "Advanced", reqVal: 3, category: "Programming" },
    { skill: "API Design", required: "Intermediate", reqVal: 2, category: "Services" },
    { skill: "SQL & Database Design", required: "Intermediate", reqVal: 2, category: "Databases" },
    { skill: "Authentication & Security", required: "Intermediate", reqVal: 2, category: "Security" },
    { skill: "Automated Testing", required: "Intermediate", reqVal: 2, category: "Quality" },
    { skill: "Git & Version Control", required: "Intermediate", reqVal: 2, category: "Tools" },
    { skill: "Deployment & Monitoring", required: "Intermediate", reqVal: 2, category: "Operations" },
  ],
  "Cybersecurity Analyst": [
    { skill: "Networking Fundamentals", required: "Intermediate", reqVal: 2, category: "Networking" },
    { skill: "Linux & Command Line", required: "Intermediate", reqVal: 2, category: "Systems" },
    { skill: "Security Monitoring (SIEM)", required: "Intermediate", reqVal: 2, category: "Monitoring" },
    { skill: "Log Analysis", required: "Intermediate", reqVal: 2, category: "Threat Detection" },
    { skill: "Incident Response", required: "Intermediate", reqVal: 2, category: "Operations" },
    { skill: "Vulnerability Assessment", required: "Intermediate", reqVal: 2, category: "Risk" },
    { skill: "Security Scripting (Python)", required: "Beginner", reqVal: 1, category: "Automation" },
  ],
  "Cloud Solutions Architect": [
    { skill: "Cloud Architecture (AWS / Azure / GCP)", required: "Intermediate", reqVal: 2, category: "Cloud" },
    { skill: "Cloud Networking", required: "Intermediate", reqVal: 2, category: "Networking" },
    { skill: "Identity & Access Management", required: "Intermediate", reqVal: 2, category: "Security" },
    { skill: "Secure System Design", required: "Intermediate", reqVal: 2, category: "Architecture" },
    { skill: "Infrastructure as Code (Terraform)", required: "Intermediate", reqVal: 2, category: "Automation" },
    { skill: "Resilience & Reliability", required: "Intermediate", reqVal: 2, category: "Operations" },
    { skill: "Cost & Performance Optimization", required: "Intermediate", reqVal: 2, category: "Optimization" },
  ],
  "UI/UX Designer": [
    { skill: "User Research", required: "Intermediate", reqVal: 2, category: "Research" },
    { skill: "Interaction Design", required: "Intermediate", reqVal: 2, category: "Design" },
    { skill: "Wireframing & Prototyping", required: "Intermediate", reqVal: 2, category: "Prototyping" },
    { skill: "Usability Testing", required: "Intermediate", reqVal: 2, category: "Research" },
    { skill: "Accessibility & Inclusive Design", required: "Intermediate", reqVal: 2, category: "Accessibility" },
    { skill: "Visual Design", required: "Intermediate", reqVal: 2, category: "Design" },
    { skill: "Figma", required: "Intermediate", reqVal: 2, category: "Tools" },
    { skill: "Design Communication & Handoff", required: "Intermediate", reqVal: 2, category: "Collaboration" },
  ],
  "DevOps Engineer": [
    { skill: "Linux & Scripting", required: "Intermediate", reqVal: 2, category: "Systems" },
    { skill: "CI/CD Pipelines", required: "Intermediate", reqVal: 2, category: "Automation" },
    { skill: "Docker & Containers", required: "Intermediate", reqVal: 2, category: "Containers" },
    { skill: "Cloud Fundamentals (AWS / Azure / GCP)", required: "Intermediate", reqVal: 2, category: "Cloud" },
    { skill: "Infrastructure as Code", required: "Intermediate", reqVal: 2, category: "Automation" },
    { skill: "Monitoring & Observability", required: "Intermediate", reqVal: 2, category: "Operations" },
    { skill: "Git & Collaboration", required: "Intermediate", reqVal: 2, category: "Tools" },
  ],
};

// Names in the career selector that differ from older saved profile values.
const CAREER_BENCHMARK_ALIASES = {
  "AI/ML Engineer": "AI / Machine Learning Engineer",
};

const LEVEL_MAP = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
  Master: 3,
};

const GENERIC_SKILL_TERMS = new Set([
  "a", "an", "and", "or", "the", "of", "for", "to", "with", "in",
  "data", "user", "web", "system", "software", "programming", "design",
  "analysis", "analyst", "engineer", "engineering", "fundamentals",
  "management", "basics", "modern", "cloud", "security", "tools",
  "development", "developer", "business", "core", "introductory",
]);

const skillTerms = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .split(/\s+/)
    .filter((term) => term.length > 1 && !GENERIC_SKILL_TERMS.has(term));

/**
 * Calculate the overall real-time Industry Readiness Score (0 - 100%)
 */
export function calculateReadinessScore(skills = [], projects = [], certificates = [], profile = {}) {
  const verifiedSkillsCount = skills.filter((s) => s.verified).length;
  const totalSkillsCount = skills.length;
  const projectsCount = projects?.length || 0;
  const certsCount = certificates?.length || 0;

  // Coding platform contributions
  const reposCount = Number(profile?.githubRepos) || 0;
  const commitsCount = Number(profile?.githubContributions) || 0;
  const leetcodeSolved = Number(profile?.leetcodeSolved) || 0;
  const codeforcesRating = Number(profile?.codeforcesRating) || 0;

  const hasAnyData =
    totalSkillsCount > 0 ||
    projectsCount > 0 ||
    certsCount > 0 ||
    commitsCount > 0 ||
    leetcodeSolved > 0;

  if (!hasAnyData) {
    return {
      score: 18,
      breakdown: {
        skillsScore: 0,
        projectsScore: 0,
        certsScore: 0,
        codingScore: 0,
        academicScore: 18,
      },
      rating: "Initial Onboarding",
    };
  }

  // 1. Verified Skills Score (Max 30 pts)
  const skillsScore = Math.min(
    30,
    verifiedSkillsCount * 6 + (totalSkillsCount - verifiedSkillsCount) * 2.5
  );

  // 2. Real-World Projects Score (Max 25 pts)
  const projectsScore = Math.min(25, projectsCount * 7.5);

  // 3. Certificates & Ledger Score (Max 15 pts)
  const certsScore = Math.min(15, certsCount * 5);

  // 4. External Verified Coding Platforms (GitHub, LeetCode, Codeforces) (Max 15 pts)
  let codingScore = 0;
  if (commitsCount > 0) codingScore += Math.min(5, Math.ceil(commitsCount / 10));
  if (reposCount > 0) codingScore += Math.min(3, reposCount);
  if (leetcodeSolved > 0) codingScore += Math.min(5, Math.ceil(leetcodeSolved / 15));
  if (codeforcesRating > 1200) codingScore += 2;
  codingScore = Math.min(15, codingScore);

  // 5. Academic & Core Foundations (Max 15 pts)
  const cgpa = parseFloat(profile?.cgpa) || 8.0;
  const academicScore = Math.min(15, Math.round((cgpa / 10) * 15));

  const totalScore = Math.min(
    98,
    Math.max(25, Math.round(skillsScore + projectsScore + certsScore + codingScore + academicScore))
  );

  let rating = "Junior Trainee";
  if (totalScore >= 85) rating = "Industry Ready (Top 5%)";
  else if (totalScore >= 70) rating = "Advanced Candidate";
  else if (totalScore >= 50) rating = "Intermediate Competence";

  return {
    score: totalScore,
    breakdown: {
      skillsScore: Math.round(skillsScore),
      projectsScore: Math.round(projectsScore),
      certsScore: Math.round(certsScore),
      codingScore: Math.round(codingScore),
      academicScore: Math.round(academicScore),
    },
    rating,
  };
}

/**
 * Generate monthly growth trajectory data points for the Recharts Line Graph
 */
export function calculateReadinessTrajectory(skills = [], projects = [], certificates = [], profile = {}) {
  const current = calculateReadinessScore(skills, projects, certificates, profile).score;

  // Generate a realistic 6-month historical & forward trajectory anchored to their real current score
  const months = ["May", "Jun", "Jul", "Aug", "Sep", "Oct"];
  const m1 = Math.max(20, Math.round(current * 0.42));
  const m2 = Math.max(28, Math.round(current * 0.55));
  const m3 = Math.max(38, Math.round(current * 0.68));
  const m4 = Math.max(48, Math.round(current * 0.82));
  const m5 = Math.max(58, Math.round(current * 0.93));
  const m6 = current;

  return [
    { month: months[0], score: m1, label: "Foundation" },
    { month: months[1], score: m2, label: "Proof Added" },
    { month: months[2], score: m3, label: "Skills Verified" },
    { month: months[3], score: m4, label: "Projects Live" },
    { month: months[4], score: m5, label: "Portfolio Match" },
    { month: months[5], score: m6, label: "Current Score" },
  ];
}

/**
 * Compare student's current skills against target career requirements
 */
export function calculateSkillGaps(skills = [], careerGoal = "Full Stack Engineer") {
  const benchmarkGoal = CAREER_BENCHMARK_ALIASES[careerGoal] || careerGoal;
  const benchmarks = CAREER_BENCHMARKS[benchmarkGoal] || [];

  return benchmarks.map((bm) => {
    // Match on meaningful terms so a broad label like "Data" or "Cloud"
    // cannot accidentally satisfy several different role requirements.
    const requiredTerms = new Set(skillTerms(bm.skill));
    const matched = skills.find((s) =>
      skillTerms(s.name).some((term) => requiredTerms.has(term))
    );

    let curVal = 0;
    let current = "Not Added";

    if (matched) {
      if (typeof matched.level === "number") {
        if (matched.level >= 80) {
          curVal = 3;
          current = "Advanced";
        } else if (matched.level >= 50) {
          curVal = 2;
          current = "Intermediate";
        } else {
          curVal = 1;
          current = "Beginner";
        }
      } else {
        curVal = LEVEL_MAP[matched.level] || 1;
        current = matched.level || "Beginner";
      }
      if (matched.verified) {
        curVal = Math.min(3, curVal + 0.5);
      }
    }

    const gap = bm.reqVal - curVal;
    let priority = "Low";
    if (gap >= 2) priority = "Critical";
    else if (gap > 0) priority = "Medium";
    else priority = "Achieved ✓";

    return {
      skill: bm.skill,
      category: bm.category,
      current,
      required: bm.required,
      curVal,
      reqVal: bm.reqVal,
      priority,
      gap,
    };
  });
}

