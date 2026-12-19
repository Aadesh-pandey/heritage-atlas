// HERITAGE ATLAS — Haryana content importer (SAFE INSERT-ONLY)
// Run from site/: node scripts/seed-haryana.mjs --dry-run
// Then, after backup and review: node scripts/seed-haryana.mjs --apply
// This script never deletes anything. It adds content and fills the district profile fields (headquarters, area, population, overview).
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const envText = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, "");
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("Missing Supabase URL/anon key in site/.env.local.");
const content = JSON.parse(readFileSync(new URL("../data/content-haryana.json", import.meta.url), "utf8"));
const expected = 23;
if (content.districts.length !== expected) throw new Error(`Expected ${expected} Haryana districts; found ${content.districts.length}.`);
const allowedTopics = new Set(["language", "clothing", "festival", "custom", "art", "cuisine", "industry", "fact"]);
const allowedClasses = new Set(["verified_fact", "interpretation", "legend"]);
const allowedEras = new Set(["ancient", "medieval", "modern"]);
const allowedKinds = new Set(["fort", "temple", "mosque", "church", "museum", "archaeological_site", "building", "other"]);
for (const d of content.districts) {
  if (d.state_slug !== "haryana" || !d.slug || !d.headquarters || !d.overview) throw new Error(`Invalid district profile: ${d.slug}`);
  for (const e of d.events) if (!allowedEras.has(e.era) || !allowedClasses.has(e.class)) throw new Error(`Invalid event enum in ${d.slug}: ${e.title}`);
  for (const m of d.monuments) if (!allowedKinds.has(m.kind) || !allowedClasses.has(m.class)) throw new Error(`Invalid monument enum in ${d.slug}: ${m.name}`);
  for (const c of d.culture) if (!allowedTopics.has(c.topic) || !allowedClasses.has(c.class)) throw new Error(`Invalid culture topic/class in ${d.slug}: ${c.topic}`);
  for (const item of [...d.events, ...d.monuments, ...d.culture, ...d.tourism, ...(d.personalities ?? [])])
    for (const k of item.src ?? []) if (!content.sources[k]) throw new Error(`Missing source key ${k} in ${d.slug}`);
  for (const k of d.src) if (!content.sources[k]) throw new Error(`Missing district source key ${k} in ${d.slug}`);
}
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    let value = "";
    outputWrite(question);
    stdin.setRawMode?.(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", onData); process.stdout.write("\n"); resolve(value); return;
        }
        if (ch === "\u0003") process.exit(1);
        if (ch === "\u007f") value = value.slice(0, -1);
        else { value += ch; if (!hidden) process.stdout.write(ch); }
      }
    };
    stdin.on("data", onData);
  });
}
const outputWrite = (s) => process.stdout.write(s);
const email = (await ask("Admin email: ")).trim();
const password = await ask("Admin password (hidden): ", true);
const supabase = createClient(url, key);
const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
if (authError) throw new Error(`Admin login failed: ${authError.message}`);
const must = (res, label) => { if (res.error) throw new Error(`${label}: ${res.error.message}`); return res.data; };
const country = must(await supabase.from("countries").select("id").eq("iso2", "IN").single(), "India country lookup failed");
const state = must(await supabase.from("states").select("id").eq("country_id", country.id).eq("slug", "haryana").single(), "Haryana state lookup failed");
const found = [];
for (const d of content.districts) {
  const rows = must(await supabase.from("districts").select("id,name,slug").eq("state_id", state.id).eq("slug", d.slug), `District lookup failed: ${d.slug}`);
  if (rows.length !== 1) throw new Error(`Expected exactly one existing district row for ${d.slug}; found ${rows.length}. Import stopped. Location rows are not created by this script.`);
  found.push({ ...d, id: rows[0].id, dbName: rows[0].name });
}
const tables = { events:"historical_events", monuments:"monuments", culture:"cultural_info", tourism:"tourism_places", people:"personalities" };
// Strict preflight: if ANY target district already has content in ANY content table, abort entire import.
for (const d of found) {
  for (const table of Object.values(tables)) {
    const rows = must(await supabase.from(table).select("id").eq("district_id", d.id).limit(1), `Preflight read failed: ${table}/${d.slug}`);
    if (rows.length) throw new Error(`Existing ${table} content found for ${d.slug}. Nothing was changed. Back up and review existing content before deciding how to merge.`);
  }
}
const totals = { districts:found.length, events:0, monuments:0, culture:0, tourism:0, people:0, sources:0 };
for (const d of found) {
  totals.events += d.events.length; totals.monuments += d.monuments.length; totals.culture += d.culture.length;
  totals.tourism += d.tourism.length; totals.people += (d.personalities ?? []).length;
  totals.sources += d.src.length + [...d.events,...d.monuments,...d.culture,...d.tourism,...(d.personalities??[])].reduce((n,x)=>n+(x.src?.length??0),0);
}
console.log("\nPRE-FLIGHT PASSED — no database rows changed.");
console.log(JSON.stringify(totals, null, 2));
if (!process.argv.includes("--apply")) { console.log("\nDRY RUN ONLY. To import, first take a Supabase backup, then run with --apply."); process.exit(0); }
console.log("\nWARNING: this inserts new content and fills only the district profile fields (headquarters, area, population, overview). Nothing is deleted.");
const confirm = (await ask("Type IMPORT HARYANA to continue: ")).trim();
if (confirm !== "IMPORT HARYANA") throw new Error("Confirmation did not match. No import performed.");
const today = new Date().toISOString().slice(0,10);
for (const d of found) {
  must(await supabase.from("districts").update({ headquarters: d.headquarters ?? null, area_km2: d.area_km2 ?? null, population: d.population ?? null, census_year: d.census_year ?? null, overview: d.overview ?? null }).eq("id", d.id), `District profile update failed: ${d.slug}`);
  const addSources = (type,id,keys) => (keys??[]).map(k=>({entity_type:type,entity_id:id,title:content.sources[k].title,publisher:content.sources[k].publisher,url:content.sources[k].url,accessed_on:today,published:true}));
  const sourceRows = addSources("district",d.id,d.src);
  const specs = [
    ["historical_events",d.events,e=>({district_id:d.id,era:e.era,year_start:e.year_start??null,year_end:e.year_end??null,period_label:e.period_label,title:e.title,description:e.description,class:e.class,published:true}),"event"],
    ["monuments",d.monuments,m=>({district_id:d.id,name:m.name,kind:m.kind,built_period:m.built_period??null,description:m.description,lat:m.lat??null,lng:m.lng??null,class:m.class,published:true}),"monument"],
    ["cultural_info",d.culture,c=>({district_id:d.id,topic:c.topic,title:c.title,description:c.description,class:c.class,published:true}),"culture"],
    ["tourism_places",d.tourism,t=>({district_id:d.id,name:t.name,description:t.description,best_time:t.best_time??null,travel_info:t.travel_info??null,lat:t.lat??null,lng:t.lng??null,published:true}),"tourism"],
    ["personalities",d.personalities??[],p=>({district_id:d.id,name:p.name,category:p.category??null,birth_year:p.birth_year??null,death_year:p.death_year??null,summary:p.summary??null,class:p.class??"verified_fact",published:true}),"person"]
  ];
  for (const [table,items,map,type] of specs) {
    if (!items.length) continue;
    const saved = must(await supabase.from(table).insert(items.map(map)).select("id"), `Insert failed: ${table}/${d.slug}`);
    saved.forEach((row,i)=>sourceRows.push(...addSources(type,row.id,items[i].src)));
  }
  if (sourceRows.length) must(await supabase.from("source_references").insert(sourceRows), `Source insert failed: ${d.slug}`);
  console.log(`Inserted ${d.slug}: ${d.events.length} events, ${d.monuments.length} monuments, ${d.culture.length} culture, ${d.tourism.length} tourism.`);
}
console.log("\nHaryana content import finished. Verify counts in Supabase and pages before publishing announcement.");
