import React from "react";

// Simple line drawings of each neckline (viewBox 60x42).
const PATHS: Record<string, string> = {
  "Round Neck": "M8 5 Q30 40 52 5",
  "V Neck": "M10 5 L30 36 L50 5",
  "Polo Collar": "M8 7 L22 29 L30 20 L38 29 L52 7 M30 20 V38 M26 24 h8",
  "Mandarin Collar": "M14 12 Q30 8 46 12 V20 Q30 16 14 20 Z M30 20 V38",
  "Spread Collar": "M5 8 L22 30 L30 18 L38 30 L55 8 L46 5 L30 14 L14 5 Z",
  "Button-Down Collar": "M8 7 L22 29 L30 20 L38 29 L52 7 M22 29 h0 M38 29 h0 M30 20 V38",
  Henley: "M10 6 Q30 34 50 6 M30 20 V38 M27 26 h6 M27 32 h6",
  Hooded: "M12 38 Q8 8 30 5 Q52 8 48 38 M20 38 Q30 18 40 38",
};

export default function NeckTypeIcon({ type, className = "w-14 h-10" }: { type: string; className?: string }) {
  // Custom (user-added) neck types have no drawing; show a generic neckline.
  const d = PATHS[type] ?? "M10 5 Q30 40 50 5 M24 28 L36 28";
  return (
    <svg viewBox="0 0 60 42" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
