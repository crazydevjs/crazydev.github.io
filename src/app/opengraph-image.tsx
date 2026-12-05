import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";

export const alt = `${profile.name}, ${profile.title} in ${profile.city}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Read once at module scope: the file never changes per request.
const portrait = await readFile(join(process.cwd(), "src/assets/og-portrait.png"), "base64");

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          color: "#eaf0ff",
          backgroundColor: "#050814",
          backgroundImage:
            "radial-gradient(circle at 22% 18%, rgba(90,140,255,0.32) 0%, rgba(90,140,255,0) 45%), radial-gradient(circle at 80% 30%, rgba(150,130,255,0.28) 0%, rgba(150,130,255,0) 42%)",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: 48,
            top: 36,
            width: 470,
            height: 558,
            display: "flex",
            borderRadius: 40,
            border: "1px solid rgba(176,196,255,0.22)",
            backgroundImage: "radial-gradient(circle at 50% 22%, #2b4796 0%, #15255c 40%, #0a1230 72%, #070c20 100%)",
            overflow: "hidden",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img only */}
          <img
            src={`data:image/png;base64,${portrait}`}
            alt=""
            width={418}
            height={560}
            style={{ position: "absolute", left: 26, bottom: -12, width: 418, height: 560 }}
          />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "70px 72px",
            width: 680,
            height: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              alignSelf: "flex-start",
              gap: 12,
              padding: "10px 20px 10px 16px",
              borderRadius: 999,
              border: "1px solid rgba(176,196,255,0.22)",
              background: "rgba(255,255,255,0.05)",
              fontSize: 22,
              color: "#a4afcc",
            }}
          >
            <div style={{ display: "flex", width: 12, height: 12, borderRadius: 99, background: "#4ade9c" }} />
            {profile.role} at {profile.company}
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 700, letterSpacing: -2.5, lineHeight: 1, whiteSpace: "nowrap" }}>
              {profile.shortName}
            </div>
            <div style={{ display: "flex", fontSize: 38, fontWeight: 600, marginTop: 20, color: "#b9c6ea", letterSpacing: -0.5 }}>
              {profile.title}
            </div>
          </div>

          <div style={{ display: "flex", fontSize: 26, color: "#7784a8" }}>
            React, Next.js, Node.js, LangChain and RAG. {profile.city}, India.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
