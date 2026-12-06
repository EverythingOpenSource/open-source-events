#!/usr/bin/env node
/**
 * build-events-json.mjs
 *
 * Turns the event lists in this repo's markdown files into one JSON file
 * that the website (website/index.html) reads.
 *
 *   node scripts/build-events-json.mjs            -> writes website/events.json
 *   node scripts/build-events-json.mjs --check    -> also lists entries it could not date
 *
 * Sources:
 *   - 20XXevents.md   one file per past/current year (year taken from the file name)
 *   - README.md       the upcoming year (year taken from the "to attend in 20XX" heading)
 *
 * Each event in the markdown looks like this (spacing varies a lot, so the
 * parser is deliberately forgiving):
 *
 *   - [FOSDEM 2027](https://fosdem.org/2027/)
 *     > Date: 30th - 31st January, 2027 || Mode: In-person || Location: Brussels, Belgium.
 *
 * No dependencies: only Node's standard library (Node 18+).
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_FILE = join(ROOT, "website", "events.json");
const CHECK = process.argv.includes("--check");

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/** "Sept" / "sep" / "September" -> 0-based month index, or -1. */
function monthIndex(word) {
  const w = word.toLowerCase();
  if (w.length < 3) return -1;
  return MONTHS.findIndex((m) => m.startsWith(w.slice(0, 3)) && m.startsWith(w.replace(/\.$/, "")));
}

/** Format a date as YYYY-MM-DD without any time-zone shifting. */
function iso(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** True when day exists in that month (rejects e.g. 31 June). */
function validDay(year, month, day) {
  return day >= 1 && day <= new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/**
 * Work out start and end dates from free text such as
 *   "30th - 31st January, 2027", "31st January - 1st February",
 *   "October 16-20, 2023", "12 March – 13 March, 2027", "TBD November".
 * `sectionMonth` is the month heading the event sits under, used when the
 * text names no month. Returns { start, end } as ISO strings, or nulls.
 */
function parseDates(text, year, sectionMonth) {
  // Walk through the text collecting day numbers and month names in order.
  const tokens = [];
  // \b on both sides so a year such as "2027" is not read as day "27".
  const re = /\b(\d{1,2})(?:st|nd|rd|th)?\b|([A-Za-z]{3,}\.?)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1]) tokens.push({ day: Number(m[1]) });
    else {
      const idx = monthIndex(m[2]);
      if (idx >= 0) tokens.push({ month: idx });
    }
  }

  // Attach each day to a month. Usual style is "day month"; some entries use
  // "month day" ("October 16-20"), detected by a month coming before any day.
  const monthFirst = tokens.length && tokens[0].month !== undefined;
  const dated = [];
  let pendingDays = [];
  let currentMonth = null;
  for (const t of tokens) {
    if (t.month !== undefined) {
      if (monthFirst) currentMonth = t.month;
      else {
        pendingDays.forEach((d) => dated.push({ day: d, month: t.month }));
        pendingDays = [];
        currentMonth = t.month;
      }
    } else if (monthFirst) {
      dated.push({ day: t.day, month: currentMonth });
    } else {
      pendingDays.push(t.day);
    }
  }
  // Trailing days with no month after them ("15th - 17th"): use the last
  // month seen, else the section heading's month.
  pendingDays.forEach((d) => dated.push({ day: d, month: currentMonth ?? sectionMonth }));

  const valid = dated.filter((d) => d.month !== null && validDay(year, d.month, d.day));
  if (!valid.length) return { start: null, end: null };

  const first = valid[0];
  const last = valid[valid.length - 1];
  // A range that runs past New Year ("28th December - 2nd January").
  const endYear = last.month < first.month ? year + 1 : year;
  return { start: iso(year, first.month, first.day), end: iso(endYear, last.month, last.day) };
}

/** Collapse the many ways the lists spell the mode into four values. */
function normaliseMode(raw) {
  const s = (raw || "").toLowerCase();
  const inPerson = /in[\s-]?person|offline/.test(s);
  const online = /virtual|online|remote/.test(s);
  if (s.includes("hybrid") || (inPerson && online)) return "Hybrid";
  if (online) return "Online";
  if (inPerson) return "In-person";
  return "TBA";
}

