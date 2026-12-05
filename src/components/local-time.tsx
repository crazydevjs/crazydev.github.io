"use client";

import { useSyncExternalStore } from "react";

const format = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Kolkata",
});

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
}

/** Current time in Bengaluru. Rendered only in the browser, so prerendering never reads the clock. */
export function LocalTime() {
  const time = useSyncExternalStore(
    subscribe,
    () => format.format(new Date()),
    () => null,
  );
  return (
    <span className="tabular-nums">
      {time ?? "--:--"} <abbr title="India Standard Time" className="no-underline">IST</abbr>
    </span>
  );
}
