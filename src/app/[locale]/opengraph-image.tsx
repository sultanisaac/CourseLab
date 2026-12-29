import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isEnglish = locale === "en";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "linear-gradient(135deg, #003A84 0%, #002A61 100%)",
        color: "#FFFFFF",
        padding: "64px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            background: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#003A84",
            fontSize: "28px",
            fontWeight: 800,
          }}
        >
          C
        </div>
        <span style={{ fontSize: "34px", fontWeight: 700 }}>
          Course<span style={{ color: "#EB676F" }}>Lab</span>
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
        <div style={{ fontSize: "58px", fontWeight: 700, lineHeight: 1.12 }}>
          {isEnglish
            ? "Foreign Language & Academic Tutoring in Jakarta"
            : "Bimbel & Kursus 7 Bahasa Asing di Jakarta"}
        </div>
        <div style={{ fontSize: "26px", color: "rgba(255,255,255,0.86)", lineHeight: 1.4 }}>
          {isEnglish
            ? "Mandarin • Japanese • German • English • BIPA • Korean • Spanish • SD–UTBK • Cambridge/IB"
            : "Mandarin • Jepang • Jerman • Inggris • BIPA • Korea • Spanyol • SD–UTBK • Cambridge/IB"}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid rgba(255,255,255,0.2)",
          paddingTop: "24px",
          fontSize: "22px",
          color: "rgba(255,255,255,0.85)",
        }}
      >
        <span>courselab.id</span>
        <span
          style={{
            background: "#D9202F",
            color: "#FFFFFF",
            padding: "10px 24px",
            borderRadius: "999px",
            fontWeight: 700,
          }}
        >
          {isEnglish ? "Book Free Trial" : "Coba Kelas Gratis"}
        </span>
      </div>
    </div>,
    { ...size },
  );
}
