/* ==========================================
   Aegis Gifted Tracker - Ariel's Insights & Reports
   ========================================== */

import { useMemo, useState } from "react";
import {
  TrendingUp,
  CheckCircle2,
  Clock,
  Sparkles,
  FileSignature,
  ClipboardCheck,
  Users,
  FileText,
  Cloud,
  ArrowUpRight,
  Award,
  CalendarCheck
} from "lucide-react";
import { calculateTimelines } from "../utils/studentStore";

const FILTER_TABS = [
  { id: "all", label: "All Insights" },
  { id: "timeliness", label: "Timeliness" },
  { id: "iep", label: "IEP & Re-evals" },
  { id: "screening", label: "Screenings" },
  { id: "habits", label: "App Habits" }
];

const IEP_MILESTONE_FIELDS = [
  "iepInvitationSentDate",
  "iepPreVocDispatched",
  "iepTeacherChecklistSent",
  "iepDataMiningCompleted",
  "iepTransitionSurveyCompleted",
  "iepDraftWrittenDate",
  "iepDraftSentDate",
  "iepFinalizedDate",
  "iepAtAGlancePrinted",
  "iepAtAGlanceSignaturesCompleted",
  "iepPulseUploadCompleted",
  "iepPwnWritten",
  "iepFinalCopySentParent",
  "iepPhysicalFileCompleted"
];

