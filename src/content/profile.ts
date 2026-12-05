// Everything on the site comes from this file. Edit here, not in the components.
// Tech names (stacks, skills, tools) must match a key in src/components/tech-logo.tsx to get a logo.

export type LinkItem = { label: string; href: string };

export const profile = {
  name: "Deepak Deodatt Mishra",
  firstName: "Deepak",
  restName: "Deodatt Mishra",
  shortName: "Deepak Mishra",
  role: "Full Stack Developer",
  title: "Full Stack & GenAI Developer",
  company: "CXO Enterprises",
  location: "Bengaluru, Karnataka, India",
  city: "Bengaluru",
  email: "dt1702281@gmail.com",
  phone: "+91 85420 00686",
  phoneHref: "tel:+918542000686",
  siteUrl: "https://crazydev-github-io.vercel.app",
  resumeHref: "/Deepak_Mishra_Resume.pdf",
  github: { label: "github.com/crazydevjs", href: "https://github.com/crazydevjs" },
  linkedin: {
    label: "linkedin.com/in/deepak-deodatt-mishra",
    href: "https://www.linkedin.com/in/deepak-deodatt-mishra/",
  },
  status: "Building Ayurloka and Menoti at CXO Enterprises",
  /** One string per line on wide screens; phones wrap naturally. */
  headline: ["Full stack developer", "building AI-powered", "products."],
  lede:
    "I’m Deepak, based in Bengaluru. I build web apps end to end with React, Next.js and Node.js, and put GenAI to work inside them: RAG, tool-calling agents and LLM workflows.",
  description:
    "Full stack and GenAI developer in Bengaluru. React, Next.js and Node.js, plus LLM features built with OpenAI, Claude, LangChain and RAG for Ayurloka (healthcare) and Menoti (AI agents for e-commerce).",
  copyrightYear: 2026,
};

export const heroStats = [
  { value: "300+", label: "commits across 8 repos since July 2026" },
  { value: "3", label: "AI agents built, from care navigation to order tracking" },
  { value: "5★", label: "in C++ on HackerRank" },
];

/** Logos on the hero card. */
export const cardStack = ["React", "Next.js", "TypeScript", "Node.js", "LangChain", "Claude API"];

/** The scrolling logo strip under the hero. */
export const marquee = [
  "React",
  "Next.js",
  "TypeScript",
  "Node.js",
  "NestJS",
  "Prisma",
  "PostgreSQL",
  "MongoDB",
  "Tailwind CSS",
  "Docker",
  "OpenAI API",
  "Claude API",
  "Gemini API",
  "LangChain",
  "Vercel",
  "Shopify",
  "TensorFlow.js",
];

export type Product = {
  id: "ayurloka" | "menoti" | "internal";
  name: string;
  kind: string;
  stack: string[];
  points: string[];
};

