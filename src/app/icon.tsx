import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#bd3b22", alignItems: "center", justifyContent: "center", borderRadius: 14 }}>
      <div style={{ display: "flex", gap: 4, alignItems: "flex-end", height: 30 }}>
        {[13, 21, 30].map((height) => <div key={height} style={{ width: 8, height, background: "#f5f3ed" }} />)}
      </div>
    </div>,
    size,
  );
}
