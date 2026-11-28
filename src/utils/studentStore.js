/* ==========================================
   Aegis Gifted Tracker - studentStore State Management
   ========================================== */

import { INITIAL_STUDENTS, INITIAL_SCREENINGS } from "./mockData.js";
import { driveService } from "./driveService.js";

// Default Google OAuth Client ID for project 382674408500
export const DEFAULT_CLIENT_ID = "382674408500-il976m1gmjnpafrd7ilqnhtln0copmnp.apps.googleusercontent.com";

// Rutherford County Schools (RCS) 2026-2027 breaks & holidays (students not in session)
export const DEFAULT_HOLIDAYS = [
  // Single days
  { date: "2026-09-07", description: "Labor Day" },
  { date: "2026-09-18", description: "Teacher Admin Day" },
  { date: "2026-11-03", description: "Election Day / Admin" },
  { date: "2027-01-04", description: "In-service / Safety Day" },
  { date: "2027-01-18", description: "MLK Holiday" },
  { date: "2027-02-15", description: "Presidents Day" },
  { date: "2027-03-11", description: "Teacher Admin Day" },
  { date: "2027-03-26", description: "Good Friday" },
  { date: "2027-05-07", description: "Teacher Admin Day" },
  { date: "2027-05-27", description: "Teacher Workday" },
  
  // Summer transition / August in-service days (Aug 3 to Aug 6, 2026)
  { date: "2026-08-03", description: "Summer Transition / Aug In-service" },
  { date: "2026-08-04", description: "Summer Transition / Aug In-service" },
  { date: "2026-08-05", description: "Summer Transition / Aug In-service" },
  { date: "2026-08-06", description: "Summer Transition / Aug In-service" },
  
  // Fall Break: Oct 5 - Oct 9, 2026
  { date: "2026-10-05", description: "Fall Break" },
  { date: "2026-10-06", description: "Fall Break" },
  { date: "2026-10-07", description: "Fall Break" },
  { date: "2026-10-08", description: "Fall Break" },
  { date: "2026-10-09", description: "Fall Break" },
  
  // Thanksgiving Break: Nov 23 - Nov 27, 2026
  { date: "2026-11-23", description: "Thanksgiving Break" },
  { date: "2026-11-24", description: "Thanksgiving Break" },
  { date: "2026-11-25", description: "Thanksgiving Break" },
  { date: "2026-11-26", description: "Thanksgiving Break" },
  { date: "2026-11-27", description: "Thanksgiving Break" },
  
  // Winter Break: Dec 21, 2026 - Jan 1, 2027
  { date: "2026-12-21", description: "Winter Break" },
  { date: "2026-12-22", description: "Winter Break" },
  { date: "2026-12-23", description: "Winter Break" },
  { date: "2026-12-24", description: "Winter Break" },
  { date: "2026-12-25", description: "Winter Break" },
  { date: "2026-12-28", description: "Winter Break" },
  { date: "2026-12-29", description: "Winter Break" },
  { date: "2026-12-30", description: "Winter Break" },
  { date: "2026-12-31", description: "Winter Break" },
  { date: "2027-01-01", description: "Winter Break" },
  
  // Spring Break: Mar 29 - Apr 2, 2027
  { date: "2027-03-29", description: "Spring Break" },
  { date: "2027-03-30", description: "Spring Break" },
  { date: "2027-03-31", description: "Spring Break" },
  { date: "2027-04-01", description: "Spring Break" },
  { date: "2027-04-02", description: "Spring Break" }
];

// Rutherford County Schools (RCS) default report card dates (end of quarters)
export const DEFAULT_REPORT_CARD_DATES = [
  { quarter: "Q1", date: "2026-10-16" },
  { quarter: "Q2", date: "2027-01-08" },
  { quarter: "Q3", date: "2027-03-12" },
  { quarter: "Q4", date: "2027-05-28" }
];

// Default day buffer configuration for all Aegis timeline calculations
export const DEFAULT_DEADLINES = {
  // Screening Timeline Deadlines (Days)
  screeningQuickSurvey: 5,       // School Days
  screeningConsentPending: 10,   // Calendar Days
  screeningEvaluation: 60,       // Calendar Days
  screeningTeacherChecklist: 10,  // School Days
  screeningAcademicCheckin: 15,  // Calendar Days
  screeningCreativityCheckin: 20, // Calendar Days
  screeningInformedConsent: 5,   // Calendar Days
  screeningPermissionToTest: 10, // Calendar Days
  screeningPsychEvaluation: 60,  // Calendar Days
  screeningPsychCheckin: 20,     // Calendar Days
  screeningMeetingNotice: 10,     // Calendar Days notice
  screeningArielMeetingNotice: 20, // Calendar Days notice

  // Re-evaluation Timeline Deadlines (Days)
  reevalInvitation: 20,          // Calendar Days
  reevalObservation: 13,         // Calendar Days
  reevalPsychHandoff: 10,        // Calendar Days

  // IEP Timeline Deadlines (Days)
  iepParentProposal: 25,         // Calendar Days
  iepFormalInvitation: 20,       // Calendar Days
  iepTeacherChecklist: 15,       // Calendar Days
  iepDataGathering: 7,           // School Days
  iepTransitionSurvey: 6,        // School Days
  iepDraftWritten: 4,            // School Days
  iepDraftSent: 2,               // School Days
  iepAtAGlanceSignatures: 1,     // Calendar Days after Finalize
  iepPulseAndPwn: 2,             // Calendar Days after Finalize
  iepPhysicalSpedFile: 4         // Calendar Days after Finalize
};

