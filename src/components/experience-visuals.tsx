import type { ComponentType } from "react";
import {
  CalendarCheck,
  ClipboardList,
  Globe,
  ListChecks,
  Mic,
  PenTool,
  Sparkles,
  Stethoscope,
  Truck,
  type LucideProps,
} from "lucide-react";

type Step = { icon: ComponentType<LucideProps>; title: string; note: string };

function Caption({ children }: { children: string }) {
  return <figcaption className="mb-5 text-sm font-medium text-fg">{children}</figcaption>;
}

function Flow({ caption, steps }: { caption: string; steps: Step[] }) {
  return (
    <figure>
      <Caption>{caption}</Caption>
      <ol className="relative space-y-4">
        <span className="flow-line" aria-hidden="true" />
        {steps.map(({ icon: Icon, title, note }) => (
          <li key={title} className="relative flex items-center gap-4">
            <span className="node">
              <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[0.9375rem] font-medium text-fg">{title}</span>
              <span className="block text-sm text-dim">{note}</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function AyurlokaVisual() {
  return (
    <Flow
      caption="How the AI Care Navigator moves a patient to a booking"
      steps={[
        { icon: ClipboardList, title: "Guided health assessment", note: "Works in guest mode too" },
        { icon: Sparkles, title: "Scored with OpenAI", note: "Each assessment gets a score" },
        { icon: Stethoscope, title: "Matching Vaidyas recommended", note: "Vaidyas are Ayurveda doctors" },
        { icon: CalendarCheck, title: "Straight into booking", note: "In-clinic, video or call consults" },
      ]}
    />
  );
}

const stages = ["Topic", "Research", "Brief", "Draft", "Review", "Publish"];
const couriers = ["Delhivery", "Shiprocket", "Blue Dart", "Trackon"];

export function MenotiVisual() {
  return (
    <div className="space-y-8">
      <figure>
        <Caption>The Content Writing agent, stage by stage</Caption>
        <ol className="grid grid-cols-3 gap-2">
          {stages.map((stage, i) => (
            <li
              key={stage}
              className="rounded-xl bg-white/[0.03] px-3 py-2.5 shadow-[inset_0_0_0_1px_rgb(176_196_255/0.1),inset_0_1px_0_rgb(255_255_255/0.05)]"
            >
              <span className="block text-[0.6875rem] text-dim tabular-nums">Stage {i + 1}</span>
              <span className="block text-sm font-medium text-fg">{stage}</span>
            </li>
          ))}
        </ol>
      </figure>

      <figure>
        <figcaption className="mb-3 flex items-center gap-2 text-sm font-medium text-fg">
          <Truck size={15} className="text-azure" aria-hidden="true" />
          Order Tracking agent integrations
        </figcaption>
        <ul className="flex flex-wrap gap-2">
          {couriers.map((c) => (
            <li key={c} className="chip">
              {c}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-dim">
          Status checks every 30 minutes, AWB validation, and an email or SMS to the customer at each delivery stage.
        </p>
      </figure>
    </div>
  );
}

export function InternalVisual() {
  const tools = [
    { icon: ListChecks, title: "Task requests", note: "CXO Ledger" },
    { icon: Mic, title: "Meeting recorder", note: "With transcripts" },
    { icon: PenTool, title: "Docs and canvas", note: "Shared, with undo/redo" },
    { icon: Globe, title: "Company website", note: "Built in Next.js" },
  ];
  return (
    <figure>
      <Caption>What I built for the team</Caption>
      <ul className="grid grid-cols-2 gap-2">
        {tools.map(({ icon: Icon, title, note }) => (
          <li
            key={title}
            className="rounded-xl bg-white/[0.03] p-4 shadow-[inset_0_0_0_1px_rgb(176_196_255/0.1),inset_0_1px_0_rgb(255_255_255/0.05)]"
          >
            <span className="node h-9 w-9">
              <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="mt-3 block text-[0.9375rem] font-medium text-fg">{title}</span>
            <span className="block text-sm text-dim">{note}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
