import type { ReactNode } from "react";

const marks = {
  theatre: <><path d="M4 19V9a8 8 0 0 1 16 0v10H4Zm3 0V9a5 5 0 0 1 10 0v10M2 22h20"/><path d="M7 16c3-2 3.5-5 3.5-8m6.5 8c-3-2-3.5-5-3.5-8M12 14v3"/></>,
  journal: <><path d="M12 6.4C9 4.5 5.7 4.4 3 5v13c3-.7 6.1-.5 9 1.4 2.9-1.9 6-2.1 9-1.4V5c-2.7-.6-6-.5-9 1.4v13Z"/><path d="M6 8.4c1.4-.1 2.7.2 3.6.6M6 12c1.4-.1 2.7.2 3.6.6m4.8-3.6c.9-.4 2.2-.7 3.6-.6m-3.6 4.2c.9-.4 2.2-.7 3.6-.6"/></>,
  map: <><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/></>,
  hint: <><path d="M10 17v-.8c0-1.2-3.6-2.7-3.6-6.2a5.6 5.6 0 1 1 11.2 0c0 3.5-3.6 5-3.6 6.2v.8m-4 0h4m-3.7 3h3.4M12 7.5v4"/></>,
  sound: <><path d="M4 9v6h4l5 4V5L8 9H4Zm12-.5a5 5 0 0 1 0 7m2.5-9.4a8.5 8.5 0 0 1 0 11.8"/></>,
  mute: <><path d="M4 9v6h4l5 4V5L8 9H4Zm12 1 4 4m0-4-4 4"/></>,
  settings: <><path d="M3 7h18M3 17h18"/><circle cx="8" cy="7" r="2.6" fill="var(--icon-fill, #1d1916)"/><circle cx="16" cy="17" r="2.6" fill="var(--icon-fill, #1d1916)"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  inspect: <><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/></>,
  note: <><path d="M5 3h9l5 5v13H5V3Zm9 0v5h5M8 12h8m-8 4h6"/></>,
  drawer: <><rect x="3" y="6" width="18" height="12" rx="1"/><path d="M3 10h18m-11 3h4"/></>,
  check: <path d="m5 12 4 4 10-9"/>,
  photo: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m3 16 4-4 4 4 4-6 6 7"/></>,
  dial: <><circle cx="12" cy="12" r="8.5"/><path d="M12 12l3-4M12 5v1m7 6h-1m-6 7v-1m-7-6h1"/></>,
  arrow: <path d="M12 21V3m-6 6 6-6 6 6"/>,
  download: <path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>,
  KEY: <><circle cx="8" cy="8" r="4.4"/><path d="m11 11 8 8m-3-3 2.4-2.4m-.8 4 2.4-2.4"/></>,
  BELL: <><path d="M4 17h16c-2.2-1.8-2.7-3.3-2.7-7A5.3 5.3 0 0 0 12 4.7 5.3 5.3 0 0 0 6.7 10c0 3.7-.5 5.2-2.7 7Zm6 2.5a2.3 2.3 0 0 0 4 0M12 3v1.7"/></>,
  MOON: <path d="M20.5 14.4A8.7 8.7 0 0 1 9.6 3.5 8.8 8.8 0 1 0 20.5 14.4Z"/>,
  CROWN: <><path d="m4 8 4.5 4L12 6l3.5 6L20 8l-1.6 9H5.6L4 8Zm1.7 11h12.6"/><circle cx="4" cy="7" r=".8"/><circle cx="12" cy="5" r=".8"/><circle cx="20" cy="7" r=".8"/></>,
  STAR: <path d="m12 3 2.6 5.6 6.2.8-4.5 4.3 1.1 6.2-5.4-3-5.4 3 1.1-6.2-4.5-4.3 6.2-.8L12 3Z"/>,
  ROSE: <><path d="M12 15c-4 0-6-2.5-6-5.3 0-2 1-3.8 2.9-4.2c.9-2 4.8-2.7 6.3-.3 2.2.5 3 2.3 3 4.2C18.2 12.8 15.5 15 12 15Zm0 0v6m0-2c-1.4-1.7-3.8-2.4-5.6-2.6m5.6.8c1.4-1.8 3.4-2.5 5.1-2.8M9 5.6c-1.3 2.7 1.5 4.8 3 4.4 1.4-.3 2-1.7 1.2-2.5m2-2.3c2 3.5-.5 7.5-3.6 7.5"/></>,
  MASK: <><path d="M3 5c3.3 0 6 1 9 2 3-1 5.7-2 9-2l-1 7.5c-.4 3-2.5 4.9-5.1 4.9-1.5 0-2.3-.7-2.9-1.4-.6.7-1.4 1.4-2.9 1.4-2.6 0-4.7-1.9-5.1-4.9L3 5Z"/><path d="M6.7 10.2c1.4-.5 2.8-.2 3.7.9-.8 1.3-2.3 1.7-3.5.9m10.4-1.8c-1.4-.5-2.8-.2-3.7.9.8 1.3 2.3 1.7 3.5.9"/></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof marks;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {marks[name]}
    </svg>
  );
}
