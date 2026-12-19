// HERITAGE ATLAS — Rajasthan content importer
// Run from the site folder: node scripts/seed-rajasthan.mjs
// Reads data/content-rajasthan.json and updates ONLY districts in Rajasthan.
// Uses the existing schema; no SQL migration is required for this content pack.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}
const required = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
for (const key of required) if (!process.env[key]) throw new Error(`Missing ${key} in .env.local`);
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const stdin = process.stdin; let buf = "";
    process.stdout.write(question); stdin.setRawMode?.(true); stdin.setEncoding("utf8"); stdin.resume();
    const onData = (chunk) => { for (const ch of chunk) {
      if (ch === "\r" || ch === "\n") { stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", onData); process.stdout.write("\n"); return resolve(buf); }
      if (ch === "\u0003") process.exit(1); if (ch === "\u007f") buf = buf.slice(0, -1); else { buf += ch; if (!hidden) process.stdout.write(ch); }
    }}; stdin.on("data", onData);
  });
}
const fail = (msg, err) => { console.error(`\n${msg}`, err ? `\n  -> ${err.message}` : ""); process.exit(1); };
const ok = (res, msg) => { if (res.error) fail(msg, res.error); return res.data; };
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const email = (await ask("Admin email: ")).trim();
const password = await ask("Password (hidden): ", true);
const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
if (authErr) fail("Login failed.", authErr);
const content = JSON.parse(readFileSync(new URL("../data/content-rajasthan.json", import.meta.url), "utf8"));
if (content.districts.length !== 41) fail(`Expected 41 Rajasthan districts; found ${content.districts.length}.`);
const allowedTopics = new Set(["language", "clothing", "festival", "custom", "art", "cuisine"]);
const allowedClasses = new Set(["verified_fact", "interpretation", "legend"]);
for (const d of content.districts) {
  if (d.state_slug !== "rajasthan" || !d.slug || !d.overview) fail(`Invalid district record: ${d.slug ?? "unknown"}`);
  for (const e of d.events) if (!allowedClasses.has(e.class) || !["ancient", "medieval", "modern"].includes(e.era)) fail(`Invalid event in ${d.slug}`);
  for (const m of d.monuments) if (!allowedClasses.has(m.class)) fail(`Invalid monument class in ${d.slug}`);
  for (const c of d.culture) if (!allowedTopics.has(c.topic) || !allowedClasses.has(c.class)) fail(`Invalid culture topic/class in ${d.slug}: ${c.topic}`);
  for (const key of d.src) if (!content.sources[key]) fail(`Missing source ${key} in ${d.slug}`);
  for (const group of [d.events,d.monuments,d.culture,d.tourism,d.personalities]) for (const item of group) for (const key of (item.src ?? [])) if (!content.sources[key]) fail(`Missing item source ${key} in ${d.slug}`);
}
const country = ok(await supabase.from("countries").select("id").eq("iso2", "IN").single(), "India not found.");
const state = ok(await supabase.from("states").select("id").eq("country_id", country.id).eq("slug", "rajasthan").single(), "Rajasthan state not found. Run the existing India location seed first.");
const TABLES = { event:"historical_events", monument:"monuments", culture:"cultural_info", tourism:"tourism_places", person:"personalities" };
const today = new Date().toISOString().slice(0,10);
for (const d of content.districts) {
  const district = ok(await supabase.from("districts").select("id,name").eq("state_id", state.id).eq("slug", d.slug).single(), `District ${d.slug} not found in Supabase. Check the location seed.`);
  // Remove only old Rajasthan content for this district, so re-running this pack is repeatable.
  for (const [type, table] of Object.entries(TABLES)) {
    const old = ok(await supabase.from(table).select("id").eq("district_id", district.id), `Could not read ${table}.`);
    const ids = old.map(x => x.id);
    if (ids.length) {
      ok(await supabase.from("source_references").delete().eq("entity_type", type).in("entity_id", ids), `Could not clear old ${type} sources.`);
      ok(await supabase.from(table).delete().in("id", ids), `Could not clear old ${type} rows.`);
    }
  }
  ok(await supabase.from("source_references").delete().eq("entity_type","district").eq("entity_id",district.id), "Could not clear old district sources.");
  ok(await supabase.from("districts").update({ overview:d.overview, published:true }).eq("id",district.id), `Could not update ${district.name}.`);
  const sourceRows=[];
  const addSources=(type,id,keys=[])=>{ for(const key of keys){const s=content.sources[key]; sourceRows.push({entity_type:type,entity_id:id,title:s.title,publisher:s.publisher,url:s.url,accessed_on:today,published:true});}};
  addSources("district",district.id,d.src);
  const maps={
    event:e=>({era:e.era,year_start:e.year_start??null,year_end:e.year_end??null,period_label:e.period_label??null,title:e.title,description:e.description,class:e.class}),
    monument:m=>({name:m.name,kind:m.kind,built_period:m.built_period??null,description:m.description,lat:m.lat??null,lng:m.lng??null,class:m.class}),
    culture:c=>({topic:c.topic,title:c.title,description:c.description,class:c.class}),
    tourism:t=>({name:t.name,description:t.description,best_time:t.best_time??null,travel_info:t.travel_info??null,lat:t.lat??null,lng:t.lng??null}),
    person:p=>({name:p.name,category:p.category??null,birth_year:p.birth_year??null,death_year:p.death_year??null,summary:p.summary,class:p.class})
  };
  const lists={event:d.events,monument:d.monuments,culture:d.culture,tourism:d.tourism,person:d.personalities};
  for(const [type,items] of Object.entries(lists)){
    if(!items.length) continue;
    const rows=items.map(item=>({district_id:district.id,published:true,...maps[type](item)}));
    const saved=ok(await supabase.from(TABLES[type]).insert(rows).select("id"),`Could not save ${type} for ${district.name}.`);
    saved.forEach((row,i)=>addSources(type,row.id,items[i].src));
  }
  if(sourceRows.length) ok(await supabase.from("source_references").insert(sourceRows),`Could not save sources for ${district.name}.`);
  console.log(`Updated ${district.name}: ${d.events.length} events, ${d.monuments.length} heritage entries, ${d.culture.length} culture entries, ${d.tourism.length} tourism entries, ${d.personalities.length} personalities.`);
}
console.log("\nRajasthan content import completed.");
