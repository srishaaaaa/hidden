"use client";

import React, { useState } from "react";
import { Copy, Check, Download, Loader2, MapPin, Phone, AtSign } from "lucide-react";
import { buildCouponPdf, couponPdfFileName } from "@/lib/couponPdf";

export type CouponCardData = {
  code: string;
  percentage: number;
  minOrder: number;
  expiry: string | null; // YYYY-MM-DD
  personal: boolean;
  status: "valid" | "expired" | "inactive" | "used_up";
};

type Shop = { name: string; tagline: string; phone: string; address: string; instagram: string };

const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const inr = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

const STATUS_TEXT: Record<Exclude<CouponCardData["status"], "valid">, string> = {
  expired: "This privilege has expired.",
  inactive: "This privilege is no longer active.",
  used_up: "This privilege has reached its usage limit.",
};

// Black, gold foil and the crimson of the hanger in the logo.
const FOIL = "bg-gradient-to-b from-[#FBEFC9] via-[#D4AF37] to-[#9C7A22] bg-clip-text text-transparent";
const FOIL_EDGE = "bg-[linear-gradient(135deg,#F8E7B9_0%,#A88426_28%,#5C4712_52%,#D4AF37_76%,#F8E7B9_100%)]";
const PAGE_BG = "bg-[radial-gradient(ellipse_at_top,#241A12_0%,#0C0A09_48%,#040404_100%)]";
const EYEBROW = "text-[9px] font-semibold uppercase tracking-[0.5em] text-[#D4AF37]";

// Hang-tag outline: clipped top corners on phones, clipped left corners on wider screens.
// The inner layers use slightly smaller cuts so the two gold rules stay parallel.
const TAG_OUTER =
  "[clip-path:polygon(44px_0,calc(100%-44px)_0,100%_44px,100%_100%,0_100%,0_44px)] md:[clip-path:polygon(56px_0,100%_0,100%_100%,56px_100%,0_calc(100%-56px),0_56px)]";
const TAG_MID =
  "[clip-path:polygon(40px_0,calc(100%-40px)_0,100%_40px,100%_100%,0_100%,0_40px)] md:[clip-path:polygon(52px_0,100%_0,100%_100%,52px_100%,0_calc(100%-52px),0_52px)]";
const TAG_INNER =
  "[clip-path:polygon(39px_0,calc(100%-39px)_0,100%_39px,100%_100%,0_100%,0_39px)] md:[clip-path:polygon(51px_0,100%_0,100%_100%,51px_100%,0_calc(100%-51px),0_51px)]";

// The logo file has a thin white rim; zooming slightly inside a circle hides it.
const LOGO_ZOOM = 1.09;

function Logo({ alt, className }: { alt: string; className: string }) {
  return (
    <span className={`relative block overflow-hidden rounded-full ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.png" alt={alt} className="h-full w-full object-cover" style={{ transform: `scale(${LOGO_ZOOM})` }} />
    </span>
  );
}

/** Loads the logo and shrinks it to a small JPEG so the PDF stays light. */
async function logoDataUrl(): Promise<string | null> {
  try {
    const img = new Image();
    img.src = "/icon.png";
    await img.decode();
    const size = 320;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#0B0A09"; // matches the ticket, so the round logo has no square edge
    ctx.fillRect(0, 0, size, size);
    // Same crop as <Logo>: trim the white rim around the round artwork.
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    const grown = size * LOGO_ZOOM;
    ctx.drawImage(img, (size - grown) / 2, (size - grown) / 2, grown, grown);
    return canvas.toDataURL("image/jpeg", 0.9);
  } catch {
    return null;
  }
}

async function downloadPdf(shop: Shop, c: CouponCardData, customerName: string) {
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), logoDataUrl()]);
  buildCouponPdf(jsPDF, shop, c, customerName, logo).save(couponPdfFileName(shop, c));
}

/** Small crimson diamond flanked by gold hairlines. */
function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`} aria-hidden>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF37]/70" />
      <span className="h-1.5 w-1.5 rotate-45 bg-[#A3202B] ring-1 ring-[#D4AF37]/70" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF37]/70" />
    </div>
  );
}