export const currentRole = {
  title: "Full Stack Developer",
  company: "CXO Enterprises",
  place: "Bengaluru",
  period: "Jul 2026 – Present",
  intro:
    "I own features end to end across two client products and the internal toolset: from design mockups to REST APIs and deploys.",
  products: [
    {
      id: "ayurloka",
      name: "Ayurloka",
      kind: "Ayurveda healthcare platform",
      stack: ["React.js", "Vite", "Tailwind CSS", "Node.js", "Express", "Prisma", "PostgreSQL", "OpenAI API", "Docker"],
      points: [
        "Built the **OpenAI-powered AI Care Navigator**: a guided health assessment (with guest mode) that scores and recommends matching Vaidyas (doctors) and leads patients into booking.",
        "Built core patient journeys in **React.js**: Vaidya and clinic discovery with location search, redesigned doctor profile pages, and the full appointment flow (book, reschedule, cancel, follow-up) for in-clinic, video and call consults.",
        "Built the **Vaidya dashboard**: section-wise profile onboarding with a live mobile preview, photo crop/zoom/rotate, availability scheduling, appointment management and in-app calling (CometChat SDK).",
        "Wrote **Express + Prisma REST APIs** for doctor profiles, profile-claim and verification workflows (email/SMS/WhatsApp alerts, phone OTP) and the appointment lifecycle; moved deploys to **Docker** and split vendor chunks for faster page loads.",
      ],
    },
    {
      id: "menoti",
      name: "Menoti",
      kind: "Multi-tenant AI-agent SaaS for e-commerce brands",
      stack: ["Next.js", "TypeScript", "NestJS", "Prisma", "PostgreSQL", "Claude API", "Shopify"],
      points: [
        "Turned design mockups into production **Next.js + TypeScript** screens with loading, empty and error states: the 6-stage Content Writing agent, Quick Blog and Keyword Intelligence.",
        "Built the **Order Tracking agent** end to end: Delhivery, Shiprocket, Blue Dart and Trackon integrations, status checks every 30 minutes, AWB validation, and automatic email/SMS updates to customers at each delivery stage.",
        "Integrated **Shopify** (store connect, article and page sync, publishing) and Google Search Console/Ads; migrated the content agent’s AI stages from OpenAI to **Claude** and cut paid SEO-API calls by firing them only on user action.",
        "Built admin and billing features: **prepaid wallet** screens with charge warnings, more accurate AI token-usage metering, per-tenant page access, “Login as user” support sessions and a call log of every outbound API/AI call.",
      ],
    },
    {
      id: "internal",
      name: "Internal tools",
      kind: "CXO Ledger and the company website",
      stack: ["Next.js", "NextAuth", "Prisma", "Docker"],
      points: [
        "Built features for **CXO Ledger**, the internal work-tracking app: task requests, a meeting recorder with transcripts, and a shared docs/canvas workspace with undo/redo.",
        "Built the **company website** in Next.js.",
      ],
    },
  ] satisfies Product[],
};

export const earlierRoles = [
  {
    period: "Jun 2026",
    title: "Freelance Web Developer",
    org: "Independent",
    text: "Built and deployed responsive sites for FocusQuare Photography and Gyanpur Junction cafe (menu, cart, WhatsApp ordering).",
    links: [
      { label: "FocusQuare Photography", href: "https://focusquare-photography.vercel.app/" },
      { label: "Gyanpur Junction", href: "https://gyanpur-junction-hutv.vercel.app/" },
    ] as LinkItem[],
  },
  {
    period: "Jul 2021 – Dec 2021",
    title: "Web Developer",
    org: "Shuruaat, EdTech startup",
    text: "Built and deployed the company website with the founding team: responsive, production-ready pages over a 6-month engagement.",
    links: [] as LinkItem[],
  },
];

export type Capability = { id: "rag" | "agents" | "prompts" | "tuning"; title: string; text: string };

export const ai = {
  intro:
    "LLM features for real products: grounded in the product’s own data, wired to its APIs, and metered so the bill stays predictable.",
  capabilities: [
    {
      id: "rag",
      title: "RAG pipelines",
      text: "Embeddings, chunking and vector search, so answers come from your documents and data instead of the model’s memory.",
    },
    {
      id: "agents",
      title: "Agents and tool calling",
      text: "Models that call real APIs and return structured JSON: order lookups, care recommendations and multi-step content pipelines.",
    },
    {
      id: "prompts",
      title: "Prompt engineering",
      text: "System prompts, few-shot examples and output schemas that keep responses accurate, on-brand and easy to parse.",
    },
    {
      id: "tuning",
      title: "Fine-tuning",
      text: "Fine-tuning models on domain data when prompting alone falls short, and running open models locally with Ollama.",
    },
  ] satisfies Capability[],
  shipped: [
    {
      product: "Ayurloka",
      text: "AI Care Navigator: a health assessment scored with OpenAI that recommends matching Vaidyas and leads into booking.",
    },
    { product: "Menoti", text: "The 6-stage content writing agent, with its AI stages moved from OpenAI to Claude." },
    { product: "Menoti", text: "Accurate AI token-usage metering, plus a log of every outbound AI and API call." },
  ],
  tools: [
    "OpenAI API",
    "Claude API",
    "Gemini API",
    "LangChain",
    "LangGraph",
    "Vercel AI SDK",
    "Ollama",
    "TensorFlow.js",
    "MediaPipe",
  ],
};

