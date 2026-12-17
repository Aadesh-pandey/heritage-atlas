export type FieldType = "text" | "textarea" | "number" | "date" | "select" | "fk" | "bool";
export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  fk?: { table: string; label: string };
  hint?: string;
};
export type Entity = {
  key: string;
  table: string;
  title: string;
  search: string; // column used by the search box
  cols: string[]; // columns shown in the list
  fields: Field[];
  published: boolean;
  slug: boolean;
  noNew?: boolean;
};

const CLASS = ["verified_fact", "interpretation", "legend"];
const cls: Field = { name: "class", label: "Type of content", type: "select", options: CLASS, required: true, hint: "Verified fact, interpretation, or local legend. Legends must be labelled as legends." };
const pub: Field = { name: "published", label: "Published (visible to everyone)", type: "bool" };
const district: Field = { name: "district_id", label: "District", type: "fk", fk: { table: "districts", label: "name" }, required: true };

export const ENTITIES: Record<string, Entity> = {
  countries: {
    key: "countries", table: "countries", title: "Countries", search: "name", cols: ["name", "iso2"], published: false, slug: false,
    fields: [
      { name: "iso2", label: "ISO code (2 letters, e.g. IN)", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "flag_emoji", label: "Flag emoji", type: "text" },
    ],
  },
  states: {
    key: "states", table: "states", title: "States / Provinces", search: "name", cols: ["name", "country_id"], published: false, slug: true,
    fields: [
      { name: "country_id", label: "Country", type: "fk", fk: { table: "countries", label: "name" }, required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "URL slug (blank = auto)", type: "text" },
    ],
  },
  regions: {
    key: "regions", table: "regions", title: "Regions / Divisions", search: "name", cols: ["name", "state_id"], published: false, slug: true,
    fields: [
      { name: "state_id", label: "State", type: "fk", fk: { table: "states", label: "name" }, required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "URL slug (blank = auto)", type: "text" },
    ],
  },
  districts: {
    key: "districts", table: "districts", title: "Districts", search: "name", cols: ["name", "state_id", "published"], published: true, slug: true,
    fields: [
      { name: "state_id", label: "State", type: "fk", fk: { table: "states", label: "name" }, required: true },
      { name: "region_id", label: "Region (optional)", type: "fk", fk: { table: "regions", label: "name" } },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "URL slug (blank = auto)", type: "text" },
      { name: "headquarters", label: "Administrative headquarters", type: "text" },
      { name: "overview", label: "Overview", type: "textarea" },
      { name: "area_km2", label: "Area (km²)", type: "number" },
      { name: "population", label: "Population", type: "number" },
      { name: "census_year", label: "Census year", type: "number" },
      { name: "lat", label: "Latitude", type: "number" },
      { name: "lng", label: "Longitude", type: "number" },
      pub,
    ],
  },
  events: {
    key: "events", table: "historical_events", title: "Historical events", search: "title", cols: ["title", "era", "district_id", "published"], published: true, slug: false,
    fields: [
      district,
      { name: "era", label: "Era", type: "select", options: ["ancient", "medieval", "modern"], required: true },
      { name: "year_start", label: "Start year (negative for BCE)", type: "number" },
      { name: "year_end", label: "End year", type: "number" },
      { name: "period_label", label: "Period label (e.g. c. 1360 CE)", type: "text" },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      cls, pub,
    ],
  },
  personalities: {
    key: "personalities", table: "personalities", title: "Personalities", search: "name", cols: ["name", "category", "district_id", "published"], published: true, slug: false,
    fields: [
      district,
      { name: "name", label: "Name", type: "text", required: true },
      { name: "category", label: "Category (e.g. freedom fighter, poet)", type: "text" },
      { name: "birth_year", label: "Birth year", type: "number" },
      { name: "death_year", label: "Death year", type: "number" },
      { name: "summary", label: "Summary", type: "textarea" },
      cls, pub,
    ],
  },
  monuments: {
    key: "monuments", table: "monuments", title: "Historical places", search: "name", cols: ["name", "kind", "district_id", "published"], published: true, slug: false,
    fields: [
      district,
      { name: "name", label: "Name", type: "text", required: true },
      { name: "kind", label: "Kind", type: "select", options: ["fort", "temple", "mosque", "church", "museum", "archaeological_site", "building", "other"] },
      { name: "built_period", label: "Built period", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "lat", label: "Latitude", type: "number" },
      { name: "lng", label: "Longitude", type: "number" },
      cls, pub,
    ],
  },
  culture: {
    key: "culture", table: "cultural_info", title: "Culture, economy & facts", search: "title", cols: ["title", "topic", "district_id", "published"], published: true, slug: false,
    fields: [
      district,
      { name: "topic", label: "Topic", type: "select", options: ["language", "clothing", "festival", "custom", "art", "cuisine", "industry", "education", "fact"], required: true, hint: "industry/education show under Economy; fact shows under Interesting Facts." },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      cls, pub,
    ],
  },
  tourism: {
    key: "tourism", table: "tourism_places", title: "Tourism places", search: "name", cols: ["name", "district_id", "published"], published: true, slug: false,
    fields: [
      district,
      { name: "name", label: "Name", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "best_time", label: "Best time to visit", type: "text" },
      { name: "travel_info", label: "Travel information", type: "textarea" },
      { name: "lat", label: "Latitude", type: "number" },
      { name: "lng", label: "Longitude", type: "number" },
      pub,
    ],
  },
  sources: {
    key: "sources", table: "source_references", title: "Source references", search: "title", cols: ["title", "entity_type", "entity_id", "published"], published: true, slug: false,
    fields: [
      { name: "entity_type", label: "Attached to", type: "select", options: ["district", "event", "monument", "culture", "tourism", "person"], required: true },
      { name: "entity_id", label: "ID of that item (see its edit page URL)", type: "number", required: true },
      { name: "title", label: "Title of source", type: "text", required: true },
      { name: "publisher", label: "Publisher", type: "text" },
      { name: "url", label: "Link", type: "text" },
      { name: "accessed_on", label: "Date accessed", type: "date" },
      pub,
    ],
  },
  images: {
    key: "images", table: "images", title: "Images", search: "caption", cols: ["caption", "entity_type", "entity_id", "published"], published: true, slug: false, noNew: true,
    fields: [
      { name: "entity_type", label: "Attached to", type: "select", options: ["district", "event", "monument", "culture", "tourism", "person"], required: true },
      { name: "entity_id", label: "ID of that item", type: "number", required: true },
      { name: "url", label: "Image URL", type: "text", required: true },
      { name: "caption", label: "Caption", type: "text" },
      { name: "credit", label: "Credit / photographer", type: "text" },
      { name: "license", label: "Licence", type: "text" },
      pub,
    ],
  },
};

export const ORDER = ["districts", "events", "personalities", "monuments", "culture", "tourism", "sources", "countries", "states", "regions"];

// source_references.entity_type -> admin entity key
export const TYPE_TO_ENTITY: Record<string, string> = {
  district: "districts", event: "events", monument: "monuments", culture: "culture", tourism: "tourism", person: "personalities",
};
