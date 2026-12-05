import Image from "next/image";
import portrait from "@/assets/portrait.png";

/** Deepak's face in a glass ring, with an optional "online" dot. Decorative: the label sits next to it. */
export function AgentAvatar({ size = 36, live = false, className = "" }: { size?: number; live?: boolean; className?: string }) {
  return (
    <span className={`agent-avatar ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <span className="agent-avatar-clip">
        <Image src={portrait} alt="" sizes={`${Math.round(size * 1.9)}px`} className="agent-avatar-img" />
      </span>
      {live && <span className="agent-avatar-dot" />}
    </span>
  );
}