/** The card itself: a garment hang tag with a gold eyelet and a crimson cord. */
function Tag({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative w-full pt-8 md:pl-10 md:pt-0 ${className}`}>
      <div className="drop-shadow-[0_35px_60px_rgba(0,0,0,0.75)]">
        <div className={`p-[1.5px] ${FOIL_EDGE} ${TAG_OUTER}`}>
          <div className={`bg-[#0B0A09] p-[7px] ${TAG_OUTER}`}>
            <div className={`bg-[#D4AF37]/45 p-px ${TAG_MID}`}>
              <div className={`relative overflow-hidden bg-[#0B0A09] ${TAG_INNER}`}>
                {/* woven-cloth texture */}
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.018)_0px,rgba(255,255,255,0.018)_1px,transparent_1px,transparent_3px),repeating-linear-gradient(90deg,rgba(255,255,255,0.018)_0px,rgba(255,255,255,0.018)_1px,transparent_1px,transparent_3px)]" />
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cord and eyelet: top centre on phones, left centre on wider screens */}
      <svg aria-hidden viewBox="0 0 40 56" className="pointer-events-none absolute left-1/2 top-0 h-14 w-10 -translate-x-1/2 overflow-visible md:hidden">
        <path d="M20 52 C 2 36, 2 0, 20 0 C 38 0, 38 36, 20 52" fill="none" stroke="#A3202B" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <svg aria-hidden viewBox="0 0 88 60" className="pointer-events-none absolute left-[-24px] top-1/2 hidden h-[60px] w-[88px] -translate-y-1/2 overflow-visible md:block">
        <path d="M66 30 C 44 2, 0 2, 0 30 C 0 58, 44 58, 66 30" fill="none" stroke="#A3202B" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span aria-hidden className="absolute left-1/2 top-[46px] h-[18px] w-[18px] -translate-x-1/2 rounded-full border-[3px] border-[#D4AF37] bg-[#050505] shadow-[0_0_0_1px_#5C4712] md:left-[52px] md:top-1/2 md:translate-x-0 md:-translate-y-1/2" />
    </div>
  );
}

