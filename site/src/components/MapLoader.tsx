"use client";
import dynamic from "next/dynamic";
import type { Point } from "./MapView";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <p className="text-sm italic opacity-60">Loading map...</p>,
});

export default function MapLoader({ points }: { points: Point[] }) {
  return <MapView points={points} />;
}