/** Strip markdown leftovers and trailing full stops from a field. */
function clean(value) {
  return (value || "").replace(/\s+/g, " ").replace(/^[\s:]+|[\s.]+$/g, "").trim();
}

/** Parse one markdown file into event objects. */
function parseFile(file, year) {
  const lines = readFileSync(join(ROOT, file), "utf8").split(/\r?\n/);
  const events = [];
  let sectionMonth = null;
  let current = null; // event waiting for its "> Date: ..." line

  for (const line of lines) {
    // Month headings: <summary><h2> January :sparkles: </h2></summary>
    const heading = line.match(/<h2>\s*([A-Za-z]+)/);
    if (heading) {
      const idx = monthIndex(heading[1]);
      sectionMonth = idx >= 0 ? idx : null; // e.g. "Subscribe to the Calendar" resets it
      current = null;
      continue;
    }
    if (sectionMonth === null) continue;

    // Event line: - [Name](https://url)
    const link = line.match(/^\s*[-*]\s*\[(.+?)\]\((\S+?)\)/);
    if (link) {
      current = { name: clean(link[1]), url: link[2], year, sectionMonth, details: "" };
      events.push(current);
      continue;
    }

    // Details line(s) under it: > Date: ... || Mode: ... || Location: ...
    if (current && /^\s*>/.test(line)) current.details += " " + line.replace(/^\s*>/, "");
  }

  return events.map(({ name, url, year, sectionMonth, details }) => {
    // Split "Date: x || Mode: y || Location: z" into fields. Entries missing a
    // "Location:" label still have the place as their last part.
    const fields = {};
    const extra = [];
    for (const part of details.split("||")) {
      const kv = part.match(/^\s*([A-Za-z]+)\s*:\s*(.*)$/);
      if (kv && /^(date|mode|locations?)$/i.test(kv[1])) fields[kv[1].toLowerCase().replace(/s$/, "")] = kv[2];
      else if (clean(part)) extra.push(part);
    }
    const dateText = clean(fields.date);
    const { start, end } = parseDates(dateText, year, sectionMonth);
    const modeRaw = clean(fields.mode);
    const mode = normaliseMode(modeRaw);
    let location = clean(fields.location || extra.join(", "));
    if (!location && mode === "Online") location = "Online";

    return {
      name,
      url,
      year,
      month: MONTHS[sectionMonth][0].toUpperCase() + MONTHS[sectionMonth].slice(1),
      dateText: dateText || "To be announced",
      start, // YYYY-MM-DD or null when the date is not known yet
      end,
      mode,
      modeText: modeRaw,
      location: location || "To be announced",
      source: file,
    };
  });
}

// ---- Find the source files --------------------------------------------------

const sources = [];
for (const file of readdirSync(ROOT)) {
  const y = file.match(/^(\d{4})events\.md$/);
  if (y) sources.push({ file, year: Number(y[1]) });
}
const readme = readFileSync(join(ROOT, "README.md"), "utf8");
const readmeYear = readme.match(/to attend in (\d{4})/i);
if (readmeYear && !sources.some((s) => s.year === Number(readmeYear[1]))) {
  sources.push({ file: "README.md", year: Number(readmeYear[1]) });
}

// ---- Parse, sort, write -----------------------------------------------------

const events = sources
  .flatMap(({ file, year }) => parseFile(file, year))
  // Sort by date; undated events go to the end of their month.
  .sort((a, b) =>
    a.year - b.year ||
    MONTHS.indexOf(a.month.toLowerCase()) - MONTHS.indexOf(b.month.toLowerCase()) ||
    (a.start ?? "9999").localeCompare(b.start ?? "9999") ||
    a.name.localeCompare(b.name),
  );

mkdirSync(dirname(OUT_FILE), { recursive: true });
writeFileSync(
  OUT_FILE,
  JSON.stringify({ generatedAt: new Date().toISOString(), count: events.length, events }, null, 2) + "\n",
);

const byYear = events.reduce((acc, e) => ((acc[e.year] = (acc[e.year] || 0) + 1), acc), {});
console.log(`Wrote ${events.length} events to website/events.json`, byYear);

if (CHECK) {
  const undated = events.filter((e) => !e.start);
  console.log(`\n${undated.length} events without a usable date:`);
  undated.forEach((e) => console.log(`  ${e.year} ${e.month}: ${e.name}  [${e.dateText}]`));
}
