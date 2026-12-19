// Run from the site folder:  node scripts/seed-world-states.mjs
// Logs in as an admin, adds any missing countries, then adds the states/provinces of every country (India is skipped).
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

const countries = JSON.parse(readFileSync(new URL("../data/world-countries.json", import.meta.url), "utf8"));
const statesByIso = JSON.parse(readFileSync(new URL("../data/world-states.json", import.meta.url), "utf8"));
const stateTotal = Object.values(statesByIso).reduce((n, v) => n + v.length, 0);
console.log(`\nThis will add up to ${countries.length} countries and ${stateTotal} states/provinces (${Object.keys(statesByIso).length} countries).`);
console.log("Anything that already exists is left unchanged. Nothing is deleted.");
await ask("Press Enter to continue (or Ctrl+C to cancel): ");

// 1. missing countries
let existing = ok(await supabase.from("countries").select("id,iso2"), "Reading countries failed.");
const haveIso = new Set(existing.map((r) => String(r.iso2).trim()));
const newCountries = countries.filter((c) => !haveIso.has(c.iso2)).map((c) => ({ iso2: c.iso2, name: c.name, flag_emoji: c.flag_emoji }));
for (let i = 0; i < newCountries.length; i += 100) {
  ok(await supabase.from("countries").insert(newCountries.slice(i, i + 100)), "Saving countries failed.");
}
console.log(`Countries added: ${newCountries.length}`);

// 2. states and provinces
existing = ok(await supabase.from("countries").select("id,iso2"), "Reading countries failed.");
const idByIso = new Map(existing.map((r) => [String(r.iso2).trim(), r.id]));
const rows = [];
for (const [iso, list] of Object.entries(statesByIso)) {
  const country_id = idByIso.get(iso);
  if (!country_id) { console.log(`Skipped ${iso}: country not found in the database.`); continue; }
  for (const s of list) rows.push({ country_id, name: s.name, slug: s.slug });
}
let added = 0;
for (let i = 0; i < rows.length; i += 500) {
  const saved = ok(
    await supabase.from("states").upsert(rows.slice(i, i + 500), { onConflict: "country_id,slug", ignoreDuplicates: true }).select("id"),
    "Saving states failed. If this says permission denied, tell your helper the exact message."
  );
  added += saved.length;
  console.log(`  ...${Math.min(i + 500, rows.length)} of ${rows.length} checked`);
}
console.log(`\nDone. States/provinces added: ${added}. Already existing and left unchanged: ${rows.length - added}.`);
process.exit(0);