export default function ReportsInsights({
  students = [],
  screenings = [],
  lastSyncedAt = null,
  interactiveChecklistMode = false,
  onNavigate
}) {
  const [filter, setFilter] = useState("all");
  const [nowMs] = useState(() => Date.now());

  const stats = useMemo(() => {
    const activeStudents = students.filter(s => !s.deleted && s.status === "Active");
    const activeScreenings = screenings.filter(s => !s.deleted && s.status !== "Archived" && s.status !== "Placed");
    const placedScreenings = screenings.filter(s => !s.deleted && s.status === "Placed");

    const studentTimelines = activeStudents.flatMap(s => calculateTimelines(s, false));
    const screeningTimelines = activeScreenings.flatMap(sc => calculateTimelines(sc, true));
    const allPendingTimelines = [...studentTimelines, ...screeningTimelines];

    const overdueCount = allPendingTimelines.filter(t => t.status === "overdue").length;
    const warningCount = allPendingTimelines.filter(t => t.status === "warning").length;
    const onTrackPendingCount = allPendingTimelines.filter(t => t.status === "on-track").length;

    // Count completed IEP milestones across active students
    let completedMilestones = 0;
    let totalMilestones = activeStudents.length * IEP_MILESTONE_FIELDS.length;
    let teacherChecksFullyDone = 0;
    let totalProgressReports = 0;

    activeStudents.forEach(s => {
      IEP_MILESTONE_FIELDS.forEach(field => {
        if (s[field]) completedMilestones += 1;
      });
      const isTeacherCheckDone = s.isReeval
        ? (s.iepPreVocDispatched && s.iepTeacherChecklistSent && s.reevalTeacherSurveyReturned)
        : (s.iepPreVocDispatched && s.iepTeacherChecklistSent);
      if (isTeacherCheckDone) teacherChecksFullyDone += 1;
      if (Array.isArray(s.progressReports)) {
        totalProgressReports += s.progressReports.length;
      }
    });

    // Timeliness rate compares completed + on-track/warning items against total active workload
    const positiveUnits = completedMilestones + onTrackPendingCount + warningCount;
    const totalWorkloadUnits = positiveUnits + overdueCount;
    const timelinessRate = totalWorkloadUnits > 0
      ? Math.round((positiveUnits / totalWorkloadUnits) * 100)
      : 100;

    // Screening pipeline stats
    const teacherSignedScreenings = activeScreenings.filter(sc => sc.teacherChecklistSigned).length;
    const consentsReceived = activeScreenings.filter(sc => sc.informedConsentCompleted).length;

    // Recent 7-day interactions based on updatedAt timestamps
    const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    const recentStudentTouches = students.filter(
      s => !s.deleted && s.updatedAt && new Date(s.updatedAt).getTime() >= sevenDaysAgo
    ).length;
    const recentScreeningTouches = screenings.filter(
      sc => !sc.deleted && sc.updatedAt && new Date(sc.updatedAt).getTime() >= sevenDaysAgo
    ).length;
    const totalRecentTouches = recentStudentTouches + recentScreeningTouches;

    const iepCompletionPct = totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0;

    let heroHeadline;
    let heroEncouragement;
    if (allPendingTimelines.length === 0) {
      heroHeadline = "All caught up and crystal clear!";
      heroEncouragement = "Zero pending deadlines right now. Take a breath and enjoy the smooth sailing.";
    } else if (timelinessRate >= 90) {
      heroHeadline = "You're right on rhythm, Ariel!";
      heroEncouragement = `${timelinessRate}% of your caseload milestones and active timelines are on track or completed. Keep that effortless momentum going!`;
    } else if (timelinessRate >= 75) {
      heroHeadline = "Steady momentum across your caseload!";
      heroEncouragement = `You're at ${timelinessRate}% timeliness. Knocking out just ${Math.min(overdueCount, 2)} quick overdue item${overdueCount === 1 ? "" : "s"} will make your week feel even lighter.`;
    } else {
      heroHeadline = "Every check-in builds momentum!";
      heroEncouragement = `You already have ${completedMilestones} milestones checked off. Pick one overdue card from the Dashboard today and watch that score climb.`;
    }

    return {
      activeStudentCount: activeStudents.length,
      activeScreeningCount: activeScreenings.length,
      placedScreeningCount: placedScreenings.length,
      overdueCount,
      warningCount,
      onTrackPendingCount,
      totalPendingCount: allPendingTimelines.length,
      completedMilestones,
      totalMilestones,
      iepCompletionPct,
      teacherChecksFullyDone,
      totalProgressReports,
      teacherSignedScreenings,
      consentsReceived,
      recentStudentTouches,
      recentScreeningTouches,
      totalRecentTouches,
      timelinessRate,
      heroHeadline,
      heroEncouragement
    };
  }, [students, screenings, nowMs]);

  const syncLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
    : "Not synced yet";

  const showCategory = (category) => filter === "all" || filter === category;

  return (
    <div className="insights-page">
      {/* Hero Banner with Big Title & Encouraging Message */}
      <section className="glass-panel insights-hero">
        <div className="insights-hero-copy">
          <span className="insights-kicker">
            <Sparkles size={14} /> Ariel&apos;s Weekly Snapshot
          </span>
          <h2 className="insights-hero-title">{stats.heroHeadline}</h2>
          <p className="insights-hero-subtitle">{stats.heroEncouragement}</p>
        </div>

        <div className="insights-hero-score">
          <div className="insights-score-ring">
            <span className="insights-score-number">{stats.timelinessRate}%</span>
            <span className="insights-score-label">On-Track</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ fontSize: "12px", padding: "8px 14px" }}
            onClick={() => onNavigate?.("dashboard")}
          >
            Jump to Dashboard <ArrowUpRight size={14} />
          </button>
        </div>
      </section>

      {/* Interactive Category Filter Pills */}
      <div className="insights-filter-bar" role="tablist" aria-label="Filter insight categories">
        {FILTER_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className={`btn ${filter === tab.id ? "btn-primary" : "btn-secondary"}`}
            style={{ fontSize: "12px", padding: "6px 14px" }}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Interactive Insight Cards Grid */}
      <div className="insights-grid">
        {showCategory("timeliness") && (
          <article className="glass-panel insight-card">
            <header className="insight-card-header">
              <div className="insight-icon-badge emerald">
                <Clock size={20} />
              </div>
              <span className="insight-tag">Timeliness</span>
            </header>
            <h3 className="insight-big-title">
              {stats.onTrackPendingCount + stats.warningCount} Active Items Ahead of Deadline
            </h3>
            <p className="insight-encouragement">
              {stats.overdueCount === 0
                ? "Zero overdue tasks—your planning is keeping every student right on schedule!"
                : `Only ${stats.overdueCount} overdue item${stats.overdueCount === 1 ? "" : "s"} left to clear. You've got this!`}
            </p>
            <div className="insight-progress-wrap">
              <div className="insight-progress-meta">
                <span>Caseload Timeliness</span>
                <strong>{stats.timelinessRate}%</strong>
              </div>
              <progress
                className="insight-progress"
                value={stats.timelinessRate}
                max={100}
                aria-label="Caseload Timeliness percentage"
              />
            </div>
            <footer className="insight-card-footer">
              <button
                type="button"
                className="insight-card-link"
                onClick={() => onNavigate?.("dashboard")}
              >
                Review Timeline Cards <ArrowUpRight size={14} />
              </button>
            </footer>
          </article>
        )}

        {showCategory("iep") && (
          <article className="glass-panel insight-card">
            <header className="insight-card-header">
              <div className="insight-icon-badge purple">
                <FileSignature size={20} />
              </div>
              <span className="insight-tag">IEP &amp; Re-evals</span>
            </header>
            <h3 className="insight-big-title">
              {stats.completedMilestones} IEP Milestones Checked Off
            </h3>
            <p className="insight-encouragement">
              {stats.teacherChecksFullyDone > 0
                ? `${stats.teacherChecksFullyDone} of ${stats.activeStudentCount} active students already have their Teacher Check & Pre-Voc completely wrapped up!`
                : `Across ${stats.activeStudentCount} active gifted students, every small check keeps annual reviews stress-free.`}
            </p>
            <div className="insight-progress-wrap">
              <div className="insight-progress-meta">
                <span>Annual Checklist Progress</span>
                <strong>{stats.completedMilestones} / {stats.totalMilestones || 1}</strong>
              </div>
              <progress
                className="insight-progress"
                value={stats.completedMilestones}
                max={stats.totalMilestones || 1}
                aria-label="Annual IEP Checklist Progress"
              />
            </div>
            <footer className="insight-card-footer">
              <button
                type="button"
                className="insight-card-link"
                onClick={() => onNavigate?.("iep")}
              >
                Open IEP Caseload Timeline <ArrowUpRight size={14} />
              </button>
            </footer>
          </article>
        )}

        {showCategory("screening") && (
          <article className="glass-panel insight-card">
            <header className="insight-card-header">
              <div className="insight-icon-badge amber">
                <ClipboardCheck size={20} />
              </div>
              <span className="insight-tag">Screenings</span>
            </header>
            <h3 className="insight-big-title">
              {stats.placedScreeningCount} Placed &bull; {stats.activeScreeningCount} In Pipeline
            </h3>
            <p className="insight-encouragement">
              {stats.teacherSignedScreenings > 0
                ? `${stats.teacherSignedScreenings} active screening${stats.teacherSignedScreenings === 1 ? " has" : "s have"} teacher input signed and ${stats.consentsReceived} ha${stats.consentsReceived === 1 ? "s" : "ve"} informed consent ready.`
                : "Your screening pipeline is organized and ready whenever new teacher referrals arrive."}
            </p>
            <div className="insight-mini-stats">
              <div className="insight-mini-pill">
                <CheckCircle2 size={14} />
                <span>{stats.teacherSignedScreenings} Teacher Checklists</span>
              </div>
              <div className="insight-mini-pill">
                <Award size={14} />
                <span>{stats.consentsReceived} Consents Logged</span>
              </div>
            </div>
            <footer className="insight-card-footer">
              <button
                type="button"
                className="insight-card-link"
                onClick={() => onNavigate?.("screening")}
              >
                Open Screening Center <ArrowUpRight size={14} />
              </button>
            </footer>
          </article>
        )}

        {showCategory("habits") && (
          <article className="glass-panel insight-card">
            <header className="insight-card-header">
              <div className="insight-icon-badge rose">
                <TrendingUp size={20} />
              </div>
              <span className="insight-tag">App Habits</span>
            </header>
            <h3 className="insight-big-title">
              {stats.totalRecentTouches} Profiles Updated This Week
            </h3>
            <p className="insight-encouragement">
              {stats.totalRecentTouches > 0
                ? `You've touched ${stats.recentStudentTouches} student profile${stats.recentStudentTouches === 1 ? "" : "s"} and ${stats.recentScreeningTouches} screening${stats.recentScreeningTouches === 1 ? "" : "s"} in the last 7 days—awesome consistency!`
                : "Ready for a fresh week! Any update you make on the Dashboard or IEP Timeline will show up here."}
            </p>
            <div className="insight-mini-stats">
              <div className="insight-mini-pill">
                <CalendarCheck size={14} />
                <span>Checklist Mode: {interactiveChecklistMode ? "ON" : "OFF"}</span>
              </div>
              <div className="insight-mini-pill">
                <FileText size={14} />
                <span>{stats.totalProgressReports} Progress Reports</span>
              </div>
              <div className="insight-mini-pill">
                <Cloud size={14} />
                <span>Synced: {syncLabel}</span>
              </div>
            </div>
            <footer className="insight-card-footer">
              <button
                type="button"
                className="insight-card-link"
                onClick={() => onNavigate?.("students")}
              >
                View Student Directory <ArrowUpRight size={14} />
              </button>
            </footer>
          </article>
        )}
      </div>

      {/* Quick Action Strip */}
      <section className="glass-panel insights-bottom-strip">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div className="insight-icon-badge emerald">
            <Users size={18} />
          </div>
          <div>
            <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-heading)", marginBottom: "2px" }}>
              Serving {stats.activeStudentCount} Active Gifted Students &amp; {stats.activeScreeningCount} Screenings
            </h4>
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              Every checklist you mark, draft you send, and note you log helps your students thrive.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate?.("progress")}>
            Progress Reports
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate?.("dashboard")}>
            Back to Dashboard
          </button>
        </div>
      </section>
    </div>
  );
}
