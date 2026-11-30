import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 14,
        background: "#090d15",
      }}
    >
      <div style={{ display: "flex", gap: 5, alignItems: "flex-end" }}>
        <div
          style={{
            width: 28,
            height: 32,
            border: "8px solid #f4f6ff",
            borderRadius: "1px 16px 16px 1px",
          }}
        />
        <div style={{ width: 8, height: 8, borderRadius: 4, background: "#dafa57" }} />
      </div>
    </div>,
    size,
  );
}