export default function CouponView({ shop, coupon, customerName }: { shop: Shop; coupon: CouponCardData | null; customerName: string }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!coupon) {
    return (
      <main className={`flex min-h-[100dvh] w-full items-center justify-center overflow-hidden p-6 ${PAGE_BG}`}>
        <Tag className="max-w-[380px] md:max-w-[460px]">
          <div className="relative px-8 pb-12 pt-14 text-center md:py-12">
            <Logo alt={`${shop.name} logo`} className="mx-auto mb-5 h-24 w-24 ring-1 ring-[#D4AF37] ring-offset-4 ring-offset-[#0B0A09]" />
            <h1 className={`font-serif text-2xl font-semibold ${FOIL}`}>Privilege not found</h1>
            <Ornament className="mx-auto my-4 w-32" />
            <p className="text-sm leading-relaxed text-[#B9B2A3]">Please check the link, or ask {shop.name} to send it again.</p>
          </div>
        </Tag>
      </main>
    );
  }

  const valid = coupon.status === "valid";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      await downloadPdf(shop, coupon, customerName);
    } catch {
      setError("Could not create the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const details = [
    { k: "Valid Till", v: coupon.expiry ? fmtDate(coupon.expiry) : "No expiry" },
    { k: "Minimum Bill", v: coupon.minOrder > 0 ? `₹${inr(coupon.minOrder)}` : "None" },
    { k: "Redeem At", v: "Billing counter" },
  ];

  return (
    // Upright hang tag on phones, lying on its side on wider screens.
    <main className={`relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-3 py-4 sm:p-6 ${PAGE_BG}`}>
      {/* soft gold glow behind the tag */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D4AF37]/10 blur-[120px]" />

      <Tag className="max-w-[390px] md:max-w-[960px]">
        <div className="relative flex flex-col md:flex-row md:pl-8">
          {/* ── Maison ── */}
          <div className="relative flex shrink-0 flex-col items-center justify-center px-6 pb-6 pt-12 text-center md:w-[35%] md:py-10">
            <p className={EYEBROW}>Privilege Card</p>
            <div className="relative mt-5">
              <div className="absolute -inset-[7px] rounded-full border border-[#D4AF37]/60" />
              <div className="absolute -inset-[13px] rounded-full border border-[#D4AF37]/20" />
              <Logo alt={`${shop.name} logo`} className="h-28 w-28 md:h-36 md:w-36" />
            </div>
            <h1 className={`mt-7 font-serif text-2xl font-semibold uppercase leading-tight tracking-[0.2em] ${FOIL}`}>{shop.name}</h1>
            {shop.tagline && (
              <p className="mt-2 text-[8.5px] font-medium uppercase tracking-[0.45em] text-[#B9B2A3]">{shop.tagline}</p>
            )}
            <Ornament className="mt-4 w-36" />
            <p className="mt-3 font-serif text-sm italic text-[#E9DDBF]">
              {customerName ? (
                <>Reserved for <span className="font-semibold not-italic text-[#FBEFC9]">{customerName}</span></>
              ) : (
                "With our compliments"
              )}
            </p>
          </div>

          {/* ── Stitched divider ── */}
          <div aria-hidden className="mx-6 border-t border-dashed border-[#D4AF37]/55 md:mx-0 md:my-6 md:border-l md:border-t-0" />

          {/* ── Offer ── */}
          <div className="relative flex min-w-0 flex-1 flex-col px-6 pb-7 pt-6 text-center md:px-10 md:py-9">
            <p className={EYEBROW}>{coupon.personal ? "A Personal Privilege" : "An Exclusive Privilege"}</p>

            <div className="mt-3 flex items-center justify-center gap-4">
              <span className={`font-serif text-[5.5rem] font-medium leading-none lining-nums md:text-[6.5rem] ${FOIL}`}>
                {coupon.percentage}
              </span>
              <span className="flex flex-col items-start font-serif leading-none text-[#F3EAD3]">
                <span className={`text-4xl ${FOIL}`}>%</span>
                <span className="mt-1.5 text-lg uppercase tracking-[0.4em]">Off</span>
              </span>
            </div>
            <p className="mt-1 font-serif text-[15px] italic text-[#B9B2A3]">
              {coupon.minOrder > 0 ? `on your purchase of ₹${inr(coupon.minOrder)} and above` : "on your next purchase with us"}
            </p>

            {/* Code */}
            <button
              type="button"
              onClick={copy}
              className="group mt-5 flex w-full items-center justify-between gap-3 border-y border-[#D4AF37]/60 bg-[#D4AF37]/[0.06] px-4 py-3 text-left transition-colors hover:bg-[#D4AF37]/[0.12]"
            >
              <span className="min-w-0">
                <span className="block text-[8.5px] font-semibold uppercase tracking-[0.4em] text-[#A88426]">Privilege Code</span>
                <span className="mt-1 block truncate font-mono text-[22px] font-bold tracking-[0.26em] text-[#FBEFC9]">{coupon.code}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 border border-[#D4AF37]/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E9CC8E] transition-colors group-hover:bg-[#D4AF37] group-hover:text-black">
                {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Copied" : "Copy"}
              </span>
            </button>

            {/* Details */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-[#D4AF37]/25">
              {details.map((d) => (
                <div key={d.k} className="px-2">
                  <p className="text-[8px] font-semibold uppercase tracking-[0.25em] text-[#A88426]">{d.k}</p>
                  <p className="mt-1 font-serif text-[13px] font-medium text-[#F3EAD3]">{d.v}</p>
                </div>
              ))}
            </div>

            {!valid && (
              <p role="status" className="mt-4 border border-[#A3202B] bg-[#A3202B]/20 px-3 py-2 text-xs font-semibold text-[#F6D5D8]">
                {STATUS_TEXT[coupon.status as Exclude<CouponCardData["status"], "valid">]}
              </p>
            )}

            <button
              type="button"
              onClick={download}
              disabled={busy || !valid}
              className="mt-5 flex w-full items-center justify-center gap-2 bg-gradient-to-r from-[#9C7A22] via-[#F0DAA0] to-[#9C7A22] py-3.5 text-[11px] font-bold uppercase tracking-[0.35em] text-black transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              {busy ? "Preparing…" : "Download Privilege"}
            </button>
            {error && <p className="mt-1.5 text-xs font-semibold text-red-400">{error}</p>}

            <p className="mt-3 text-[10.5px] leading-relaxed text-[#8E8778]">
              Present this code at the billing counter.{" "}
              {coupon.personal ? "Valid only for the mobile number it was sent to." : "Cannot be combined with other offers."}
            </p>

            {/* Contact */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-[#D4AF37]/15 pt-3 text-[10.5px] text-[#8E8778]">
              {shop.address && (
                <span className="flex items-center gap-1.5"><MapPin size={11} className="shrink-0 text-[#D4AF37]" /> {shop.address}</span>
              )}
              {shop.phone && (
                <span className="flex items-center gap-1.5"><Phone size={11} className="shrink-0 text-[#D4AF37]" /> {shop.phone}</span>
              )}
              {shop.instagram && (
                <span className="flex items-center gap-1.5"><AtSign size={11} className="shrink-0 text-[#D4AF37]" /> {shop.instagram}</span>
              )}
            </div>
          </div>
        </div>
      </Tag>
    </main>
  );
}
