// Run from the site folder:  node scripts/seed-world-countries.mjs
// Logs in as an admin and adds any missing countries (existing ones, like India, are never changed).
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
const existing = ok(await supabase.from("countries").select("iso2"), "Reading countries failed.");
const have = new Set(existing.map((r) => String(r.iso2).trim()));
const rows = countries.filter((c) => !have.has(c.iso2)).map((c) => ({ iso2: c.iso2, name: c.name, flag_emoji: c.flag_emoji }));
if (!rows.length) {
  console.log("All countries already exist. Nothing to add.");
  process.exit(0);
}
for (let i = 0; i < rows.length; i += 100) {
  ok(await supabase.from("countries").insert(rows.slice(i, i + 100)), "Saving countries failed. If this says permission denied, use the SQL file instead.");
}
console.log(`Added ${rows.length} countries. ${have.size} already existed and were left unchanged.`);
process.exit(0);