export type AgentStep = {
  kind: "user" | "plan" | "tool" | "result" | "context" | "reply";
  label: string;
  text: string;
};

/** The example run in the AI section. Illustrative, and labelled as an example on the page. */
export const agentRun: { name: string; caption: string; steps: AgentStep[] } = {
  name: "support-agent",
  caption: "Example run: a support agent combining tool calling with retrieval (RAG).",
  steps: [
    { kind: "user", label: "Customer", text: "Where is my order? AWB 1490 2201 7763" },
    { kind: "plan", label: "Plan", text: "Valid Delhivery AWB. Fetch live status, then check the delivery policy." },
    { kind: "tool", label: "Tool call", text: 'track_shipment({ courier: "delhivery", awb: "149022017763" })' },
    { kind: "result", label: "Result", text: '{ status: "OUT_FOR_DELIVERY", city: "Bengaluru", eta: "18:00" }' },
    {
      kind: "context",
      label: "Retrieved",
      text: "delivery-policy.md: Missed deliveries are retried on the next working day.",
    },
    {
      kind: "reply",
      label: "Reply",
      text: "Your order is out for delivery in Bengaluru and should reach you by 6 PM today. If you miss it, the courier will try again on the next working day.",
    },
  ],
};

export type Project = {
  slug: string;
  title: string;
  kind: string;
  stack: string[];
  text: string;
  /** Screenshot in /public. Leave out to show the built-in illustration. */
  image?: string;
  host: string;
  links: LinkItem[];
};

export const projects: Project[] = [
  {
    slug: "ai-trainer",
    title: "AI Trainer",
    kind: "AI-powered fitness coach, live as Forge",
    stack: ["React.js", "TensorFlow.js", "MediaPipe", "Web Speech API"],
    text: "A real-time workout-form coach. Pose detection runs entirely in the browser on live webcam video, with instant corrective feedback and hands-free voice coaching. Detection accuracy was tuned through testing with real users.",
    image: "/images/projects/ai-trainer.webp",
    host: "ai-trainer-wn3z.onrender.com",
    links: [
      { label: "Open live app", href: "https://ai-trainer-wn3z.onrender.com/" },
      {
        label: "Watch demo",
        href: "https://www.linkedin.com/posts/deepak-deodatt-mishra_ai-artificialintelligence-fitnesstech-ugcPost-7476899125150748672-Fli-/",
      },
    ],
  },
  {
    slug: "job-portal",
    title: "Job Portal",
    kind: "MERN stack hiring platform",
    stack: ["MongoDB", "Express.js", "React.js", "Node.js", "REST APIs"],
    text: "A role-based hiring platform. Recruiters post and manage jobs; applicants search, filter and apply, with user authentication throughout.",
    image: "/images/projects/job-portal.webp",
    host: "job-portal-mern-one-woad.vercel.app",
    links: [{ label: "Open live app", href: "https://job-portal-mern-one-woad.vercel.app/" }],
  },
  {
    slug: "wedding-face-finder",
    title: "Wedding Face Finder",
    kind: "AI photo delivery platform",
    stack: ["JavaScript", "Node.js", "Face Recognition", "Google Drive API"],
    text: "Guests scan their face and get every photo they appear in. Face embeddings are computed on the device, so face images never reach the server.",
    host: "photo-face-recognition-system-hgj1.onrender.com",
    links: [{ label: "Open live app", href: "https://photo-face-recognition-system-hgj1.onrender.com/" }],
  },
];

export type Build = LinkItem & { text: string; host: string; image: string };

