import type { ComponentType } from "react";
import {
  Binary,
  Boxes,
  Code,
  KeyRound,
  MessagesSquare,
  Mic,
  Puzzle,
  ScanFace,
  Sparkles,
  Webhook,
  type LucideProps,
} from "lucide-react";
import { brandIcons, type BrandSlug } from "./brand-icons";

// Every tech name used in profile.ts, mapped to a Simple Icons slug or a generic icon below.
const slugs: Record<string, string> = {
  React: "react",
  "React.js": "react",
  "Next.js": "nextdotjs",
  TypeScript: "typescript",
  JavaScript: "javascript",
  "Tailwind CSS": "tailwindcss",
  Vite: "vite",
  "React Router": "reactrouter",
  HTML5: "html5",
  CSS: "css",
  "Node.js": "nodedotjs",
  Express: "express",
  "Express.js": "express",
  NestJS: "nestjs",
  "REST APIs": "rest",
  Prisma: "prisma",
  PostgreSQL: "postgresql",
  MongoDB: "mongodb",
  "Auth (JWT, OTP, NextAuth)": "jsonwebtokens",
  NextAuth: "auth",
  "OpenAI API": "openai",
  "Claude API": "claude",
  "Gemini API": "googlegemini",
  LangChain: "langchain",
  LangGraph: "langgraph",
  "Vercel AI SDK": "vercel",
  Ollama: "ollama",
  "TensorFlow.js": "tensorflow",
  MediaPipe: "mediapipe",
  "Web Speech API": "speech",
  "Face Recognition": "face",
  "Google Drive API": "googledrive",
  Shopify: "shopify",
  "Google Maps / Places": "googlemaps",
  "Google Search Console": "googlesearchconsole",
  "Google Ads": "googleads",
  CometChat: "cometchat",
  Docker: "docker",
  Git: "git",
  GitHub: "github",
  Bitbucket: "bitbucket",
  Vercel: "vercel",
  Render: "render",
  Postman: "postman",
  "VS Code": "vscode",
  "Chrome DevTools": "googlechrome",
  "C++": "cplusplus",
  Python: "python",
  C: "c",
  "Data structures & algorithms": "dsa",
  "Problem solving": "problem",
  OOP: "oop",
};

// Brands that aren't in Simple Icons, and ideas rather than products.
const generic: Record<string, ComponentType<LucideProps>> = {
  openai: Sparkles,
  vscode: Code,
  cometchat: MessagesSquare,
  rest: Webhook,
  auth: KeyRound,
  dsa: Binary,
  problem: Puzzle,
  oop: Boxes,
  speech: Mic,
  face: ScanFace,
};

function isBrand(slug: string): slug is BrandSlug {
  return slug in brandIcons;
}

export function TechLogo({ name, size = 16, className }: { name: string; size?: number; className?: string }) {
  const slug = slugs[name] ?? "";
  if (isBrand(slug)) {
    const { path, color } = brandIcons[slug];
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill={color} aria-hidden="true" className={className}>
        <path d={path} />
      </svg>
    );
  }
  const Icon = generic[slug] ?? Code;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" className={`text-fg/85 ${className ?? ""}`} />;
}

export function TechChip({ name }: { name: string }) {
  return (
    <span className="chip">
      <TechLogo name={name} size={14} />
      {name}
    </span>
  );
}