// Helper to format Date object into YYYY-MM-DD in local time
export const formatDateToISO = (date) => {
  if (!date || isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Helper to get today's date string (YYYY-MM-DD) in local time
export const getTodayISO = () => {
  return formatDateToISO(new Date());
};

// Checks if a date is a valid school day (no weekends, no holidays, no designated breaks)
export const isSchoolDay = (dateStr) => {
  if (!dateStr) return false;
  const date = new Date(dateStr + "T12:00:00");
  const day = date.getDay();
  if (day === 0 || day === 6) return false; // Weekend
  
  const yyyymmdd = formatDateToISO(date);
  
  // Dynamic holiday check
  let holidays = DEFAULT_HOLIDAYS;
  if (typeof store !== 'undefined' && store && store.state && store.state.holidays) {
    holidays = store.state.holidays;
  }
  
  return !holidays.some(h => h.date === yyyymmdd);
};

// Add school days skipping weekends and RCS holidays (supports negative numbers)
export const addSchoolDays = (dateStr, days) => {
  if (!dateStr) return "";
  let date = new Date(dateStr + "T12:00:00");
  let daysCount = 0;
  const absDays = Math.abs(days);
  const step = days >= 0 ? 1 : -1;
  while (daysCount < absDays) {
    date.setDate(date.getDate() + step);
    const yyyymmdd = formatDateToISO(date);
    if (isSchoolDay(yyyymmdd)) {
      daysCount++;
    }
  }
  return formatDateToISO(date);
};

// Helper to calculate date difference in calendar days without UTC offset shifting
export const getDaysRemaining = (targetDateStr) => {
  if (!targetDateStr || targetDateStr === "TBD") return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Parse YYYY-MM-DD in local timezone to avoid UTC midnight drift to previous day
  const parts = targetDateStr.split("-");
  let target;
  if (parts.length === 3) {
    target = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 0, 0, 0, 0);
  } else {
    target = new Date(targetDateStr);
    target.setHours(0, 0, 0, 0);
  }
  
  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Adjust a date to the nearest school day if it falls on a weekend or holiday/break
// direction = -1 to search earlier in time (e.g. for deadlines prior to an event)
// direction = 1 to search later in time (e.g. for deadlines following an event)
export const adjustToSchoolDay = (dateStr, direction = -1) => {
  if (!dateStr || dateStr === "TBD") return dateStr;
  let date = new Date(dateStr + "T12:00:00");
  let count = 0;
  while (!isSchoolDay(formatDateToISO(date)) && count < 30) {
    date.setDate(date.getDate() + direction);
    count++;
  }
  return formatDateToISO(date);
};

// Add days to a date string and return YYYY-MM-DD (adjusted to school days)
export const addDays = (dateStr, days) => {
  if (!dateStr) return "";
  const date = new Date(dateStr + "T12:00:00");
  date.setDate(date.getDate() + days);
  const calculatedDate = formatDateToISO(date);
  const direction = days < 0 ? -1 : 1;
  return adjustToSchoolDay(calculatedDate, direction);
};

// Default email mappings for core BMS teachers
export const DEFAULT_TEACHER_EMAILS = {
  "Ms. Davis": "davis@rcschools.net",
  "Mrs. Harrison": "harrison@rcschools.net",
  "Mr. Thompson": "thompson@rcschools.net",
  "Mr. Adams": "adams@rcschools.net"
};

// Intelligently guess a teacher's email address using Rutherford County Schools conventions
export const guessTeacherEmail = (name) => {
  if (!name) return "";
  if (name.includes("@")) return name.trim().toLowerCase();
  
  const trimmed = name.trim();
  if (DEFAULT_TEACHER_EMAILS[trimmed]) return DEFAULT_TEACHER_EMAILS[trimmed];

  // Strip prefix titles like Mr., Mrs., Ms., Dr., Miss, Coach
  let clean = trimmed.replace(/^(mr|mrs|ms|dr|miss|coach)\.?\s+/i, "").trim();
  const parts = clean.split(/\s+/);
  const lastName = parts[parts.length - 1];
  return lastName ? `${lastName.toLowerCase()}@rcschools.net` : "";
};

/**
 * Calculates Tennessee regulatory and facilitator buffers timelines
 */
export const calculateTimelines = (student, isScreening = false) => {
  if (!student || student.deleted || student.status === "Deleted" || student.status === "Archived" || student.status === "Placed" || (!isScreening && student.status !== "Active")) {
    return [];
  }
  const timelines = [];
  const deadlines = (store && store.state && store.state.deadlines) || DEFAULT_DEADLINES;
  
  if (isScreening) {
    // ------------------------------------------
    // SCREENING CENTER WORKFLOW TIMELINES
    // ------------------------------------------
    
    // Status 1: Quick Survey (Cume File Check)
    if (student.status === "Quick Survey") {
      const dueDate = addSchoolDays(student.referralDate || getTodayISO(), deadlines.screeningQuickSurvey);
      const days = getDaysRemaining(dueDate);
      timelines.push({
        type: "Quick Survey",
        label: "Cume File Quick Survey",
        desc: "Check for prior testing locks, ESL status, DCS issues, and school attendance logs.",
        dueDate,
        daysRemaining: days,
        status: days < 0 ? "overdue" : days <= 2 ? "warning" : "on-track",
        mandatory: false,
        actionNeeded: "Review Cume File"
      });
    }

    // Status 2: Consent Pending
    if (student.status === "Consent Pending") {
      const dueDate = addDays(student.referralDate || getTodayISO(), deadlines.screeningConsentPending);
      const days = getDaysRemaining(dueDate);
      timelines.push({
        type: "Consent Pending",
        label: "Awaiting Parental Consent",
        desc: "Parental permission to screen and initial screening surveys sent home.",
        dueDate,
        daysRemaining: days,
        status: days < 0 ? "overdue" : days <= 2 ? "warning" : "on-track",
        mandatory: false
      });
    }

    // Status 3: Evaluation in Progress
    if (student.status === "Evaluation in Progress" && student.consentReceivedDate) {
      // Ariel's 60-Day Calendar evaluation timeline
      const target60Day = addDays(student.consentReceivedDate, deadlines.screeningEvaluation);
      const daysLeft60 = getDaysRemaining(target60Day);
      timelines.push({
        type: "60-Day Evaluation",
        label: "Initial Evaluation Timeline",
        desc: "Complete all cognitive, performance, and creative testing under TN regulatory calendar.",
        dueDate: target60Day,
        daysRemaining: daysLeft60,
        status: daysLeft60 <= 0 ? "overdue" : daysLeft60 <= 7 ? "warning" : "on-track",
        mandatory: true
      });

      // Teacher behavior checklist due 2 school weeks (10 school days) from consent
      if (!student.teacherChecklistSigned) {
        const teacherDueDate = addSchoolDays(student.consentReceivedDate, deadlines.screeningTeacherChecklist);
        const teacherDaysLeft = getDaysRemaining(teacherDueDate);
        timelines.push({
          type: "Teacher Input Checklist",
          label: "Teacher Signature Needed",
          desc: `SIGS/Renzulli behavior checklist due from ${student.classroomTeacher} (10 school days).`,
          dueDate: teacherDueDate,
          daysRemaining: teacherDaysLeft,
          status: teacherDaysLeft <= 0 ? "overdue" : teacherDaysLeft <= 3 ? "warning" : "on-track",
          mandatory: false,
          actionNeeded: "Nudge Teacher"
        });
      }

      // Academic check-in (T-VAAS or Woodcock-Johnson) due 15 calendar days from consent
      if (!student.matrix?.performance?.score) {
        const academicDueDate = addDays(student.consentReceivedDate, deadlines.screeningAcademicCheckin);
        const academicDays = getDaysRemaining(academicDueDate);
        timelines.push({
          type: "Academic Check-in",
          label: "Academic Testing Due",
          desc: "Complete T-VAAS or Woodcock-Johnson testing. Requires min 10 rubric points to proceed.",
          dueDate: academicDueDate,
          daysRemaining: academicDays,
          status: academicDays <= 0 ? "overdue" : academicDays <= 3 ? "warning" : "on-track",
          mandatory: false
        });
      }

      // Creativity check-in (TOL / TOL Plus / TN Create / Torrance) due 20 calendar days from consent
      if (!student.matrix?.creativity?.score) {
        const creativityDueDate = addDays(student.consentReceivedDate, deadlines.screeningCreativityCheckin);
        const creativityDays = getDaysRemaining(creativityDueDate);
        timelines.push({
          type: "Creativity Check-in",
          label: "Creativity Rating / Test Due",
          desc: "Score checklist hierarchy or administer Torrance Test (factoring 1.5-week county grading lag).",
          dueDate: creativityDueDate,
          daysRemaining: creativityDays,
          status: creativityDays <= 0 ? "overdue" : creativityDays <= 4 ? "warning" : "on-track",
          mandatory: false
        });
      }
    }

    // Status 4: Informed Consent (Phone Call)
    if (student.status === "Informed Consent" && !student.informedConsentCompleted) {
      const dueDate = addDays(getTodayISO(), deadlines.screeningInformedConsent);
      timelines.push({
        type: "Informed Consent",
        label: "Informed Consent Call/Email",
        desc: "Contact parent to explain the 50-point rubric / 123 IQ threshold and schedule psych evaluation.",
        dueDate,
        daysRemaining: getDaysRemaining(dueDate),
        status: "warning",
        mandatory: false
      });
    }

    // Status 5: Permission to Test Pending
    if (student.status === "Permission to Test Pending" && !student.permissionToTestReceivedDate) {
      const dueDate = addDays(getTodayISO(), deadlines.screeningPermissionToTest);
      const days = getDaysRemaining(dueDate);
      timelines.push({
        type: "Permission to Test",
        label: "Awaiting Psychologist Consent",
        desc: "Waiting for signed permission to test and permission to email legal documents to return.",
        dueDate,
        daysRemaining: days,
        status: days < 0 ? "overdue" : days <= 2 ? "warning" : "on-track",
        mandatory: false
      });
    }

    // Status 6: Psych Results Pending (School Psychologist)
    if (student.status === "Psych Results Pending" && student.permissionToTestReceivedDate) {
      const psych60Day = addDays(student.permissionToTestReceivedDate, deadlines.screeningPsychEvaluation);
      const daysLeftPsych = getDaysRemaining(psych60Day);
      timelines.push({
        type: "Psychologist 60-Day Evaluation",
        label: "psychologist Testing Window",
        desc: "School Psychologist's 60-day calendar to administer IQ test and compile psychological results.",
        dueDate: psych60Day,
        daysRemaining: daysLeftPsych,
        status: daysLeftPsych <= 0 ? "overdue" : daysLeftPsych <= 7 ? "warning" : "on-track",
        mandatory: true
      });

      // 20-day check-in reminder
      const checkinDate = addDays(student.permissionToTestReceivedDate, deadlines.screeningPsychCheckin);
      const checkinDays = getDaysRemaining(checkinDate);
      if (checkinDays >= -10 && !student.psychResultsReceived) {
        timelines.push({
          type: "Psychologist Check-in",
          label: "Check-in with School Psychologist",
          desc: "Check if testing is scheduled. Psychologist typically tests within 15-20 days.",
          dueDate: checkinDate,
          daysRemaining: checkinDays,
          status: checkinDays < 0 ? "overdue" : checkinDays <= 3 ? "warning" : "on-track",
          mandatory: false
        });
      }
    }

    // Status 7: Meeting Scheduled
    if (student.status === "Meeting Scheduled" && student.meetingDate) {
      const mDays = getDaysRemaining(student.meetingDate);
      timelines.push({
        type: "Placement Meeting",
        label: "Eligibility / Placement Meeting",
        desc: `Hold eligibility team meeting with parent, principal, psych, and teacher on Mon/Thu.`,
        dueDate: student.meetingDate,
        daysRemaining: mDays,
        status: mDays < 0 ? "overdue" : mDays <= 3 ? "warning" : "on-track",
        mandatory: true
      });

      // Meeting Invitation buffer check
      if (!student.meetingInvitationSentDate) {
        const legalInviteDate = addDays(student.meetingDate, -deadlines.screeningMeetingNotice);
        const arielInviteDate = addDays(student.meetingDate, -deadlines.screeningArielMeetingNotice);
        const legalDays = getDaysRemaining(legalInviteDate);
        
        timelines.push({
          type: "Meeting Invitation",
          label: "Send Meeting Invitation",
          desc: `Send team invitation. Legal: 10 days notice (${legalInviteDate}). Ariel: 20 days notice (${arielInviteDate}).`,
          dueDate: student.meetingNoticeWaived ? "" : legalInviteDate,
          daysRemaining: student.meetingNoticeWaived ? null : legalDays,
          status: student.meetingNoticeWaived ? "completed" : (legalDays <= 0 ? "overdue" : legalDays <= 3 ? "warning" : "on-track"),
          mandatory: !student.meetingNoticeWaived
        });
      }
    }

    // Status 8: Pending Discontinuation
    if (student.status === "Pending Discontinuation") {
      timelines.push({
        type: "Pending Discontinuation",
        label: "Discontinuation Tasks",
        desc: `Complete PWN mailing and physical cume filing to close out caseload file.`,
        dueDate: "",
        daysRemaining: null,
        status: "warning",
        mandatory: false
      });
    }

  } else {
    // ------------------------------------------
    // ACTIVE STUDENT WORKFLOW TIMELINES
    // ------------------------------------------
    
    // Check if the current IEP cycle has already been completed / finalized
    const isIepAlreadyDone = !!student.iepFinalizedDate || !!student.iepCompleted || !!student.iepPhysicalFileCompleted;

    // August Setup Tasks (Show in August or if not complete, only if IEP is not already completed for the year)
    const currentMonth = new Date().getMonth(); // 7 = August
    if (!isIepAlreadyDone && (currentMonth === 7 || !student.augustSetupComplete) && !student.iepMeetingDate) {
      timelines.push({
        type: "August Setup",
        label: "August Proposed Dates Letter",
        desc: "Send letters containing proposed dates, permission to email, and attendee survey.",
        dueDate: "2026-08-15",
        daysRemaining: getDaysRemaining("2026-08-15"),
        status: getDaysRemaining("2026-08-15") <= 0 ? "overdue" : getDaysRemaining("2026-08-15") <= 5 ? "warning" : "on-track",
        mandatory: false
      });
      timelines.push({
        type: "August Calendar",
        label: "August Teacher Invites",
        desc: "Send bulk year-long calendar invites to General Education teachers.",
        dueDate: "2026-08-20",
        daysRemaining: getDaysRemaining("2026-08-20"),
        status: getDaysRemaining("2026-08-20") <= 0 ? "overdue" : getDaysRemaining("2026-08-20") <= 5 ? "warning" : "on-track",
        mandatory: false
      });
    }

    // IEP Due Date (365 days)
    if (student.iepDueDate) {
      let effectiveIepDueDate = student.iepDueDate;

      if (isIepAlreadyDone) {
        const finalizeDate = student.iepFinalizedDate || student.iepMeetingDate || getTodayISO();
        const nextAnnualDueDate = addDays(finalizeDate, 365);
        // If stored iepDueDate was for the completed cycle (already in past or older/equal to finalizeDate)
        if (effectiveIepDueDate <= finalizeDate || getDaysRemaining(effectiveIepDueDate) <= 0) {
          effectiveIepDueDate = nextAnnualDueDate;
        }
      }

      const daysLeft = getDaysRemaining(effectiveIepDueDate);
      timelines.push({
        type: "IEP Due Date",
        label: isIepAlreadyDone ? "Next Annual IEP Review" : "IEP Due Date",
        desc: isIepAlreadyDone
          ? "Next annual update of IEP goals and special education services (completed for this cycle)."
          : "Mandatory annual update of IEP goals, accommodations, and special education services.",
        dueDate: effectiveIepDueDate,
        daysRemaining: daysLeft,
        status: isIepAlreadyDone ? "completed" : (daysLeft <= 0 ? "overdue" : daysLeft <= 7 ? "warning" : "on-track"),
        mandatory: !isIepAlreadyDone,
        isCompleted: isIepAlreadyDone
      });
    }

    // Individual meeting & document workflow milestones (runs for both IEP & Re-eval when a meeting date is scheduled)
    const effectiveMeetingDate = student.isReeval ? (student.reevalMeetingDate || student.iepMeetingDate) : student.iepMeetingDate;
    if (effectiveMeetingDate && !student.iepFinalizedDate && !student.iepCompleted) {
      const mDate = effectiveMeetingDate;

      // 1. Send Invitation (only for regular IEP - re-eval invitation handled below in re-eval section)
      if (!student.isReeval && !student.iepInvitationSentDate) {
        const inviteDue = addDays(mDate, -deadlines.iepFormalInvitation);
        const inviteDays = getDaysRemaining(inviteDue);
        timelines.push({
          type: "IEP Invitation",
          label: "Send IEP Team Invitation",
          desc: "Send formal parent meeting invitation. Legal deadline is 10 days before meeting.",
          dueDate: inviteDue,
          daysRemaining: inviteDays,
          status: inviteDays <= 0 ? "overdue" : inviteDays <= 3 ? "warning" : "on-track",
          mandatory: true
        });
      }

      // IEP Invitation Response Follow-Up Check (sent >= 7 days ago, response not received)
      if (!student.isReeval && student.iepInvitationSentDate && !student.iepInvitationResponseReceived) {
        const sentDate = new Date(student.iepInvitationSentDate + "T12:00:00");
        const today = new Date();
        const diffTime = today.getTime() - sentDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays >= 7) {
          const followUpDueDate = addDays(student.iepInvitationSentDate, 7);
          timelines.push({
            type: "IEP Invitation Follow-Up",
            label: "Follow Up on IEP Invitation",
            desc: `Invitation sent on ${student.iepInvitationSentDate} (${diffDays} days ago). Follow up with parent for response.`,
            dueDate: followUpDueDate,
            daysRemaining: 7 - diffDays,
            status: "overdue",
            mandatory: false,
            actionNeeded: "Follow Up Invite"
          });
        }
      }

      // 1b. Teacher Checklist (15 calendar days before) - applies to both IEP and Re-eval!
      const isTeacherChecklistDone = student.isReeval
        ? (student.iepPreVocDispatched && student.iepTeacherChecklistSent && student.reevalTeacherSurveyReturned)
        : (student.iepPreVocDispatched && student.iepTeacherChecklistSent);
      if (!isTeacherChecklistDone) {
        const teacherCheckDue = addDays(mDate, -(deadlines.iepTeacherChecklist || 15));
        const teacherCheckDays = getDaysRemaining(teacherCheckDue);
        timelines.push({
          type: "IEP Teacher Checklist",
          label: "Teacher Checklist & Pre-Voc",
          desc: student.isReeval
            ? "Dispatch Pre-Voc & general ed teacher feedback checklists and collect Teacher Re-eval Survey (15 days prior)."
            : "Dispatch Pre-Voc and general education teacher feedback checklists (15 days prior).",
          dueDate: teacherCheckDue,
          daysRemaining: teacherCheckDays,
          status: teacherCheckDays <= 0 ? "overdue" : teacherCheckDays <= 3 ? "warning" : "on-track",
          mandatory: false
        });
      }

      // 2. Data Mining Checklist (7 days before) - CRITICAL: applies to both IEP and Re-eval!
      if (!student.iepDataMiningCompleted) {
        const mineDue = addSchoolDays(mDate, -deadlines.iepDataGathering);
        const mineDays = getDaysRemaining(mineDue);
        timelines.push({
          type: "IEP Data Mining",
          label: "Academic Data Mining",
          desc: "Mine T-VAAS TCAP, Mastery Connect, AIMSweb fluency, and Savvas math scores.",
          dueDate: mineDue,
          daysRemaining: mineDays,
          status: mineDays <= 0 ? "overdue" : mineDays <= 2 ? "warning" : "on-track",
          mandatory: false,
          actionNeeded: "Mine Data"
        });
      }

      // 3. Transition Survey (6 days before)
      if (!student.iepTransitionSurveyCompleted) {
        const transDue = addSchoolDays(mDate, -deadlines.iepTransitionSurvey);
        timelines.push({
          type: "IEP Transition Survey",
          label: "Student Transition Survey",
          desc: "Complete student transition goals survey (grade-level specific).",
          dueDate: transDue,
          daysRemaining: getDaysRemaining(transDue),
          status: getDaysRemaining(transDue) <= 0 ? "overdue" : "on-track",
          mandatory: false
        });
      }

      // 4. Write IEP (4 days before)
      if (!student.iepDraftWrittenDate) {
        const draftDue = addSchoolDays(mDate, -deadlines.iepDraftWritten);
        timelines.push({
          type: "IEP Writing",
          label: student.isReeval ? "Write Re-eval / IEP Document Draft" : "Write IEP Document Draft",
          desc: "Complete comprehensive IEP draft on TN Pulse (approx. 2 hours task time).",
          dueDate: draftDue,
          daysRemaining: getDaysRemaining(draftDue),
          status: getDaysRemaining(draftDue) <= 0 ? "overdue" : getDaysRemaining(draftDue) <= 2 ? "warning" : "on-track",
          mandatory: false
        });
      }

      // 5. Send IEP Draft to Parent (48 business/school hours before)
      if (!student.iepDraftSentDate) {
        const sendDue = addSchoolDays(mDate, -deadlines.iepDraftSent); // 2 school days before
        const sendDays = getDaysRemaining(sendDue);
        timelines.push({
          type: "IEP Send Draft",
          label: student.isReeval ? "Send Re-eval / IEP Draft to Parents" : "Send IEP Draft to Parents",
          desc: "Deliver completed draft IEP & Zoom link to parent (48 school hours rule).",
          dueDate: sendDue,
          daysRemaining: sendDays,
          status: sendDays <= 0 ? "overdue" : sendDays <= 1 ? "warning" : "on-track",
          mandatory: false
        });
      }
    }

    // Post-Meeting Tasks
    const hasMeetingOrFinalized = effectiveMeetingDate || student.iepFinalizedDate;
    if (hasMeetingOrFinalized && !student.iepPhysicalFileCompleted) {
      // 1. Finalize IEP (On the day of the meeting)
      if (!student.iepFinalizedDate && effectiveMeetingDate) {
        const finDue = effectiveMeetingDate;
        const finDays = getDaysRemaining(finDue);
        timelines.push({
          type: "IEP Finalization",
          label: student.isReeval ? "Finalize Re-eval & Pulse IEP" : "Finalize Pulse IEP",
          desc: "Submit and lock finalized IEP document on the day of the meeting.",
          dueDate: finDue,
          daysRemaining: finDays,
          status: finDays < 0 ? "overdue" : finDays <= 1 ? "warning" : "on-track",
          mandatory: true
        });
      }

      const finalizeBase = student.iepFinalizedDate || effectiveMeetingDate;

      // 2. Print IEP at a Glance & Signatures (1 day after Finalize Date)
      const glanceDue = addDays(finalizeBase, deadlines.iepAtAGlanceSignatures || 1);
      const glanceDays = getDaysRemaining(glanceDue);
      if (!student.iepAtAGlancePrinted) {
        timelines.push({
          type: "IEP Print Glance",
          label: "Print IEP at a Glance",
          desc: "Generate and print 1-page teacher summary report (1 day post-finalize).",
          dueDate: glanceDue,
          daysRemaining: glanceDays,
          status: glanceDays < 0 ? "overdue" : glanceDays <= 1 ? "warning" : "on-track",
          mandatory: false,
          actionNeeded: "Print Glance"
        });
      }

      if (!student.iepAtAGlanceSignaturesCompleted) {
        timelines.push({
          type: "IEP Friday Signatures",
          label: "At-A-Glance Teacher Signatures",
          desc: "Collect signature checklist from classroom teachers (1 day post-finalize).",
          dueDate: glanceDue,
          daysRemaining: glanceDays,
          status: glanceDays < 0 ? "overdue" : glanceDays <= 1 ? "warning" : "on-track",
          mandatory: false
        });
      }

      // 3. Upload Signed IEP to TN Pulse, Write Prior Written Notice, Send Final Copy to Parent (2 days after Finalize Date)
      const uploadDue = addDays(finalizeBase, deadlines.iepPulseAndPwn || 2);
      const uploadDays = getDaysRemaining(uploadDue);
      if (!student.iepPulseUploadCompleted || !student.iepPwnWritten || !student.iepFinalCopySentParent) {
        const pendingUploadItems = [];
        if (!student.iepPulseUploadCompleted) pendingUploadItems.push("Pulse Upload");
        if (!student.iepPwnWritten) pendingUploadItems.push("PWN");
        if (!student.iepFinalCopySentParent) pendingUploadItems.push("Parent Copy");
        if (!student.iepSharePointUploadCompleted) pendingUploadItems.push("SharePoint");

        timelines.push({
          type: "IEP Pulse & PWN",
          label: "Uploads, PWN & Parent Copy",
          desc: `Pending: ${pendingUploadItems.join(", ")} (2 days post-finalize).`,
          dueDate: uploadDue,
          daysRemaining: uploadDays,
          status: uploadDays < 0 ? "overdue" : uploadDays <= 1 ? "warning" : "on-track",
          mandatory: true
        });
      }

      // 4. Update Physical SPED File (4 days after Finalize Date)
      const spedDue = addDays(finalizeBase, deadlines.iepPhysicalSpedFile || 4);
      const spedDays = getDaysRemaining(spedDue);
      if (!student.iepPhysicalFileCompleted) {
        timelines.push({
          type: "IEP SPED File",
          label: "Update Physical SPED File",
          desc: "Archive physical paperwork and update student SPED folder (4 days post-finalize).",
          dueDate: spedDue,
          daysRemaining: spedDays,
          status: spedDays < 0 ? "overdue" : spedDays <= 1 ? "warning" : "on-track",
          mandatory: false
        });
      }
    }

    // Triennial Re-evaluation (3 years)
    if (student.isReeval) {
      let effectiveReevalDueDate = student.reevalDueDate;
      const isReevalDone = !!student.reevalMeetingCompleted;

      if (isReevalDone && effectiveReevalDueDate && getDaysRemaining(effectiveReevalDueDate) <= 0) {
        const finalizeDate = student.iepFinalizedDate || student.reevalMeetingDate || getTodayISO();
        effectiveReevalDueDate = addDays(finalizeDate, 3 * 365);
      }

      if (effectiveReevalDueDate) {
        const daysLeft = getDaysRemaining(effectiveReevalDueDate);
        timelines.push({
          type: "Triennial Re-evaluation",
          label: isReevalDone ? "Next Triennial Re-evaluation" : "Triennial Re-eval Review",
          desc: isReevalDone
            ? "Next three-year eligibility assessment review (completed for this cycle)."
            : "Mandatory three-year eligibility assessment review.",
          dueDate: effectiveReevalDueDate,
          daysRemaining: daysLeft,
          status: isReevalDone ? "completed" : (daysLeft <= 0 ? "overdue" : daysLeft <= 7 ? "warning" : "on-track"),
          mandatory: !isReevalDone,
          isCompleted: isReevalDone
        });
      }

      // Triennial Re-eval workflow milestones (triggered if a reeval meeting date is set and not completed)
      if (!isReevalDone) {
        if (!student.reevalMeetingDate) {
          const schedDue = effectiveReevalDueDate ? addDays(effectiveReevalDueDate, -14) : "";
          const schedDays = schedDue ? getDaysRemaining(schedDue) : null;
          timelines.push({
            type: "Re-eval Schedule",
            label: "Schedule Re-eval Meeting",
            desc: "Schedule the triennial re-evaluation meeting date (typically 2 weeks before due date).",
            dueDate: schedDue,
            daysRemaining: schedDays,
            status: schedDays !== null && schedDays <= 0 ? "overdue" : (schedDays !== null && schedDays <= 5 ? "warning" : "on-track"),
            mandatory: false
          });
        } else {
        const rmDate = student.reevalMeetingDate;

        // 1. Send invitation (20 days out)
        if (!student.reevalInvitationSentDate) {
          const inviteDue = addDays(rmDate, -deadlines.reevalInvitation);
          timelines.push({
            type: "Re-eval Invitation",
            label: "Send Re-eval Invitation",
            desc: "Send formal re-eval meeting invitation to parents (20 days buffer).",
            dueDate: inviteDue,
            daysRemaining: getDaysRemaining(inviteDue),
            status: getDaysRemaining(inviteDue) <= 0 ? "overdue" : "on-track",
            mandatory: true
          });
        }

        // 2. Direct Observation (sometime in week 13 days before)
        if (!student.reevalDirectObservationCompleted) {
          const obsDue = addDays(rmDate, -deadlines.reevalObservation);
          const obsDays = getDaysRemaining(obsDue);
          timelines.push({
            type: "Re-eval Observation",
            label: "Conduct Classroom Observation",
            desc: "Perform 35-40 minute direct student classroom observation notes.",
            dueDate: obsDue,
            daysRemaining: obsDays,
            status: obsDays <= 0 ? "overdue" : obsDays <= 3 ? "warning" : "on-track",
            mandatory: true
          });
        }

        // 3. Re-eval Surveys (10 days before)
        if (!student.reevalParentSurveyReturned || !student.reevalTeacherSurveyReturned || !student.reevalSelfSurveyCompleted) {
          const surveyDue = addDays(rmDate, -deadlines.reevalPsychHandoff);
          const surveyDays = getDaysRemaining(surveyDue);
          timelines.push({
            type: "Re-eval Surveys Check",
            label: "Complete Re-eval Surveys",
            desc: "Collect Parent and Teacher re-eval surveys and complete Facilitator survey.",
            dueDate: surveyDue,
            daysRemaining: surveyDays,
            status: surveyDays <= 0 ? "overdue" : surveyDays <= 2 ? "warning" : "on-track",
            mandatory: false
          });
        }

        // 4. psychologist Handoff (10 days before)
        if (!student.reevalPsychologistHandoffDate) {
          const handoffDue = addDays(rmDate, -deadlines.reevalPsychHandoff);
          const handoffDays = getDaysRemaining(handoffDue);
          timelines.push({
            type: "Re-eval Psych Handoff",
            label: "Submit surveys to psych",
            desc: "Compile parent, teacher, self surveys + observation notes and submit to the School Psychologist.",
            dueDate: handoffDue,
            daysRemaining: handoffDays,
            status: handoffDays <= 0 ? "overdue" : handoffDays <= 2 ? "warning" : "on-track",
            mandatory: true
          });
        }
      }
    }
  }

    // Check quarterly progress reports for report cards
    const reportCardDates = (store && store.state && store.state.reportCardDates) || DEFAULT_REPORT_CARD_DATES;
    reportCardDates.forEach(q => {
      const isCompleted = student.progressReports?.some(r => r.quarter === q.quarter);
      if (!isCompleted) {
        const daysLeft = getDaysRemaining(q.date);
        if (daysLeft <= 10) {
          timelines.push({
            type: "IEP Progress Report",
            label: `${q.quarter} IEP Progress Report`,
            desc: `Write and attach IEP progress report for ${student.name} to the report card (due ${q.date}).`,
            dueDate: q.date,
            daysRemaining: daysLeft,
            status: daysLeft <= 0 ? "overdue" : daysLeft <= 3 ? "warning" : "on-track",
            mandatory: true,
            actionNeeded: "Write Progress Report"
          });
        }
      }
    });
  }
  
  return timelines;
};

// Global Store State Holder (Simple Pub/Sub)
export class StudentStore {
  constructor() {
    this.listeners = [];
    this.debounceTimer = null;
    this.syncInProgress = false;
    this.pendingFollowupSync = false;
    this.activeSyncPromise = null;
    if (typeof window !== "undefined") {
      window.store = this;
    }
    
    // Load config from localStorage
    const getStorageItem = (key) => {
      try {
        return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
      } catch {
        return null;
      }
    };

    const savedClientId = getStorageItem("aegis_client_id") || "";
    const savedTheme = getStorageItem("aegis_theme") || "light";
    const savedWorkEmail = getStorageItem("aegis_work_email") || "ariel.facilitator@rcschools.net";
    const savedEmailAlerts = getStorageItem("aegis_email_alerts") === "false" ? false : true;
    const savedCalendarSync = getStorageItem("aegis_calendar_sync") === "false" ? false : true;
    
    let savedReportCardDates = DEFAULT_REPORT_CARD_DATES;
    try {
      const parsed = JSON.parse(getStorageItem("aegis_report_card_dates"));
      if (parsed && Array.isArray(parsed) && parsed.length > 0) savedReportCardDates = parsed;
    } catch(e) {}

    let savedDeadlines = DEFAULT_DEADLINES;
    try {
      const parsed = JSON.parse(getStorageItem("aegis_deadlines"));
      if (parsed && typeof parsed === "object") savedDeadlines = { ...DEFAULT_DEADLINES, ...parsed };
    } catch(e) {}

    let savedHolidays = DEFAULT_HOLIDAYS;
    try {
      const parsed = JSON.parse(getStorageItem("aegis_holidays"));
      if (parsed && Array.isArray(parsed) && parsed.length > 0) savedHolidays = parsed;
    } catch(e) {}

    let savedTeacherEmails = {
      "Ms. Davis": "davis@rcschools.net",
      "Mrs. Harrison": "harrison@rcschools.net",
      "Mr. Thompson": "thompson@rcschools.net",
      "Mr. Adams": "adams@rcschools.net"
    };
    try {
      const parsed = JSON.parse(getStorageItem("aegis_teacher_emails"));
      if (parsed) savedTeacherEmails = parsed;
    } catch(e) {}
    
    // Load local cache / offline mode setting
    const savedSaveToBrowser = getStorageItem("aegis_save_to_browser") === "true";
    const savedInteractiveChecklistMode = getStorageItem("aegis_interactive_checklist_mode") === "true";
    const savedSeenChecklistTeaser = getStorageItem("aegis_seen_checklist_teaser") === "true";
    let cachedStudents = null;
    let cachedScreenings = null;
    let hasLocalCache = false;
    try {
      const rawStudents = getStorageItem("aegis_students");
      const rawScreenings = getStorageItem("aegis_screenings");
      if (rawStudents) {
        cachedStudents = JSON.parse(rawStudents);
        if (cachedStudents && Array.isArray(cachedStudents) && cachedStudents.length > 0) {
          hasLocalCache = true;
          cachedStudents = cachedStudents.map(student => {
            if (student.iepReviewDate !== undefined && student.iepDueDate === undefined) {
              student.iepDueDate = student.iepReviewDate;
              delete student.iepReviewDate;
            }
            // Normalize accommodations to objects, preserving empties and duplicates
            if (Array.isArray(student.accommodations)) {
              student.accommodations = student.accommodations.map(a => typeof a === 'string' ? { label: a, notes: [] } : a);
            } else {
              student.accommodations = [];
            }
            if (!student.updatedAt) {
              student.updatedAt = new Date().toISOString();
            }
            return student;
          });
        }
      }

      if (rawScreenings) {
        cachedScreenings = JSON.parse(rawScreenings);
        if (cachedScreenings && Array.isArray(cachedScreenings) && cachedScreenings.length > 0) {
          hasLocalCache = true;
          cachedScreenings = cachedScreenings.map(s => {
            if (!s.updatedAt) {
              s.updatedAt = new Date().toISOString();
            }
            return s;
          });
        }
      }
    } catch (e) {
      console.error("Local cache load failed", e);
    }

    const savedAccessToken = getStorageItem("aegis_access_token") || null;
    const savedTokenExpiry = getStorageItem("aegis_token_expiry") ? parseInt(getStorageItem("aegis_token_expiry"), 10) : null;
    const isTokenValid = savedAccessToken && savedTokenExpiry && Date.now() < savedTokenExpiry;
    const savedConnectedEmail = getStorageItem("aegis_connected_email") || null;
    const savedLastSyncedAt = getStorageItem("aegis_last_synced_at") || null;

    // Per-Device Independent Safety Flag:
    // If this device's browser already has local student/screening data, we protect it (pendingLocalSync: true)
    // so it is NEVER wiped until Google Drive sync verifies receipt of these records.
    const pendingLocalSync = hasLocalCache;

    // Cloud-first data loading:
    // If saveToBrowser is OFF and there is no pending local cache, initialize empty when disconnected
    // so users are guided to connect Google Drive rather than viewing stale/out-of-sync local mocks.
    let initialStudents = [];
    let initialScreenings = [];

    if (savedSaveToBrowser || pendingLocalSync) {
      initialStudents = cachedStudents || INITIAL_STUDENTS;
      initialScreenings = cachedScreenings || INITIAL_SCREENINGS;
    } else if (isTokenValid) {
      // Token is valid; will fetch from Google Drive momentarily. Use cached or mock as transition if present.
      initialStudents = cachedStudents || [];
      initialScreenings = cachedScreenings || [];
    }

    this.state = {
      theme: savedTheme,
      clientId: savedClientId,
      syncStatus: isTokenValid ? "connecting" : "disconnected", // 'disconnected', 'connecting', 'synced', 'saving', 'error'
      syncError: null,
      accessToken: isTokenValid ? savedAccessToken : null,
      tokenExpiry: isTokenValid ? savedTokenExpiry : null,
      connectedEmail: savedConnectedEmail,
      lastSyncedAt: savedLastSyncedAt,
      allDataFileId: getStorageItem("aegis_all_data_fid") || null,
      parentPortalFileId: getStorageItem("aegis_parent_fid") || null,
      aegisFolderId: getStorageItem("aegis_folder_id") || null,

      // Save Data to Browser (Offline Mode) configuration
      saveToBrowser: savedSaveToBrowser,
      pendingLocalSync: pendingLocalSync,
      offlineEditsCount: 0,
      dismissedOfflineAlert: false,
      
      // Email parameters
      workEmail: savedWorkEmail,
      emailAlertsEnabled: savedEmailAlerts,
      calendarSyncEnabled: savedCalendarSync,
      teacherEmails: savedTeacherEmails,
      reportCardDates: savedReportCardDates,
      deadlines: savedDeadlines,
      holidays: savedHolidays,

      // Data Arrays
      students: initialStudents,
      screenings: initialScreenings,
      
      // UI State
      activeTab: "dashboard",
      isParentMode: false,
      flashingGreen: false,
      interactiveChecklistMode: savedInteractiveChecklistMode,
      seenChecklistTeaser: savedSeenChecklistTeaser,

      // Deep linking states
      selectedScreeningId: null,
      selectedScreeningStepIndex: null,
      selectedIepStudentId: null,
      selectedIepStepIndex: null,
      selectedReevalStudentId: null,
      selectedProgressStudentId: null,
      selectedProgressQuarter: null,
      toastMessage: "",
      toastStudentId: null,
      toastQuarter: null
    };

    // Apply theme
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", savedTheme);
    }

    // Auto-connect if previous session is still valid
    if (isTokenValid) {
      setTimeout(() => {
        this.syncFromGoogleDrive();
      }, 50);
    }

    // Auto-sync when window gains focus or tab becomes visible (cross-workstation sync)
    if (typeof window !== "undefined") {
      let lastFocusSync = 0;
      let isFocusSyncing = false;
      const handleWindowFocus = async () => {
        const now = Date.now();
        // Throttle to at most once every 15 seconds, and avoid overlapping syncs or interrupting conflict review / saving
        if (
          now - lastFocusSync > 15000 &&
          this.isTokenValid() &&
          !isFocusSyncing &&
          this.state.syncStatus !== "saving" &&
          this.state.syncStatus !== "conflict" &&
          this.state.syncStatus !== "connecting"
        ) {
          lastFocusSync = now;
          isFocusSyncing = true;
          try {
            await this.syncToCloud();
          } finally {
            isFocusSyncing = false;
          }
        }
      };
      window.addEventListener("focus", handleWindowFocus);
      window.addEventListener("beforeunload", () => {
        this.flushDebouncedSave();
      });
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden") {
            this.flushDebouncedSave();
          } else if (document.visibilityState === "visible") {
            handleWindowFocus();
          }
        });
      }
    }
  }

  getState() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  emit() {
    this.listeners.forEach(listener => listener(this.state));
  }

  // Update State & LocalStorage Cache immediately
  updateState(newState) {
    this.state = { ...this.state, ...newState };
    
    // Sync critical local storage keys immediately
    if (typeof localStorage !== "undefined") {
      try {
        if (newState.theme) localStorage.setItem("aegis_theme", newState.theme);
        if (newState.clientId !== undefined) localStorage.setItem("aegis_client_id", newState.clientId);
        if (newState.allDataFileId) localStorage.setItem("aegis_all_data_fid", newState.allDataFileId);
        if (newState.parentPortalFileId) localStorage.setItem("aegis_parent_fid", newState.parentPortalFileId);
        if (newState.aegisFolderId !== undefined) localStorage.setItem("aegis_folder_id", newState.aegisFolderId || "");
        if (newState.workEmail !== undefined) localStorage.setItem("aegis_work_email", newState.workEmail);
        if (newState.emailAlertsEnabled !== undefined) localStorage.setItem("aegis_email_alerts", newState.emailAlertsEnabled ? "true" : "false");
        if (newState.calendarSyncEnabled !== undefined) localStorage.setItem("aegis_calendar_sync", newState.calendarSyncEnabled ? "true" : "false");
        if (newState.teacherEmails !== undefined) localStorage.setItem("aegis_teacher_emails", JSON.stringify(newState.teacherEmails));
        if (newState.reportCardDates !== undefined) localStorage.setItem("aegis_report_card_dates", JSON.stringify(newState.reportCardDates));
        if (newState.deadlines !== undefined) localStorage.setItem("aegis_deadlines", JSON.stringify(newState.deadlines));
        if (newState.holidays !== undefined) localStorage.setItem("aegis_holidays", JSON.stringify(newState.holidays));
        if (newState.accessToken !== undefined) {
          if (newState.accessToken) {
            localStorage.setItem("aegis_access_token", newState.accessToken);
          } else {
            localStorage.removeItem("aegis_access_token");
          }
        }
        if (newState.tokenExpiry !== undefined) {
          if (newState.tokenExpiry) {
            localStorage.setItem("aegis_token_expiry", newState.tokenExpiry.toString());
          } else {
            localStorage.removeItem("aegis_token_expiry");
          }
        }
        if (newState.connectedEmail !== undefined) {
          if (newState.connectedEmail) {
            localStorage.setItem("aegis_connected_email", newState.connectedEmail);
          } else {
            localStorage.removeItem("aegis_connected_email");
          }
        }
        if (newState.lastSyncedAt !== undefined) {
          if (newState.lastSyncedAt) {
            localStorage.setItem("aegis_last_synced_at", newState.lastSyncedAt);
          } else {
            localStorage.removeItem("aegis_last_synced_at");
          }
        }
        
        if (newState.saveToBrowser !== undefined) {
          localStorage.setItem("aegis_save_to_browser", newState.saveToBrowser ? "true" : "false");
        }
        if (newState.interactiveChecklistMode !== undefined) {
          localStorage.setItem("aegis_interactive_checklist_mode", newState.interactiveChecklistMode ? "true" : "false");
        }
        if (newState.seenChecklistTeaser !== undefined) {
          localStorage.setItem("aegis_seen_checklist_teaser", newState.seenChecklistTeaser ? "true" : "false");
        }
        
        // Save database cache in localStorage only if Save to Browser (Offline Mode) is enabled
        // OR if there is a pending local sync that has not yet been verified & uploaded to Google Drive.
        if (this.state.saveToBrowser || this.state.pendingLocalSync) {
          localStorage.setItem("aegis_students", JSON.stringify(this.state.students));
          localStorage.setItem("aegis_screenings", JSON.stringify(this.state.screenings));
        } else {
          // If offline mode is OFF and pending local sync is complete, do not keep raw student data in localStorage
          localStorage.removeItem("aegis_students");
          localStorage.removeItem("aegis_screenings");
        }
      } catch (e) {
        console.error("localStorage update failed", e);
      }
    }
    
    this.emit();
  }

  setTheme(theme) {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
    }
    this.updateState({ theme });
  }

  toggleInteractiveChecklistMode(enable) {
    const nextVal = typeof enable === "boolean" ? enable : !this.state.interactiveChecklistMode;
    this.updateState({ interactiveChecklistMode: nextVal });
  }

  dismissChecklistTeaser(enableFeature = false) {
    const updates = { seenChecklistTeaser: true };
    if (enableFeature) {
      updates.interactiveChecklistMode = true;
    }
    this.updateState(updates);
  }

  // Google OAuth Log In
  connectGoogleDrive() {
    let clientId = this.state.clientId;
    if (!clientId || clientId === "null" || clientId === "undefined" || clientId.trim() === "") {
      clientId = DEFAULT_CLIENT_ID;
    }
    if (!clientId) {
      this.updateState({ syncStatus: "error", syncError: "Please enter a valid Google Client ID in Settings first." });
      return;
    }

    this.updateState({ syncStatus: "connecting", syncError: null });

    driveService.requestAccessToken(
      clientId,
      async (token, expiry) => {
        let email = null;
        try {
          const userInfo = await driveService.getUserInfo(token);
          if (userInfo && userInfo.email) {
            email = userInfo.email;
          }
        } catch (e) {
          console.warn("Could not fetch user info", e);
        }

        this.updateState({
          accessToken: token,
          tokenExpiry: expiry,
          ...(email ? { connectedEmail: email } : {})
        });
        
        await this.syncFromGoogleDrive();
      },
      (errorMsg) => {
        this.updateState({ syncStatus: "error", syncError: errorMsg });
      }
    );
  }

  // Disconnect Drive
  disconnectGoogleDrive() {
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.removeItem("aegis_all_data_fid");
        localStorage.removeItem("aegis_parent_fid");
        localStorage.removeItem("aegis_folder_id");
        localStorage.removeItem("aegis_access_token");
        localStorage.removeItem("aegis_token_expiry");
        localStorage.removeItem("aegis_connected_email");
        localStorage.removeItem("aegis_last_synced_at");
      } catch (e) {}
    }
    this.updateState({
      accessToken: null,
      tokenExpiry: null,
      allDataFileId: null,
      parentPortalFileId: null,
      aegisFolderId: null,
      connectedEmail: null,
      lastSyncedAt: null,
      syncStatus: "disconnected",
      syncError: null
    });
  }

  // Check Token Validity
  isTokenValid() {
    return Boolean(this.state.accessToken && this.state.tokenExpiry && Date.now() < this.state.tokenExpiry);
  }

  // Merge local and cloud data based on updatedAt timestamps
  mergeWithCloud(localData, cloudData) {
    const merged = {};
    const conflicts = [];
    const stats = { localAdded: 0, cloudAdded: 0, identical: 0, conflicted: 0 };
    const lastSyncTime = localData.lastSyncedAt ? new Date(localData.lastSyncedAt).getTime() : 0;

    // Helper to merge entity collections (students, screenings)
    const mergeEntities = (key) => {
      const localArr = (localData[key] || []).map(item => ({
        ...item,
        updatedAt: item.updatedAt || new Date(0).toISOString()
      }));
      const cloudArr = (cloudData[key] || []).map(item => ({
        ...item,
        updatedAt: item.updatedAt || new Date(0).toISOString()
      }));

      const cloudMap = new Map();
      cloudArr.forEach(item => cloudMap.set(item.id, item));
      const result = [];

      localArr.forEach(localItem => {
        const localTime = new Date(localItem.updatedAt || 0).getTime();
        const cloudItem = cloudMap.get(localItem.id);
        if (!cloudItem) {
          // Local only item:
          // Preserve local records unless this record is an old item that was deleted on another workstation (localTime <= lastSyncTime)
          const isStaleDeletedItem = lastSyncTime > 0 && localTime > 0 && localTime <= lastSyncTime;
          if (!isStaleDeletedItem) {
            result.push(localItem);
            if (!localItem.deleted && localItem.status !== "Deleted") {
              stats.localAdded++;
            }
          }
        } else {
          const cloudTime = new Date(cloudItem.updatedAt || 0).getTime();

          const isLocalDeleted = !!localItem.deleted || localItem.status === "Deleted";
          const isCloudDeleted = !!cloudItem.deleted || cloudItem.status === "Deleted";

          if (isLocalDeleted || isCloudDeleted) {
            // One or both sides are deleted
            if (isLocalDeleted && !isCloudDeleted) {
              if (localTime >= cloudTime) {
                // Local deletion is newer than cloud -> Keep deleted tombstone
                result.push(localItem);
              } else {
                // Cloud was modified after local deletion -> Resurrect cloud version
                result.push(cloudItem);
              }
            } else if (!isLocalDeleted && isCloudDeleted) {
              if (cloudTime > localTime) {
                // Cloud deletion is newer than local edit -> Keep cloud deleted tombstone
                result.push(cloudItem);
              } else {
                // Local was edited after cloud deletion -> Local wins
                result.push(localItem);
              }
            } else {
              // Both deleted
              result.push(localTime >= cloudTime ? localItem : cloudItem);
            }
          } else {
            const normalizeEntity = (item) => {
              if (!item) return item;
              const copy = { ...item };
              delete copy.updatedAt;
              
              // Standardize accommodations
              if (Array.isArray(copy.accommodations)) {
                copy.accommodations = copy.accommodations
                  .filter(a => !a.deleted)
                  .map(a => {
                    if (typeof a === "string") return { label: a, notes: [] };
                    return { label: a.label, notes: a.notes || [] };
                  });
              }

              // Standardize review vs due date alias
              if (copy.iepReviewDate !== undefined && copy.iepDueDate === undefined) {
                copy.iepDueDate = copy.iepReviewDate;
                delete copy.iepReviewDate;
              }

              // Clean undefined keys
              Object.keys(copy).forEach(k => {
                if (copy[k] === undefined) delete copy[k];
              });

              return copy;
            };

            const isContentIdentical = JSON.stringify(normalizeEntity(localItem)) === JSON.stringify(normalizeEntity(cloudItem));

            if (isContentIdentical) {
              // Identical content: keep the one with newer updatedAt (or local if cloud has epoch 0)
              result.push(localTime >= cloudTime ? localItem : cloudItem);
              stats.identical++;
            } else {
              // Content differs between local and cloud
              // Check if both devices modified this record independently AFTER the last known sync (true concurrent edit)
              const isConcurrentEdit = lastSyncTime > 0 && localTime > lastSyncTime && cloudTime > lastSyncTime;

              if (isConcurrentEdit) {
                // Genuine concurrent offline edit on two devices
                conflicts.push({
                  id: localItem.id,
                  type: key,
                  name: localItem.name || cloudItem.name || localItem.id,
                  local: localItem,
                  cloud: cloudItem,
                  keep: localTime >= cloudTime ? "local" : "cloud"
                });
                stats.conflicted++;
                result.push(localTime >= cloudTime ? localItem : cloudItem);
              } else if (cloudTime > localTime) {
                // Cloud is newer (e.g. edited on another workstation, or local was untouched initial/mock cache)
                result.push(cloudItem);
                stats.cloudAdded++;
              } else {
                // Local is newer or tied
                result.push(localItem);
                stats.localAdded++;
              }
            }
          }
          cloudMap.delete(localItem.id);
        }
      });

      // Add cloud-only entities
      cloudMap.forEach(cloudItem => {
        result.push(cloudItem);
        if (!cloudItem.deleted && cloudItem.status !== "Deleted") {
          stats.cloudAdded++;
        }
      });

      merged[key] = result;
    };

    mergeEntities("students");
    mergeEntities("screenings");

    // Settings and configuration merge (local modifications take precedence when saving/syncing from local workstation)
    merged.workEmail = localData.workEmail || cloudData.workEmail || "ariel.facilitator@rcschools.net";
    merged.emailAlertsEnabled = localData.emailAlertsEnabled !== undefined ? localData.emailAlertsEnabled : (cloudData.emailAlertsEnabled !== undefined ? cloudData.emailAlertsEnabled : true);
    merged.calendarSyncEnabled = localData.calendarSyncEnabled !== undefined ? localData.calendarSyncEnabled : (cloudData.calendarSyncEnabled !== undefined ? cloudData.calendarSyncEnabled : false);
    merged.teacherEmails = { ...(cloudData.teacherEmails || {}), ...(localData.teacherEmails || {}) };
    merged.reportCardDates = localData.reportCardDates || cloudData.reportCardDates || DEFAULT_REPORT_CARD_DATES;
    merged.deadlines = { ...DEFAULT_DEADLINES, ...(cloudData.deadlines || {}), ...(localData.deadlines || {}) };
    merged.holidays = (localData.holidays && localData.holidays.length > 0) ? localData.holidays : (cloudData.holidays || DEFAULT_HOLIDAYS);

    return { merged, conflicts, stats };
  }

  // Direct immediate write to Google Drive without debounce
  async saveToCloudDirect(payload, updateSyncStatus = true) {
    if (!this.isTokenValid()) return;
    try {
      if (updateSyncStatus) {
        this.updateState({ syncStatus: "saving" });
      }
      
      let folderId = this.state.aegisFolderId;
      if (!folderId) {
        folderId = await driveService.findFolder(this.state.accessToken, "Aegis");
        if (!folderId) folderId = await driveService.createFolder(this.state.accessToken, "Aegis");
        this.updateState({ aegisFolderId: folderId });
      }

      let allDataFid = await driveService.findFile(this.state.accessToken, "all-data.json", folderId);
      if (allDataFid) {
        await driveService.updateFile(this.state.accessToken, allDataFid, payload);
      } else {
        allDataFid = await driveService.createFile(this.state.accessToken, "all-data.json", payload, folderId);
      }

      let parentFid = await driveService.findFile(this.state.accessToken, "parent-portal.json", folderId);
      const parentPayload = driveService.segregateParentData(payload);
      if (parentFid) {
        await driveService.updateFile(this.state.accessToken, parentFid, parentPayload);
      } else {
        parentFid = await driveService.createFile(this.state.accessToken, "parent-portal.json", parentPayload, folderId);
      }

      if (updateSyncStatus) {
        this.updateState({
          allDataFileId: allDataFid,
          parentPortalFileId: parentFid,
          syncStatus: "synced",
          lastSyncedAt: new Date().toISOString(),
          flashingGreen: true
        });
        setTimeout(() => this.updateState({ flashingGreen: false }), 800);
      }

      return { allDataFid, parentFid, folderId };
    } catch (err) {
      console.error("Direct cloud save error", err);
      this.updateState({ syncStatus: "error", syncError: `Save failed: ${err.message}` });
      throw err;
    }
  }

  // Force Download: Replaces local database completely with cloud master
  async forceDownloadFromCloud() {
    if (!this.isTokenValid()) {
      this.connectGoogleDrive();
      return;
    }
    try {
      this.updateState({ syncStatus: "connecting", syncError: null });
      const folderId = await driveService.findFolder(this.state.accessToken, "Aegis");
      if (!folderId) throw new Error("Aegis folder not found in Google Drive.");
      const fileId = await driveService.findFile(this.state.accessToken, "all-data.json", folderId);
      if (!fileId) throw new Error("all-data.json not found in Google Drive.");

      const cloudData = await driveService.readFile(this.state.accessToken, fileId);
      
      this.updateState({
        allDataFileId: fileId,
        aegisFolderId: folderId,
        students: cloudData.students || this.state.students,
        screenings: cloudData.screenings || this.state.screenings,
        workEmail: cloudData.workEmail || this.state.workEmail,
        emailAlertsEnabled: cloudData.emailAlertsEnabled !== undefined ? cloudData.emailAlertsEnabled : this.state.emailAlertsEnabled,
        calendarSyncEnabled: cloudData.calendarSyncEnabled !== undefined ? cloudData.calendarSyncEnabled : this.state.calendarSyncEnabled,
        teacherEmails: cloudData.teacherEmails || this.state.teacherEmails,
        reportCardDates: cloudData.reportCardDates || this.state.reportCardDates,
        deadlines: cloudData.deadlines || this.state.deadlines,
        holidays: cloudData.holidays || this.state.holidays,
        syncStatus: "synced",
        lastSyncedAt: new Date().toISOString(),
        conflicts: [],
        mergedData: null,
        flashingGreen: true,
        toastMessage: "Fresh master copy downloaded from Google Drive.",
        toastType: "sync",
        hasUndoBackup: false
      });
      setTimeout(() => this.updateState({ flashingGreen: false }), 800);
    } catch (err) {
      this.updateState({ syncStatus: "error", syncError: `Download Failed: ${err.message}` });
    }
  }

  // Force Upload: Overwrites cloud database with current local records
  async forceUploadToCloud() {
    if (!this.isTokenValid()) {
      this.connectGoogleDrive();
      return;
    }
    const nowIso = new Date().toISOString();
    const updatedStudents = this.state.students.map(s => ({ ...s, updatedAt: nowIso }));
    const updatedScreenings = this.state.screenings.map(s => ({ ...s, updatedAt: nowIso }));

    this.updateState({
      students: updatedStudents,
      screenings: updatedScreenings,
      syncStatus: "saving"
    });

    await this.saveToCloudDirect({
      students: updatedStudents,
      screenings: updatedScreenings,
      workEmail: this.state.workEmail,
      emailAlertsEnabled: this.state.emailAlertsEnabled,
      calendarSyncEnabled: this.state.calendarSyncEnabled,
      teacherEmails: this.state.teacherEmails,
      reportCardDates: this.state.reportCardDates,
      deadlines: this.state.deadlines,
      holidays: this.state.holidays
    });

    this.updateState({
      toastMessage: "Local records uploaded to Google Drive as master copy.",
      toastType: "sync"
    });
  }

  // Reset local cache & re-download from Google Drive
  async resetLocalDatabase() {
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.removeItem("aegis_students");
        localStorage.removeItem("aegis_screenings");
        localStorage.removeItem("aegis_all_data_fid");
        localStorage.removeItem("aegis_parent_fid");
        localStorage.removeItem("aegis_folder_id");
        localStorage.removeItem("aegis_last_synced_at");
      } catch (e) {}
    }
    if (this.isTokenValid()) {
      await this.forceDownloadFromCloud();
    } else {
      this.updateState({
        students: INITIAL_STUDENTS,
        screenings: INITIAL_SCREENINGS,
        syncStatus: "disconnected",
        toastMessage: "Local database reset to defaults.",
        toastType: "info"
      });
    }
  }

  // Apply resolution from conflict modal
  async applyResolution(conflicts, resolveAllNewest = false) {
    // Save snapshot for Undo
    this.lastSyncBackup = {
      students: JSON.parse(JSON.stringify(this.state.students)),
      screenings: JSON.parse(JSON.stringify(this.state.screenings)),
      timestamp: Date.now()
    };

    let currentStudents = [...this.state.students];
    let currentScreenings = [...this.state.screenings];
    const nowIso = new Date().toISOString();

    (conflicts || []).forEach(c => {
      let chosen;
      if (resolveAllNewest) {
        const localTime = new Date(c.local.updatedAt || 0).getTime();
        const cloudTime = new Date(c.cloud.updatedAt || 0).getTime();
        chosen = localTime >= cloudTime ? c.local : c.cloud;
      } else {
        chosen = c.keep === "cloud" ? c.cloud : c.local;
      }

      // Stamped with current resolution timestamp
      chosen = { ...chosen, updatedAt: nowIso };

      if (c.type === "students") {
        const idx = currentStudents.findIndex(s => s.id === c.id);
        if (idx >= 0) {
          currentStudents[idx] = chosen;
        } else {
          currentStudents.push(chosen);
        }
      } else if (c.type === "screenings") {
        const idx = currentScreenings.findIndex(s => s.id === c.id);
        if (idx >= 0) {
          currentScreenings[idx] = chosen;
        } else {
          currentScreenings.push(chosen);
        }
      }
    });

    this.updateState({
      students: currentStudents,
      screenings: currentScreenings,
      syncStatus: "synced",
      conflicts: [],
      mergedData: null,
      lastSyncedAt: nowIso,
      flashingGreen: true,
      toastMessage: `Resolved ${(conflicts || []).length} sync conflict(s) & updated Google Drive.`,
      toastType: "sync",
      hasUndoBackup: true
    });

    setTimeout(() => this.updateState({ flashingGreen: false }), 800);

    // Cancel any pending debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    // Direct immediate save to Google Drive
    await this.saveToCloudDirect({
      students: currentStudents,
      screenings: currentScreenings,
      workEmail: this.state.workEmail,
      emailAlertsEnabled: this.state.emailAlertsEnabled,
      calendarSyncEnabled: this.state.calendarSyncEnabled,
      teacherEmails: this.state.teacherEmails,
      reportCardDates: this.state.reportCardDates,
      deadlines: this.state.deadlines,
      holidays: this.state.holidays
    });
  }

  // Reconcile entities merged from cloud with live in-memory state.
  // If the user modified a student/screening locally while sync was in-flight,
  // the live local record takes precedence to guarantee no rapid clicks are lost or overwritten.
  reconcileWithLiveLocal(mergedList = [], liveLocalList = []) {
    if (!Array.isArray(mergedList)) return liveLocalList || [];
    if (!Array.isArray(liveLocalList)) return mergedList || [];

    const liveMap = new Map(liveLocalList.map(item => [item.id, item]));
    const processedLiveIds = new Set();
    const reconciled = [];

    for (const mergedItem of mergedList) {
      if (!mergedItem || !mergedItem.id) continue;
      processedLiveIds.add(mergedItem.id);
      const liveItem = liveMap.get(mergedItem.id);

      if (!liveItem) {
        reconciled.push(mergedItem);
        continue;
      }

      const liveTime = new Date(liveItem.updatedAt || 0).getTime();
      const mergedTime = new Date(mergedItem.updatedAt || 0).getTime();

      if (liveTime > mergedTime) {
        // Live local item was modified AFTER this merged snapshot was taken!
        // Live local must win to prevent clobbering rapid user edits.
        reconciled.push(liveItem);
      } else {
        reconciled.push(mergedItem);
      }
    }

    // Any items that were created locally while sync was in-flight
    for (const liveItem of liveLocalList) {
      if (liveItem && liveItem.id && !processedLiveIds.has(liveItem.id)) {
        reconciled.push(liveItem);
      }
    }

    return reconciled;
  }

  _hasNewerEdits(newerList = [], olderList = []) {
    if (!Array.isArray(newerList) || !Array.isArray(olderList)) return false;
    const olderMap = new Map(olderList.map(item => [item.id, item]));
    for (const item of newerList) {
      if (!item || !item.id) continue;
      const old = olderMap.get(item.id);
      if (!old) return true;
      if (new Date(item.updatedAt || 0).getTime() > new Date(old.updatedAt || 0).getTime()) {
        return true;
      }
    }
    return false;
  }

  // Flush any pending debounced save immediately (e.g. before page unload or visibility hide)
  flushDebouncedSave() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
      if (this.isTokenValid()) {
        this.syncToCloud(true).catch(e => console.warn("[Aegis Sync] Flush sync failed", e));
      }
    }
  }

  // Smart cloud sync method that merges instead of overwriting with Optimistic Concurrency Control
  // Protected with concurrency lock and non-clobbering local reconciliation.
  syncToCloud(isSilent = false, retryCount = 0) {
    if (!this.isTokenValid()) {
      this.connectGoogleDrive();
      return Promise.resolve();
    }

    // Mutex Lock: If sync is already in flight, flag pending followup sync and return existing promise
    if (this.syncInProgress) {
      this.pendingFollowupSync = true;
      return this.activeSyncPromise;
    }

    this.syncInProgress = true;
    this.activeSyncPromise = (async () => {
      try {
        return await this._executeSyncToCloud(isSilent, retryCount);
      } finally {
        this.syncInProgress = false;
        this.activeSyncPromise = null;
        if (this.pendingFollowupSync) {
          this.pendingFollowupSync = false;
          // Trigger follow-up auto-save to persist changes made while previous sync was in-flight
          this.triggerCloudSave(100);
        }
      }
    })();

    return this.activeSyncPromise;
  }

  async _executeSyncToCloud(isSilent = false, retryCount = 0) {
    try {
      this.updateState({ syncStatus: "connecting", syncError: null });
      
      // Dynamic single-file resolution: query Drive directly to find active Aegis folder
      let folderId = await driveService.findFolder(this.state.accessToken, "Aegis");
      if (!folderId) {
        folderId = await driveService.createFolder(this.state.accessToken, "Aegis");
      }
      this.updateState({ aegisFolderId: folderId });

      // Find the active all-data.json master file
      let fileId = await driveService.findFile(this.state.accessToken, "all-data.json", folderId);
      if (!fileId) {
        // No cloud file exists yet -> save current state as cloud master
        const payload = {
          students: this.state.students,
          screenings: this.state.screenings,
          workEmail: this.state.workEmail,
          emailAlertsEnabled: this.state.emailAlertsEnabled,
          calendarSyncEnabled: this.state.calendarSyncEnabled,
          teacherEmails: this.state.teacherEmails,
          reportCardDates: this.state.reportCardDates,
          deadlines: this.state.deadlines,
          holidays: this.state.holidays
        };
        await this.saveToCloudDirect(payload, false);
        this.updateState({
          syncStatus: "synced",
          lastSyncedAt: new Date().toISOString(),
          flashingGreen: true,
          hasUndoBackup: false,
          pendingLocalSync: false,
          offlineEditsCount: 0
        });
        setTimeout(() => this.updateState({ flashingGreen: false }), 800);
        return { merged: this.state, conflicts: [], stats: { localAdded: 0, cloudAdded: 0 } };
      }

      // 1. Capture file modification timestamp before read
      let initialMeta = null;
      try {
        initialMeta = await driveService.getFileMeta(this.state.accessToken, fileId);
      } catch (e) {}

      const cloudData = await driveService.readFile(this.state.accessToken, fileId);
      const { merged, conflicts, stats } = this.mergeWithCloud(this.state, cloudData);

      if (conflicts && conflicts.length > 0) {
        this.updateState({
          syncStatus: "conflict",
          conflicts,
          mergedData: merged
        });
        return { merged, conflicts, stats };
      }

      // 2. Concurrency Check: verify if another device saved to Google Drive while we were preparing
      if (initialMeta && initialMeta.modifiedTime && retryCount < 3) {
        try {
          const preSaveMeta = await driveService.getFileMeta(this.state.accessToken, fileId);
          if (preSaveMeta && preSaveMeta.modifiedTime && preSaveMeta.modifiedTime !== initialMeta.modifiedTime) {
            console.log(`[Aegis Sync] Concurrent write detected on another workstation. Auto-merging fresh changes (attempt ${retryCount + 1})...`);
            // Brief random jitter (100ms - 300ms) to allow the other device's write to settle
            await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
            return await this._executeSyncToCloud(isSilent, retryCount + 1);
          }
        } catch (e) {
          console.warn("[Aegis Sync] Concurrency check bypassed", e);
        }
      }

      // Save pre-sync backup for instant Undo
      this.lastSyncBackup = {
        students: JSON.parse(JSON.stringify(this.state.students)),
        screenings: JSON.parse(JSON.stringify(this.state.screenings)),
        timestamp: Date.now()
      };

      // Determine friendly notification message
      let syncMessage = "Cloud Sync complete: Database is up to date.";
      if (stats.localAdded > 0 && stats.cloudAdded > 0) {
        syncMessage = `Synced: Added ${stats.localAdded} local record(s) and pulled ${stats.cloudAdded} cloud update(s).`;
      } else if (stats.localAdded > 0) {
        syncMessage = `Synced: Uploaded ${stats.localAdded} new local profile(s) to Google Drive.`;
      } else if (stats.cloudAdded > 0) {
        syncMessage = `Synced: Pulled ${stats.cloudAdded} new profile(s) from Google Drive.`;
      }

      // If connectedEmail is not yet fetched, fetch it in background
      if (!this.state.connectedEmail) {
        driveService.getUserInfo(this.state.accessToken).then(info => {
          if (info && info.email) this.updateState({ connectedEmail: info.email });
        }).catch(() => {});
      }

      const nowIso = new Date().toISOString();

      // Pre-save reconciliation: reconcile merged results against current live local state
      // in case user clicked checkboxes or made edits while reading Drive / checking OCC
      const payloadStudents = this.reconcileWithLiveLocal(merged.students, this.state.students);
      const payloadScreenings = this.reconcileWithLiveLocal(merged.screenings, this.state.screenings);

      // Directly write the merged result back to Google Drive
      const saveResult = await this.saveToCloudDirect({
        students: payloadStudents,
        screenings: payloadScreenings,
        workEmail: this.state.workEmail || merged.workEmail,
        emailAlertsEnabled: this.state.emailAlertsEnabled !== undefined ? this.state.emailAlertsEnabled : merged.emailAlertsEnabled,
        calendarSyncEnabled: this.state.calendarSyncEnabled !== undefined ? this.state.calendarSyncEnabled : merged.calendarSyncEnabled,
        teacherEmails: { ...(merged.teacherEmails || {}), ...(this.state.teacherEmails || {}) },
        reportCardDates: this.state.reportCardDates || merged.reportCardDates,
        deadlines: { ...(merged.deadlines || {}), ...(this.state.deadlines || {}) },
        holidays: (this.state.holidays && this.state.holidays.length > 0) ? this.state.holidays : (merged.holidays || DEFAULT_HOLIDAYS)
      }, false);

      const actualAllDataFileId = (saveResult && saveResult.allDataFid) || fileId;
      const actualFolderId = (saveResult && saveResult.folderId) || folderId;

      // Post-save reconciliation: reconcile AGAIN against live state in case user edited while writing Drive
      const finalStudents = this.reconcileWithLiveLocal(payloadStudents, this.state.students);
      const finalScreenings = this.reconcileWithLiveLocal(payloadScreenings, this.state.screenings);

      // If user performed fresh local edits while save was in-flight, ensure followup sync runs
      if (this._hasNewerEdits(finalStudents, payloadStudents) || this._hasNewerEdits(finalScreenings, payloadScreenings)) {
        this.pendingFollowupSync = true;
      }

      // No conflicts -> apply merged data and immediately update cloud
      this.updateState({
        allDataFileId: actualAllDataFileId,
        aegisFolderId: actualFolderId,
        students: finalStudents,
        screenings: finalScreenings,
        workEmail: this.state.workEmail || merged.workEmail,
        emailAlertsEnabled: this.state.emailAlertsEnabled !== undefined ? this.state.emailAlertsEnabled : merged.emailAlertsEnabled,
        calendarSyncEnabled: this.state.calendarSyncEnabled !== undefined ? this.state.calendarSyncEnabled : merged.calendarSyncEnabled,
        teacherEmails: { ...(merged.teacherEmails || {}), ...(this.state.teacherEmails || {}) },
        reportCardDates: this.state.reportCardDates || merged.reportCardDates,
        deadlines: { ...(merged.deadlines || {}), ...(this.state.deadlines || {}) },
        holidays: (this.state.holidays && this.state.holidays.length > 0) ? this.state.holidays : (merged.holidays || DEFAULT_HOLIDAYS),
        syncStatus: "synced",
        lastSyncedAt: nowIso,
        conflicts: [],
        mergedData: null,
        flashingGreen: true,
        pendingLocalSync: false,
        offlineEditsCount: 0,
        hasUndoBackup: stats.localAdded > 0 || stats.cloudAdded > 0 || stats.conflicted > 0
      });

      setTimeout(() => this.updateState({ flashingGreen: false }), 800);

      return { merged: { ...merged, students: finalStudents, screenings: finalScreenings }, conflicts: [], stats };
    } catch (err) {
      console.error(err);
      this.updateState({ syncStatus: "error", syncError: `Cloud Sync Failed: ${err.message}` });
      throw err;
    }
  }

  // Backwards compatibility alias: ALL sync operations route through smart 2-way merge
  async syncFromGoogleDrive() {
    return this.syncToCloud();
  }

  // Undo last sync action and restore pre-sync snapshot
  undoLastSync() {
    if (!this.lastSyncBackup) {
      this.updateState({ toastMessage: "No previous sync available to undo.", toastType: "info", hasUndoBackup: false });
      return;
    }

    const { students, screenings } = this.lastSyncBackup;
    this.lastSyncBackup = null;

    this.updateState({
      students: students || this.state.students,
      screenings: screenings || this.state.screenings,
      syncStatus: "synced",
      lastSyncedAt: new Date().toISOString(),
      toastMessage: "Sync undone: Local records restored to pre-sync state.",
      toastType: "info",
      hasUndoBackup: false,
      flashingGreen: true
    });

    setTimeout(() => this.updateState({ flashingGreen: false }), 800);
    this.triggerCloudSave();
  }

  // Debounced Auto-Save & Sync back to Google Drive (2-way merge)
  triggerCloudSave(delay = 400) {
    // If not logged in, increment offlineEditsCount and record state locally if allowed
    if (!this.isTokenValid()) {
      const newCount = (this.state.offlineEditsCount || 0) + 1;
      this.updateState({ offlineEditsCount: newCount });
      return;
    }

    this.updateState({ syncStatus: "saving" });

    if (this.debounceTimer) clearTimeout(this.debounceTimer);

    if (delay === 0) {
      this.debounceTimer = null;
      this.syncToCloud(true).catch(err => {
        console.error("Auto-sync save failed", err);
      });
      return;
    }

    this.debounceTimer = setTimeout(async () => {
      try {
        await this.syncToCloud(true);
      } catch (err) {
        console.error("Auto-sync save failed", err);
      }
    }, delay);
  }

  // Toggle Save Data to Browser (Offline Mode)
  toggleSaveToBrowser(enable) {
    this.updateState({ saveToBrowser: !!enable });
  }

  // Dismiss Offline Alert banner for the current session
  dismissOfflineAlert() {
    this.updateState({ dismissedOfflineAlert: true });
  }

  // ==========================================
  // Core Business Logic Actions
  // ==========================================

  // Add Active Student
  addStudent(student) {
    const updated = [
      ...this.state.students,
      {
        id: `active-${Date.now()}`,
        status: "Active",
        accommodations: [],
        progressReports: [],
        iepMeetingDate: "",
        iepInvitationSentDate: "",
        iepInvitationResponseReceived: false,
        iepTeacherChecklistSent: false,
        iepDataMiningCompleted: false,
        updatedAt: new Date().toISOString(),
        iepTransitionSurveyCompleted: false,
        iepDraftWrittenDate: "",
        iepDraftSentDate: "",
        iepFinalizedDate: "",
        iepAtAGlancePrinted: false,
        iepAtAGlanceSignaturesCompleted: false,
        iepPulseUploadCompleted: false,
        iepSharePointUploadCompleted: false,
        iepPwnWritten: false,
        iepFinalCopySentParent: false,
        iepPhysicalFileCompleted: false,
        augustSetupComplete: false,
        classroomTeacherEmail: student.classroomTeacherEmail || "",
        ...student
      }
    ];
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Bulk Add Active Students (from CSV import)
  addStudents(newStudents) {
      const initialized = newStudents.map((student, idx) => ({
        id: `active-${Date.now()}-${idx}`,
        status: "Active",
        accommodations: (student.accommodations || []).map(a => typeof a === 'string' ? { label: a, notes: [] } : a),
        progressReports: [],
        iepMeetingDate: student.iepMeetingDate || "",
        iepInvitationSentDate: "",
        iepInvitationResponseReceived: false,
        iepTeacherChecklistSent: false,
        iepDataMiningCompleted: false,
        iepTransitionSurveyCompleted: false,
        iepDraftWrittenDate: "",
        iepDraftSentDate: "",
        iepFinalizedDate: "",
        iepAtAGlancePrinted: false,
        iepAtAGlanceSignaturesCompleted: false,
        iepPulseUploadCompleted: false,
        iepSharePointUploadCompleted: false,
        iepPwnWritten: false,
        iepFinalCopySentParent: false,
        iepPhysicalFileCompleted: false,
        augustSetupComplete: false,
        classroomTeacherEmail: student.classroomTeacherEmail || "",
        updatedAt: new Date().toISOString(),
        ...student
      }));

    const updated = [...this.state.students, ...initialized];
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Edit Student details
  updateStudent(studentId, updatedFields) {
    const fieldsToUpdate = { ...updatedFields };
    
    // Mirror meeting dates
    if (fieldsToUpdate.iepMeetingDate !== undefined) {
      fieldsToUpdate.reevalMeetingDate = fieldsToUpdate.iepMeetingDate;
    } else if (fieldsToUpdate.reevalMeetingDate !== undefined) {
      fieldsToUpdate.iepMeetingDate = fieldsToUpdate.reevalMeetingDate;
    }

    // Mirror invitation sent dates
    if (fieldsToUpdate.iepInvitationSentDate !== undefined) {
      fieldsToUpdate.reevalInvitationSentDate = fieldsToUpdate.iepInvitationSentDate;
    } else if (fieldsToUpdate.reevalInvitationSentDate !== undefined) {
      fieldsToUpdate.iepInvitationSentDate = fieldsToUpdate.reevalInvitationSentDate;
    }

    // Auto-rollover IEP due date when finalized/completed if not explicitly set
    if (fieldsToUpdate.iepFinalizedDate && fieldsToUpdate.iepDueDate === undefined) {
      const student = this.state.students.find(s => s.id === studentId);
      if (student) {
        fieldsToUpdate.iepCompleted = true;
        if (!student.iepDueDate || student.iepDueDate <= fieldsToUpdate.iepFinalizedDate || getDaysRemaining(student.iepDueDate) <= 0) {
          fieldsToUpdate.iepDueDate = addDays(fieldsToUpdate.iepFinalizedDate, 365);
        }
      }
    } else if (fieldsToUpdate.iepCompleted === true && fieldsToUpdate.iepDueDate === undefined) {
      const student = this.state.students.find(s => s.id === studentId);
      if (student) {
        const finalizeDate = fieldsToUpdate.iepFinalizedDate || student.iepFinalizedDate || student.iepMeetingDate || getTodayISO();
        fieldsToUpdate.iepFinalizedDate = finalizeDate;
        if (!student.iepDueDate || student.iepDueDate <= finalizeDate || getDaysRemaining(student.iepDueDate) <= 0) {
          fieldsToUpdate.iepDueDate = addDays(finalizeDate, 365);
        }
      }
    }

    const updated = this.state.students.map(s => {
      if (s.id === studentId) {
        return { ...s, ...fieldsToUpdate, updatedAt: new Date().toISOString() };
      }
      return s;
    });
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Complete IEP for current cycle & calendar next annual review
  completeIep(studentId, options = {}) {
    const student = this.state.students.find(s => s.id === studentId);
    if (!student) return;

    const finalizedDate = options.finalizedDate || student.iepFinalizedDate || student.iepMeetingDate || getTodayISO();
    const nextDueDate = options.nextDueDate || addDays(finalizedDate, 365);

    const updates = {
      iepCompleted: true,
      iepFinalizedDate: finalizedDate,
      iepDueDate: nextDueDate,
      iepDraftWrittenDate: student.iepDraftWrittenDate || finalizedDate,
      iepDraftSentDate: student.iepDraftSentDate || finalizedDate,
      ...(options.additionalFields || {})
    };

    this.updateStudent(studentId, updates);
  }

  // Remove student from Active List (soft delete tombstone)
  removeStudent(studentId) {
    const now = new Date().toISOString();
    const updated = this.state.students.map(s => {
      if (s.id === studentId) {
        return { ...s, deleted: true, deletedAt: now, updatedAt: now, status: "Inactive" };
      }
      return s;
    });
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Bulk update student details
  bulkUpdateStudents(studentIds, updatedFields) {
    const now = new Date().toISOString();
    const updated = this.state.students.map(s => {
      if (studentIds.includes(s.id)) {
        return { ...s, ...updatedFields, updatedAt: now };
      }
      return s;
    });
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Bulk remove students from active list (soft delete tombstone)
  bulkDeleteStudents(studentIds) {
    const now = new Date().toISOString();
    const updated = this.state.students.map(s => {
      if (studentIds.includes(s.id)) {
        return { ...s, deleted: true, deletedAt: now, updatedAt: now, status: "Inactive" };
      }
      return s;
    });
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Bulk promote students to next grade (6th -> 7th -> 8th -> Inactive)
  bulkPromoteStudents(studentIds) {
    const now = new Date().toISOString();
    const updated = this.state.students.map(s => {
      if (studentIds.includes(s.id)) {
        let nextGrade = s.grade;
        let nextStatus = s.status;
        if (s.grade === "6th") {
          nextGrade = "7th";
        } else if (s.grade === "7th") {
          nextGrade = "8th";
        } else if (s.grade === "8th") {
          nextStatus = "Inactive"; // Graduated middle school
        }
        return { ...s, grade: nextGrade, status: nextStatus, updatedAt: now };
      }
      return s;
    });
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Add Student to Screening Center
  addScreening(candidate) {
    const updated = [
      ...this.state.screenings,
      {
        id: `screen-${Date.now()}`,
        status: "Quick Survey",
        referralDate: getTodayISO(),
        surveyPriorTestingCheck: false,
        surveyEslCheck: false,
        surveyDcsCheck: false,
        quickSurveyCompleted: false,
        parentPaperworkSentDate: "",
        consentReceivedDate: "",
        academicCheckCompleted: false,
        academicInstrument: "T-VAAS",
        academicScore: "",
        creativityCheckCompleted: false,
        creativityInstrument: "TN TOL",
        creativityScore: "",
        teacherChecklistSigned: false,
        teacherChecklistSentDate: "",
        informedConsentCompleted: false,
        permissionToEmailReceived: false,
        permissionToTestSentDate: "",
        permissionToTestReceivedDate: "",
        psychologistHandoffDate: "",
        psychResultsReceived: false,
        psychIqScore: "",
        psychPoints: 0,
        meetingDate: "",
        meetingInvitationSentDate: "",
        meetingNoticeWaived: false,
        discontinuationPWNMailDate: false,
        discontinuationCumeFileDate: false,
        nudgeSent: false,
        classroomTeacherEmail: candidate.classroomTeacherEmail || "",
        updatedAt: new Date().toISOString(),
        matrix: {
          cognition: { instrument: "", score: "", points: 0 },
          performance: { instrument: "", score: "", points: 0 },
          creativity: { instrument: "", score: "", points: 0 }
        },
        ...candidate
      }
    ];
    this.updateState({ screenings: updated });
    this.triggerCloudSave();
  }

  // Edit Screening Profile
  updateScreening(screeningId, updatedFields) {
    const updated = this.state.screenings.map(s => {
      if (s.id === screeningId) {
        return { ...s, ...updatedFields, updatedAt: new Date().toISOString() };
      }
      return s;
    });
    this.updateState({ screenings: updated });
    this.triggerCloudSave();
  }

  // Remove screening entirely (archived tombstone)
  removeScreening(screeningId) {
    const now = new Date().toISOString();
    const updated = this.state.screenings.map(s => {
      if (s.id === screeningId) {
        return { ...s, deleted: true, deletedAt: now, updatedAt: now, status: "Archived" };
      }
      return s;
    });
    this.updateState({ screenings: updated });
    this.triggerCloudSave();
  }

  // Screen to Placement Transition (Liam qualifies!)
  placeStudent(screeningId, initialAccommodations = []) {
    const screening = this.state.screenings.find(s => s.id === screeningId);
    if (!screening) return;

    const now = new Date().toISOString();
    // 1. Remove from screening list (tombstone)
    const updatedScreenings = this.state.screenings.map(s => {
      if (s.id === screeningId) {
        return { ...s, deleted: true, deletedAt: now, updatedAt: now, status: "Placed" };
      }
      return s;
    });

    // 2. Add to active students list
    const newStudent = {
      id: `active-${Date.now()}`,
      name: screening.name,
      grade: screening.grade,
      school: screening.school,
      classroomTeacher: screening.classroomTeacher,
      classroomTeacherEmail: screening.classroomTeacherEmail || "",
      status: "Active",
      iepDueDate: addDays(getTodayISO(), 30), // Initial IEP due within 30 days of placement!
      reevalDueDate: addDays(getTodayISO(), 3 * 365), // 3 years later
      accommodations: (initialAccommodations || []).map(a => typeof a === 'string' ? { label: a, notes: [] } : a),
      selNeeds: {
        type: "Asynchronous Development",
        details: "Undergoing initial placement assessment. Identify core overexcitabilities.",
        strategies: ["Dynamic interest-based pacing"],
        logs: [{ date: getTodayISO(), note: "Placement finalized from evaluation grid." }]
      },
      progressReports: [],
      iepMeetingDate: "",
      iepInvitationSentDate: "",
      iepInvitationResponseReceived: false,
      iepTeacherChecklistSent: false,
      iepDataMiningCompleted: false,
      iepTransitionSurveyCompleted: false,
      iepDraftWrittenDate: "",
      iepDraftSentDate: "",
      iepFinalizedDate: "",
      iepAtAGlancePrinted: false,
      iepAtAGlanceSignaturesCompleted: false,
      iepPulseUploadCompleted: false,
      iepSharePointUploadCompleted: false,
      iepPwnWritten: false,
      iepFinalCopySentParent: false,
      iepPhysicalFileCompleted: false,
      augustSetupComplete: false,
      updatedAt: new Date().toISOString()
    };

    this.updateState({
      screenings: updatedScreenings,
      students: [...this.state.students, newStudent]
    });
    this.triggerCloudSave();
  }

  // Log an SEL note/observation
  addSelLog(studentId, noteStr) {
    const updated = this.state.students.map(s => {
      if (s.id === studentId) {
        const logs = s.selNeeds ? [...(s.selNeeds.logs || [])] : [];
        logs.unshift({
          date: getTodayISO(),
          note: noteStr
        });
        return {
          ...s,
          selNeeds: {
            ...s.selNeeds,
            logs
          },
          updatedAt: new Date().toISOString()
        };
      }
      return s;
    });
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Create or Update Quarterly Progress Report
  saveProgressReport(studentId, report) {
    const updated = this.state.students.map(s => {
      if (s.id === studentId) {
        const reports = [...(s.progressReports || [])];
        const existingIdx = reports.findIndex(r => r.quarter === report.quarter);
        
        if (existingIdx >= 0) {
          reports[existingIdx] = report;
        } else {
          reports.unshift(report);
        }
        
        return {
          ...s,
          progressReports: reports,
          updatedAt: new Date().toISOString()
        };
      }
      return s;
    });
    this.updateState({ students: updated });
    this.triggerCloudSave();
  }

  // Send HTML weekly email summary via the Google Gmail API
  async sendWeeklyEmail(weekOffset = 0) {
    if (!this.isTokenValid()) {
      alert("Please connect your Google Account first using settings.");
      return;
    }

    this.updateState({ syncStatus: "saving" });

    try {
      // 1. Calculate matching timelines in the target week (identical to Dashboard layout)
      const activeTimelines = this.state.students.flatMap(s => calculateTimelines(s, false).map(t => ({ ...t, studentName: s.name, type: "Active" })));
      const screeningTimelines = this.state.screenings.flatMap(s => calculateTimelines(s, true).map(t => ({ ...t, studentName: s.name, type: "Screening" })));
      const rawTimelines = [...activeTimelines, ...screeningTimelines];
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const currentDay = today.getDay();
      
      const startOfWeek = new Date(today);
      const distToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      startOfWeek.setDate(startOfWeek.getDate() + distToMonday + (weekOffset * 7));
      
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(endOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      const dueThisWeek = rawTimelines.filter(t => {
        if (t.daysRemaining < 0) return weekOffset === 0; // only include overdue in current week summary
        if (!t.dueDate) return false;
        
        const dueDateObj = new Date(t.dueDate + "T12:00:00");
        dueDateObj.setHours(0, 0, 0, 0);
        
        return dueDateObj >= startOfWeek && dueDateObj <= endOfWeek;
      });

      const weekLabel = weekOffset === 1 ? "Next Week" : "Current Week";

      // 2. Build email body HTML summary
      let htmlBody = `
        <div style="font-family: sans-serif; color: #334155; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; background-color: #ffffff;">
          <div style="text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 16px; margin-bottom: 20px;">
            <h1 style="color: #0f172a; margin: 0; font-size: 22px;">Aegis ${weekLabel} Due Summary</h1>
            <p style="color: #64748b; margin: 4px 0 0; font-size: 13px;">Blackman Middle School Gifted Facilitation Mandates</p>
          </div>
          
          <p style="font-size: 14px; color: #475569; margin-bottom: 20px;">Hi Ariel, here is your consolidated summary of special education timelines and signatures due for ${weekOffset === 1 ? "the upcoming calendar week" : "the current calendar week"}:</p>
      `;

      if (dueThisWeek.length === 0) {
        htmlBody += `
          <div style="text-align: center; padding: 30px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; color: #15803d; font-weight: 600; font-size: 14px;">
            🎉 All Clear! No timelines due or overdue for this calendar week.
          </div>
        `;
      } else {
        dueThisWeek.forEach(t => {
          const color = t.status === "overdue" ? "#f43f5e" : t.status === "warning" ? "#d97706" : "#10b981";
          const bg = t.status === "overdue" ? "#fff1f2" : t.status === "warning" ? "#fef3c7" : "#ecfdf5";
          const border = t.status === "overdue" ? "#fecdd3" : t.status === "warning" ? "#fde68a" : "#a7f3d0";
          
          htmlBody += `
            <div style="padding: 16px; border-radius: 8px; border: 1px solid ${border}; border-left: 5px solid ${color}; background-color: ${bg}; margin-bottom: 12px; font-size: 13px;">
              <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 6px;">
                <span style="color: #0f172a; font-size: 14px;">${t.studentName}</span>
                <span style="color: ${color}; font-size: 12px; text-transform: uppercase;">
                  ${t.daysRemaining === null ? "PENDING" : t.daysRemaining < 0 ? `${Math.abs(t.daysRemaining)} Days Overdue` : t.daysRemaining === 0 ? "Due Today" : `${t.daysRemaining} Days Left`}
                </span>
              </div>
              <div style="font-weight: 700; margin-bottom: 4px; color: #334155;">[${t.type}] ${t.label}</div>
              <div style="color: #64748b; font-size: 12px; margin-bottom: 8px; line-height: 1.4;">${t.desc}</div>
              <div style="font-size: 11px; color: #475569;">Due Date: <strong>${t.dueDate || "N/A"}</strong></div>
            </div>
          `;
        });
      }

      htmlBody += `
          <div style="margin-top: 30px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center;">
            This email was sent from your personal Gmail account to your work inbox using the Google Gmail API integration in Aegis.
          </div>
        </div>
      `;

      // 3. Construct RFC 822 MIME message
      const to = this.state.workEmail || "ariel.facilitator@rcschools.net";
      const subject = `[Aegis Weekly Checklist] ${dueThisWeek.length} timelines due or overdue`;
      
      const emailContent = [
        `To: ${to}`,
        'Content-Type: text/html; charset=utf-8',
        'MIME-Version: 1.0',
        `Subject: ${subject}`,
        '',
        htmlBody
      ].join('\r\n');

      // Base64url encode securely
      const encodedEmail = btoa(unescape(encodeURIComponent(emailContent)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      // 4. Send email via Google Gmail API
      const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.state.accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          raw: encodedEmail
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Google API Error: ${response.status} - ${errText}`);
      }

      this.updateState({ syncStatus: "synced", flashingGreen: true });
      setTimeout(() => this.updateState({ flashingGreen: false }), 800);
      alert(`Weekly timeline summary email successfully sent to ${to}!`);
    } catch (err) {
      console.error(err);
      this.updateState({ syncStatus: "error", syncError: `Email send failed: ${err.message}` });
      alert(`Gmail API failed to send: ${err.message}. Make sure you authorized the 'gmail.send' permission when connecting your Google Drive.`);
    }
  }
}

export const store = new StudentStore();
export default store;

/**
 * Compute differences between local and cloud records to highlight what changed
 */
export function getDifferences(local = {}, cloud = {}, type = "students") {
  const diffs = [];

  if (type === "students") {
    // 1. Grade
    if (local.grade !== cloud.grade) {
      diffs.push({
        field: "Grade",
        key: "grade",
        local: local.grade || "None",
        cloud: cloud.grade || "None"
      });
    }

    // 2. Classroom Teacher
    if (local.classroomTeacher !== cloud.classroomTeacher) {
      diffs.push({
        field: "Teacher",
        key: "classroomTeacher",
        local: local.classroomTeacher || "Unassigned",
        cloud: cloud.classroomTeacher || "Unassigned"
      });
    }

    // 3. IEP Due Date
    const localIep = local.iepDueDate || local.iepReviewDate;
    const cloudIep = cloud.iepDueDate || cloud.iepReviewDate;
    if (localIep !== cloudIep) {
      diffs.push({
        field: "IEP Due Date",
        key: "iepDueDate",
        local: localIep || "None",
        cloud: cloudIep || "None"
      });
    }

    // 4. Status
    if (local.status !== cloud.status) {
      diffs.push({
        field: "Status",
        key: "status",
        local: local.status || "Active",
        cloud: cloud.status || "Active"
      });
    }

    // 5. Accommodations
    const localAccoms = (local.accommodations || []).filter(a => !a.deleted);
    const cloudAccoms = (cloud.accommodations || []).filter(a => !a.deleted);
    const localLabels = localAccoms.map(a => (typeof a === "string" ? a : a.label)).sort();
    const cloudLabels = cloudAccoms.map(a => (typeof a === "string" ? a : a.label)).sort();

    const localNotesCount = localAccoms.reduce((acc, a) => acc + (a.notes?.length || 0), 0);
    const cloudNotesCount = cloudAccoms.reduce((acc, a) => acc + (a.notes?.length || 0), 0);

    if (JSON.stringify(localLabels) !== JSON.stringify(cloudLabels)) {
      diffs.push({
        field: "Accommodations",
        key: "accommodations",
        local: `${localAccoms.length} item(s)`,
        cloud: `${cloudAccoms.length} item(s)`
      });
    } else if (localNotesCount !== cloudNotesCount) {
      diffs.push({
        field: "Observation Notes",
        key: "notes",
        local: `${localNotesCount} note(s)`,
        cloud: `${cloudNotesCount} note(s)`
      });
    }

    // 6. IEP Meeting Prep / Checklist
    const localMining = !!local.iepDataMiningCompleted;
    const cloudMining = !!cloud.iepDataMiningCompleted;
    if (localMining !== cloudMining) {
      diffs.push({
        field: "Data Mining",
        key: "iepDataMiningCompleted",
        local: localMining ? "Completed" : "Pending",
        cloud: cloudMining ? "Completed" : "Pending"
      });
    }

    const localSurvey = !!local.iepTransitionSurveyCompleted;
    const cloudSurvey = !!cloud.iepTransitionSurveyCompleted;
    if (localSurvey !== cloudSurvey) {
      diffs.push({
        field: "Transition Survey",
        key: "iepTransitionSurveyCompleted",
        local: localSurvey ? "Completed" : "Pending",
        cloud: cloudSurvey ? "Completed" : "Pending"
      });
    }

    // 7. Progress Reports
    const localPR = (local.progressReports || []).length;
    const cloudPR = (cloud.progressReports || []).length;
    if (localPR !== cloudPR) {
      diffs.push({
        field: "Progress Reports",
        key: "progressReports",
        local: `${localPR} logged`,
        cloud: `${cloudPR} logged`
      });
    }
  } else if (type === "screenings") {
    // 1. Status
    if (local.status !== cloud.status) {
      diffs.push({
        field: "Phase / Status",
        key: "status",
        local: local.status || "Referred",
        cloud: cloud.status || "Referred"
      });
    }

    // 2. Grade
    if (local.grade !== cloud.grade) {
      diffs.push({
        field: "Grade",
        key: "grade",
        local: local.grade || "None",
        cloud: cloud.grade || "None"
      });
    }

    // 3. Teacher
    if (local.classroomTeacher !== cloud.classroomTeacher) {
      diffs.push({
        field: "Teacher",
        key: "classroomTeacher",
        local: local.classroomTeacher || "Unassigned",
        cloud: cloud.classroomTeacher || "Unassigned"
      });
    }

    // 4. Evaluation deadline
    if (local.evaluationDueDate !== cloud.evaluationDueDate) {
      diffs.push({
        field: "Eval Due Date",
        key: "evaluationDueDate",
        local: local.evaluationDueDate || "None",
        cloud: cloud.evaluationDueDate || "None"
      });
    }
  }

  // Fallback if content was marked conflicted but high-level keys are subtle
  if (diffs.length === 0) {
    diffs.push({
      field: "Data Record",
      key: "general",
      local: "Updated details / notes",
      cloud: "Legacy cloud values"
    });
  }

  return diffs;
}

/**
 * Normalizes various date string formats (DD/MM/YYYY, DD/MM/YY, MM/DD/YYYY, MM/DD/YY, YYYY/MM/DD, etc.)
 * into standardized ISO YYYY-MM-DD format.
 */
export function normalizeToISODate(rawDate) {
  if (!rawDate) return "";
  const str = rawDate.toString().trim();
  if (!str || str.toUpperCase() === "TBD" || str.toUpperCase() === "N/A" || str === "-") {
    return "";
  }

  // 1. Already ISO format: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // 2. Formats with slashes/dashes: DD/MM/YYYY, DD/MM/YY, MM/DD/YYYY, MM/DD/YY
  const slashMatch = str.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})$/);
  if (slashMatch) {
    let p1 = parseInt(slashMatch[1], 10);
    let p2 = parseInt(slashMatch[2], 10);
    let y = parseInt(slashMatch[3], 10);

    // Expand 2-digit year (e.g., 27 -> 2027, 98 -> 1998)
    if (y < 100) {
      y = y < 50 ? 2000 + y : 1900 + y;
    }

    let month, day;

    if (p1 > 12 && p2 <= 12) {
      // p1 is definitely Day (> 12) e.g., 25/05/2027 or 25/05/27
      day = p1;
      month = p2;
    } else if (p2 > 12 && p1 <= 12) {
      // p2 is definitely Day (> 12) e.g., 05/25/2027 or 05/25/27
      month = p1;
      day = p2;
    } else if (p1 <= 12 && p2 <= 12) {
      // Both <= 12 (e.g. 15/05 isn't here, but 04/06 is):
      // Support DD/MM/YYYY and DD/MM/YY as requested
      day = p1;
      month = p2;
    } else {
      return "";
    }

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // 3. Fallback: standard Date parsing (e.g., "May 15, 2027", "15 May 2027")
  const parsedTimestamp = Date.parse(str);
  if (!isNaN(parsedTimestamp)) {
    const d = new Date(parsedTimestamp);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    if (year >= 1990 && year <= 2100) {
      return `${year}-${month}-${day}`;
    }
  }

  return "";
}

