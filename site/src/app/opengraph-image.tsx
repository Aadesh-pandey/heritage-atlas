import { ImageResponse } from "next/og";

// The picture shown when the link is shared on WhatsApp, Facebook, X and similar apps.
export const alt = "Heritage Atlas: Discover Your Roots. Explore Your History.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0B1F3A",
          color: "#F3EBDD",
          border: "14px solid #C9A24B",
        }}
      >
        <div style={{ fontSize: 96, letterSpacing: 6, fontWeight: 700 }}>HERITAGE ATLAS</div>
        <div style={{ fontSize: 38, marginTop: 24, color: "#C9A24B" }}>Discover Your Roots. Explore Your History.</div>
        <div style={{ fontSize: 28, marginTop: 36, opacity: 0.8 }}>History, culture and heritage of countries, states and districts</div>
      </div>
    ),
    size
  );
}