export const moreBuilds: Build[] = [
  {
    label: "FocusQuare Photography",
    text: "Website for a wedding and pre-wedding photographer. Freelance.",
    href: "https://focusquare-photography.vercel.app/",
    host: "focusquare-photography.vercel.app",
    image: "/images/projects/focusquare.webp",
  },
  {
    label: "Gyanpur Junction",
    text: "Cafe and restaurant site with menu, cart and WhatsApp ordering. Freelance.",
    href: "https://gyanpur-junction-hutv.vercel.app/",
    host: "gyanpur-junction-hutv.vercel.app",
    image: "/images/projects/gyanpur.webp",
  },
  {
    label: "MarkNotes",
    text: "Markdown note-taking app with tags, search, and write and preview modes.",
    href: "https://markdown-notes-app-livid.vercel.app/",
    host: "markdown-notes-app-livid.vercel.app",
    image: "/images/projects/marknotes.webp",
  },
  {
    label: "DOM Playground",
    text: "Vanilla JavaScript projects, from a BMI calculator to a key inspector, built to learn the DOM.",
    href: "https://js-projects-orpin.vercel.app/",
    host: "js-projects-orpin.vercel.app",
    image: "/images/projects/dom-playground.webp",
  },
];

export const skills = [
  {
    group: "Frontend",
    items: ["React", "Next.js", "TypeScript", "JavaScript", "Tailwind CSS", "Vite", "React Router", "HTML5", "CSS"],
  },
  {
    group: "Backend and data",
    items: ["Node.js", "Express", "NestJS", "REST APIs", "Prisma", "PostgreSQL", "MongoDB", "Auth (JWT, OTP, NextAuth)"],
  },
  {
    group: "GenAI and ML",
    items: [
      "OpenAI API",
      "Claude API",
      "Gemini API",
      "LangChain",
      "LangGraph",
      "Vercel AI SDK",
      "Ollama",
      "TensorFlow.js",
      "MediaPipe",
    ],
  },
  {
    group: "Integrations",
    items: ["Shopify", "Google Maps / Places", "Google Search Console", "Google Ads", "CometChat"],
  },
  {
    group: "Tools and DevOps",
    items: ["Docker", "Git", "GitHub", "Bitbucket", "Vercel", "Render", "Postman", "VS Code", "Chrome DevTools"],
  },
  {
    group: "Languages and CS",
    items: ["C++", "Python", "C", "Data structures & algorithms", "Problem solving", "OOP"],
  },
];

/** Highlighted in the Stack section: what I use every day. */
export const dailyStack = new Set(["React", "Next.js", "TypeScript", "JavaScript", "Node.js", "Prisma", "PostgreSQL", "Claude API"]);

export const about = [
  "I started building for the web in 2021, shipping a website for an EdTech startup with its founding team. Since then I’ve gone deep on both ends: React and Next.js on the front, Node.js, NestJS and PostgreSQL on the back, and lately LLMs wired into real products.",
  "I care about the details people notice: loading and empty states, fast pages, and flows that don’t make anyone think twice. I also like hard problems. I’m 5-star in C++ on HackerRank, and as IT Club president I ran a DSA hackathon for about 100 students.",
  "Away from the keyboard I lift: I’ve won bronze twice in powerlifting, in the 83 kg class.",
];

export const education = {
  degree: "Bachelor of Computer Applications (BCA)",
  school: "Kashi Institute of Management and Science (MGKVP), Varanasi",
  period: "2023 – 2026",
};

export const certificates: LinkItem[] = [
  { label: "IoT Workshop, IIT BHU Varanasi", href: "/images/1636803700214.jpeg" },
  { label: "Python Programming", href: "/images/1631298942127.pdf" },
  { label: "Dart Programming", href: "/images/1622003128042.jpeg" },
];

export const achievements = [
  {
    id: "hackerrank",
    title: "HackerRank 5-star in C++, 3-star in Python",
    text: "Problem solving and data structures & algorithms.",
  },
  {
    id: "club",
    title: "President, IT Club (BCA Dept., 2024)",
    text: "Organized a DSA hackathon for about 100 students: problem sets, coordination and judging.",
  },
  {
    id: "powerlifting",
    title: "Two-time bronze medalist in powerlifting (83 kg)",
    text: "UP State-Level Championship and the IIT BHU All-India Sports Festival.",
  },
];
