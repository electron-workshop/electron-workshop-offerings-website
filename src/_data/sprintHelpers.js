const fs = require("fs");
const path = require("path");
const sprintsData = require("./sprints.json");

const NOTES_DIR = path.join(__dirname, "..", "initiatives", "sprints", "notes");

function localISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function nextSundays(n, fromDate) {
  const sundays = [];
  const d = new Date(fromDate);
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay(); // 0 = Sunday
  if (dow !== 0) d.setDate(d.getDate() + (7 - dow));
  for (let i = 0; i < n; i++) {
    sundays.push(localISO(d));
    d.setDate(d.getDate() + 7);
  }
  return sundays;
}

module.exports = function () {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { defaults, venues, items, rounds = [], activities = [] } = sprintsData;

  // Round logic — a round with no endDate is treated as ongoing
  const currentRound = rounds.find((r) => {
    const start = new Date(r.startDate + "T00:00:00");
    const end = r.endDate ? new Date(r.endDate + "T00:00:00") : null;
    return today >= start && (!end || today <= end);
  }) ?? null;

  // Sprint arc logic — arcs can be absent (between rounds)
  const sprints = items.map((s) => ({ ...s }));

  const current = sprints.find((s) => {
    const start = new Date(s.startDate + "T00:00:00");
    const end   = new Date(s.endDate   + "T00:00:00");
    return today >= start && today <= end;
  }) ?? null;

  // Weekly check-ins run every Sunday while a round is on, so the page only names
  // the next few and says the rest continues. Each one carries its activity, if any.
  const withActivity = (date) => ({
    date,
    activity: activities.find((a) => a.date === date) ?? null,
  });
  // Check-ins only fall inside a round: after the last round ends (or between
  // rounds) the page shows the break instead of more Sundays.
  const inRound = (date) =>
    rounds.length === 0 ||
    rounds.some((r) => date >= r.startDate && (!r.endDate || date <= r.endDate));
  const lastRound = rounds[rounds.length - 1];
  const seasonEnd = lastRound?.endDate ?? null;
  const checkins = nextSundays(26, today)
    .filter(inRound)
    .slice(0, 3)
    .map((date) => ({ ...withActivity(date), year: date.slice(0, 4), isLast: date === seasonEnd }));
  const [nextCheckin = null, ...laterCheckins] = checkins;

  // True when the last round ends among the Sundays listed: no "every Sunday
  // after that" line, and the break note shows instead.
  const seasonEndsInView = checkins.some((c) => c.isLast);

  // Round history: every round that has started, with the sprint arcs that ran in
  // it and one entry per Sunday held so far. A Sunday links to its notes once
  // src/initiatives/sprints/notes/<date>.md exists.
  const todayISO = localISO(today);
  const hasNote = (date) => fs.existsSync(path.join(NOTES_DIR, `${date}.md`));
  const history = rounds
    .filter((r) => r.startDate <= todayISO)
    .map((r, i) => {
      const next = rounds[rounds.indexOf(r) + 1];
      const lastDay = r.endDate && r.endDate < todayISO ? r.endDate : todayISO;
      const skipped = r.skipped ?? [];
      const sundays = [];
      for (const date of nextSundays(60, new Date(r.startDate + "T00:00:00"))) {
        if (date > lastDay) break;
        if (skipped.includes(date)) continue;
        sundays.push({ date, note: hasNote(date) ? `/initiatives/sprints/notes/${date}/` : null });
      }
      // An arc belongs to the round it started in; arcs before the first round
      // (Sprint 0, the planning arc) go with the first.
      const arcs = items.filter(
        (s) => (i === 0 || s.startDate >= r.startDate) && (!next || s.startDate < next.startDate)
      );
      return {
        ...r,
        id: r.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        isCurrent: r === currentRound,
        sundays,
        arcs,
      };
    });

  return {
    defaults,
    history,
    seasonEndsInView,
    venues,
    nextCheckin,
    laterCheckins,
    currentRound,
    current,
  };
};
