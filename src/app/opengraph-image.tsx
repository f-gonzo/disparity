import { ImageResponse } from "next/og";

export const alt = "Disparity — The wealth atlas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 74, background: "#f5f3ed", color: "#191916", alignItems: "flex-end", justifyContent: "space-between" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
        <span style={{ fontSize: 32, fontWeight: 700 }}>Disparity.</span>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 78, letterSpacing: -4, fontWeight: 700 }}>Who owns</span>
          <span style={{ fontSize: 78, letterSpacing: -4, fontWeight: 700 }}>the world?</span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
        {[60, 117, 320].map((height) => <div key={height} style={{ width: 64, height, background: "#bd3b22" }} />)}
      </div>
    </div>,
    size,
  );
}
