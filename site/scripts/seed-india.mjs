// Run from the site folder:  node scripts/seed-india.mjs
// Logs in as an admin and loads India's states/UTs and districts. Safe to run again.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}

const slugify = (s) =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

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

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const email = (await ask("Admin email: ")).trim();
const password = await ask("Password (hidden): ", true);
const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
if (authErr) fail("Login failed.", authErr);

const { data: country, error: cErr } = await supabase.from("countries").select("id").eq("iso2", "IN").single();
if (cErr) fail("India not found in countries table.", cErr);

const data = JSON.parse(readFileSync(new URL("../data/india-states-districts.json", import.meta.url), "utf8"));

const stateRows = data.map((s) => ({ country_id: country.id, name: s.state.trim(), slug: slugify(s.state) }));
const { data: states, error: sErr } = await supabase
  .from("states").upsert(stateRows, { onConflict: "country_id,slug" }).select("id,slug");
if (sErr) fail("Could not save states. Did you run supabase/phase2.sql?", sErr);
const stateId = new Map(states.map((s) => [s.slug, s.id]));

const districtRows = [];
for (const s of data) {
  const seen = new Map();
  for (const name of s.districts) {
    let slug = slugify(name);
    const n = (seen.get(slug) ?? 0) + 1;
    seen.set(slug, n);
    if (n > 1) slug = `${slug}-${n}`;
    districtRows.push({ state_id: stateId.get(slugify(s.state)), name: name.trim(), slug, published: true });
  }
}
for (let i = 0; i < districtRows.length; i += 200) {
  const { error } = await supabase
    .from("districts").upsert(districtRows.slice(i, i + 200), { onConflict: "state_id,slug" });
  if (error) fail("Could not save districts.", error);
}
console.log(`\nDone: ${stateRows.length} states/UTs and ${districtRows.length} districts saved.`);
process.exit(0);
