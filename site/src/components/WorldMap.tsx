"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
import { createClient } from "@/lib/supabase/client";

// Free map data: OpenFreeMap (no key needed). Country outlines: Natural Earth.
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const COUNTRIES_URL = "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson";

type Pick = { title: string; subtitle?: string; note?: string; href?: string; button?: string };
type StateList = { found: boolean; cname: string; list: { name: string; slug: string }[] };

const norm = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");

export default function WorldMap() {
  const box = useRef<HTMLDivElement>(null);
  const cache = useRef(new Map<string, StateList>());
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [pick, setPick] = useState<Pick | null>(null);
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let map: any = null;
    const timer = setTimeout(() => {
      if (!cancelled) setStatus((s) => (s === "loading" ? "error" : s));
    }, 25000);

    async function statesOf(iso: string): Promise<StateList> {
      const hit = cache.current.get(iso);
      if (hit) return hit;
      const supabase = createClient();
      const { data: c } = await supabase.from("countries").select("id,name").eq("iso2", iso).maybeSingle();
      let list: { name: string; slug: string }[] = [];
      if (c) {
        const { data } = await supabase.from("states").select("name,slug").eq("country_id", c.id).limit(1000);
        list = data ?? [];
      }
      const out = { found: Boolean(c), cname: c?.name ?? "", list };
      cache.current.set(iso, out);
      return out;
    }

    async function start() {
      try {
        const { Map: MapGL, NavigationControl } = await import("maplibre-gl");
        if (cancelled || !box.current) return;
        map = new MapGL({
          container: box.current,
          style: STYLE_URL,
          center: [65, 22],
          zoom: 1.4,
          minZoom: 0.8,
          maxZoom: 11,
          attributionControl: { compact: true },
        });
        map.addControl(new NavigationControl({ visualizePitch: true }), "top-right");
        map.on("style.load", () => {
          try {
            map.setProjection({ type: "globe" }); // the 3D globe
          } catch {
            /* an older map engine would just show a flat map */
          }
        });
        const loaded = new Promise<void>((res) => map.once("load", () => res()));
        loaded.then(() => {
          if (cancelled) return;
          map.resize();
          setStatus("ready");
        });

        // Country outlines, used so that a tap anywhere inside a country works.
        try {
          const geo = await (await fetch(COUNTRIES_URL)).json();
          for (const f of geo.features) {
            const p = f.properties || {};
            const iso = p.ISO_A2_EH && p.ISO_A2_EH !== "-99" ? p.ISO_A2_EH : p.ISO_A2;
            f.properties = { iso: iso && iso !== "-99" ? iso : "", cname: p.NAME_LONG || p.NAME || "" };
          }
          await loaded;
          if (cancelled) return;
          map.addSource("countries", { type: "geojson", data: geo });
          map.addLayer({ id: "country-hit", type: "fill", source: "countries", paint: { "fill-color": "#C9A24B", "fill-opacity": 0 } });
          map.addLayer({
            id: "country-selected", type: "fill", source: "countries",
            filter: ["==", ["get", "iso"], ""], paint: { "fill-color": "#C9A24B", "fill-opacity": 0.28 },
          });
          map.addLayer({
            id: "country-selected-line", type: "line", source: "countries",
            filter: ["==", ["get", "iso"], ""], paint: { "line-color": "#C9A24B", "line-width": 2 },
          });
        } catch {
          /* without outlines the country and state names can still be tapped */
        }

        map.on("click", async (e: any) => {
          setShowHint(false);
          const pad = 14;
          const feats: any[] = map.queryRenderedFeatures([[e.point.x - pad, e.point.y - pad], [e.point.x + pad, e.point.y + pad]]);
          const poly = map.getLayer("country-hit") ? map.queryRenderedFeatures(e.point, { layers: ["country-hit"] })[0] : undefined;
          const stateLabel = feats.find((f) => f.sourceLayer === "place" && ["state", "province"].includes(String(f.properties?.class)));
          const countryLabel = feats.find((f) => f.sourceLayer === "place" && f.properties?.class === "country");
          const iso: string = (poly?.properties?.iso || countryLabel?.properties?.iso_a2 || "").toString().toUpperCase();
          const cname: string = poly?.properties?.cname || countryLabel?.properties?.name_en || countryLabel?.properties?.name || "";

          if (map.getLayer("country-selected")) {
            const f = ["==", ["get", "iso"], iso];
            map.setFilter("country-selected", f);
            map.setFilter("country-selected-line", f);
          }
          if (!iso && !stateLabel) { setPick(null); return; }

          if (stateLabel && iso) {
            const nm: string = stateLabel.properties.name_en || stateLabel.properties.name || "";
            const info = await statesOf(iso);
            const key = norm(nm);
            const match = info.list.find((s) => norm(s.name) === key) ||
              info.list.find((s) => key.length >= 4 && (norm(s.name).startsWith(key) || key.startsWith(norm(s.name))));
            const countryName = info.cname || cname;
            if (match) {
              setPick({ title: match.name, subtitle: countryName, href: `/explore/${iso.toLowerCase()}/${match.slug}`, button: `Open ${match.name}` });
            } else if (info.found) {
              setPick({ title: nm, subtitle: countryName, note: "This state is not in our list yet. You can open the country instead.", href: `/explore/${iso.toLowerCase()}`, button: `Open ${countryName}` });
            } else {
              setPick({ title: nm, subtitle: cname });
            }
            return;
          }
          const info = await statesOf(iso);
          const name = info.cname || cname || iso;
          setPick(info.found
            ? { title: name, subtitle: "Country", href: `/explore/${iso.toLowerCase()}`, button: `Open ${name}` }
            : { title: name, subtitle: "Country", note: "This country is not in our list yet." });
        });
      } catch {
        if (!cancelled) setStatus("error");
      }
    }
    start();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (map) map.remove();
    };
  }, []);

  return (
    <div className="relative h-full min-h-[60vh] w-full bg-[#0B1F3A]">
      <div ref={box} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }} />

      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <p className="rounded-lg bg-[#F3EBDD] px-4 py-2 text-sm text-[#0B1F3A]">Loading the globe...</p>
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
          <div className="max-w-xs rounded-xl bg-[#F3EBDD] p-5 text-center text-sm text-[#0B1F3A]">
            <p>The map could not be loaded. Your phone or browser may not support 3D maps, or the connection is slow.</p>
            <Link href="/explore" className="mt-3 inline-block rounded-lg bg-[#0B1F3A] px-4 py-2 text-[#F3EBDD]">Explore by name instead</Link>
          </div>
        </div>
      )}
      {status === "ready" && showHint && !pick && (
        <p className="pointer-events-none absolute left-3 top-3 z-10 max-w-[70%] rounded-lg bg-[#0B1F3A]/80 px-3 py-2 text-xs text-[#F3EBDD]">
          Drag to spin the globe. Pinch or use + and − to zoom. Zoom in far enough to see state names, then tap a country or state.
        </p>
      )}
      {pick && (
        <div className="absolute inset-x-3 bottom-6 z-10 rounded-xl border border-[#C9A24B] bg-[#F3EBDD] p-4 text-[#0B1F3A] shadow-2xl sm:left-auto sm:right-3 sm:w-80">
          <button onClick={() => setPick(null)} aria-label="Close" className="absolute right-2 top-2 rounded-full p-1 hover:bg-black/5">
            <X size={18} />
          </button>
          <p className="pr-6 font-serif text-lg">{pick.title}</p>
          {pick.subtitle && <p className="text-xs opacity-70">{pick.subtitle}</p>}
          {pick.note && <p className="mt-1 text-sm">{pick.note}</p>}
          {pick.href && (
            <Link href={pick.href} className="mt-3 inline-block rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm text-[#F3EBDD]">
              {pick.button ?? "Open"}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
