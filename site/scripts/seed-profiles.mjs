// Run from the site folder:  node scripts/seed-profiles.mjs data/profiles-up.json
// Fills in the basic profile (headquarters, area, population, overview) of districts that have none yet.
// Districts that already have an overview are never changed. Nothing is deleted.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    let buf = "";
    process.stdout.write(question);
    stdin.setRawMode?.(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(buf);
        }
        if (ch === "\u0003") process.exit(1);
        if (ch === "\u007f") buf = buf.slice(0, -1);
        else {
          buf += ch;
          if (!hidden) process.stdout.write(ch);
        }
      }
    };
    stdin.on("data", onData);
  });
}

const fail = (msg, err) => {
  console.error(`\n${msg}`, err ? `\n  -> ${err.message}` : "");
  process.exit(1);
};
const ok = (res, msg) => {
  if (res.error) fail(msg, res.error);
  return res.data;
};

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const email = (await ask("Admin email: ")).trim();
const password = await ask("Password (hidden): ", true);
const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
if (authErr) fail("Login failed.", authErr);

const file = process.argv[2];
if (!file) fail("Tell me which file to use, for example: node scripts/seed-profiles.mjs data/profiles-up.json");
const pack = JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const today = new Date().toISOString().slice(0, 10);

const country = ok(await supabase.from("countries").select("id").eq("iso2", "IN").single(), "India not found.");
const state = ok(
  await supabase.from("states").select("id").eq("country_id", country.id).eq("slug", pack.state_slug).single(),
  `State ${pack.state_slug} not found.`
);
const existing = ok(await supabase.from("districts").select("id,slug,overview").eq("state_id", state.id), "Reading districts failed.");
const bySlug = new Map(existing.map((r) => [r.slug, r]));
const todo = [];
const skipped = [];
const missing = [];
for (const d of pack.districts) {
  const row = bySlug.get(d.slug);
  if (!row) missing.push(d.slug);
  else if (row.overview && String(row.overview).trim()) skipped.push(d.slug);
  else todo.push({ d, id: row.id });
}
console.log(`\nDistricts in the file: ${pack.districts.length}`);
console.log(`  will be filled in:           ${todo.length}`);
console.log(`  skipped (already have text): ${skipped.length}${skipped.length ? " (" + skipped.join(", ") + ")" : ""}`);
if (missing.length) console.log(`  not found in the database:   ${missing.length} (${missing.join(", ")})`);
if (!todo.length) { console.log("Nothing to do."); process.exit(0); }
await ask("\nPress Enter to continue (or Ctrl+C to cancel): ");

const ids = todo.map((t) => t.id);
const haveSources = ok(
  await supabase.from("source_references").select("entity_id,url").eq("entity_type", "district").in("entity_id", ids),
  "Reading sources failed."
);
const haveKey = new Set(haveSources.map((s) => `${s.entity_id}|${s.url}`));

let done = 0;
for (const { d, id } of todo) {
  ok(
    await supabase.from("districts").update({
      headquarters: d.headquarters, area_km2: d.area_km2 ?? null, population: d.population ?? null,
      census_year: d.census_year ?? null, overview: d.overview,
    }).eq("id", id),
    `Updating ${d.slug} failed.`
  );
  const rows = [];
  for (const k of d.src) {
    const s = pack.sources[k];
    if (!haveKey.has(`${id}|${s.url}`)) rows.push({ entity_type: "district", entity_id: id, title: s.title, publisher: s.publisher, url: s.url, accessed_on: today, published: true });
  }
  if (rows.length) ok(await supabase.from("source_references").insert(rows), `Saving sources for ${d.slug} failed.`);
  done++;
  if (done % 10 === 0) console.log(`  ...${done} of ${todo.length}`);
}
console.log(`\nDone. ${done} districts filled in.`);
process.exit(0);
