// Run from the site folder:  node scripts/seed-up-batch.mjs data/content-up-batch1.json
// Logs in as an admin and loads the sourced district content. Safe to run again: it replaces
// the content of each district listed in data/content-up.json.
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

const content = JSON.parse(readFileSync(new URL(process.argv[2] ?? "data/content-up-batch1.json", new URL("../", import.meta.url)), "utf8"));
const TABLES = {
  event: "historical_events",
  monument: "monuments",
  culture: "cultural_info",
  tourism: "tourism_places",
  person: "personalities",
};
const today = new Date().toISOString().slice(0, 10);

const country = ok(await supabase.from("countries").select("id").eq("iso2", "IN").single(), "India not found.");

for (const d of content.districts) {
  const state = ok(
    await supabase.from("states").select("id").eq("country_id", country.id).eq("slug", d.state_slug).single(),
    `State ${d.state_slug} not found. Run seed-india first.`
  );
  const district = ok(
    await supabase.from("districts").select("id").eq("state_id", state.id).eq("slug", d.slug).single(),
    `District ${d.slug} not found.`
  );

  // 1) Clear old content and its sources for this district.
  for (const [type, table] of Object.entries(TABLES)) {
    const old = ok(await supabase.from(table).select("id").eq("district_id", district.id), `Read ${table} failed.`);
    const oldIds = old.map((r) => r.id);
    if (oldIds.length) {
      ok(await supabase.from("source_references").delete().eq("entity_type", type).in("entity_id", oldIds), "Clearing sources failed. Did you run supabase/phase3.sql?");
      ok(await supabase.from(table).delete().in("id", oldIds), `Clearing ${table} failed.`);
    }
  }
  ok(await supabase.from("source_references").delete().eq("entity_type", "district").eq("entity_id", district.id), "Clearing district sources failed.");

  // 2) District facts.
  ok(
    await supabase.from("districts").update({
      headquarters: d.headquarters, area_km2: d.area_km2, population: d.population,
      census_year: d.census_year, overview: d.overview, lat: d.lat ?? null, lng: d.lng ?? null, published: true,
    }).eq("id", district.id),
    "Updating district failed."
  );

  const sourceRows = [];
  const addSources = (type, id, keys) => {
    for (const k of keys) {
      const s = content.sources[k];
      sourceRows.push({ entity_type: type, entity_id: id, title: s.title, publisher: s.publisher, url: s.url, accessed_on: today, published: true });
    }
  };
  addSources("district", district.id, d.src);

  // 3) Content rows, each with its sources.
  const maps = {
    event: (e) => ({ era: e.era, year_start: e.year_start ?? null, year_end: e.year_end ?? null, period_label: e.period_label, title: e.title, description: e.description, class: e.class }),
    monument: (m) => ({ name: m.name, kind: m.kind, built_period: m.built_period, description: m.description, lat: m.lat ?? null, lng: m.lng ?? null, class: m.class }),
    culture: (c) => ({ topic: c.topic, title: c.title, description: c.description, class: c.class }),
    person: (p) => ({ name: p.name, category: p.category, birth_year: p.birth_year ?? null, death_year: p.death_year ?? null, summary: p.summary, class: p.class }),
    tourism: (t) => ({ name: t.name, description: t.description, best_time: t.best_time ?? null, travel_info: t.travel_info ?? null }),
  };
  const lists = { event: d.events, monument: d.monuments, culture: d.culture, tourism: d.tourism, person: d.personalities ?? [] };
  for (const [type, items] of Object.entries(lists)) {
    if (!items.length) continue;
    const rows = items.map((it) => ({ district_id: district.id, published: true, ...maps[type](it) }));
    const saved = ok(await supabase.from(TABLES[type]).insert(rows).select("id"), `Saving ${type} failed.`);
    saved.forEach((row, i) => addSources(type, row.id, items[i].src));
  }
  ok(await supabase.from("source_references").insert(sourceRows), "Saving sources failed.");
  console.log(`Saved ${d.slug}: ${d.events.length} events, ${d.monuments.length} monuments, ${d.culture.length} culture, ${d.tourism.length} tourism, ${(d.personalities ?? []).length} people, ${sourceRows.length} source links.`);
}
console.log("\nDone.");
process.exit(0);
