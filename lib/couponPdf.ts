/** Black, gold and crimson hang-tag coupon PDF, shared by the public coupon page. Uses only built-in PDF fonts (no ₹ glyph, so "Rs."). */

export type CouponShop = { name: string; tagline?: string; phone: string; address: string; instagram: string };
export type CouponPdfData = { code: string; percentage: number; minOrder: number; expiry: string | null; personal: boolean };

const PAGE = "#050505";
const INK = "#0B0A09"; // keep in step with the logo background in CouponView
const GOLD = "#D4AF37";
const GOLD_DEEP = "#8A6C1F";
const GOLD_SOFT = "#F0DAA0";
const IVORY = "#F3EAD3";
const CRIMSON = "#A3202B";
const MUTED = "#A8A193";

const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const inr = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

/** Draws the coupon as a vector PDF hang tag (210 × 105 mm). `logo` is a PNG data URL (transparent corners) or null. */
export function buildCouponPdf(JsPDF: typeof import("jspdf").jsPDF, shop: CouponShop, c: CouponPdfData, customerName: string, logo: string | null) {
  const doc = new JsPDF({ orientation: "landscape", unit: "mm", format: [210, 105] });
  const W = 210;
  const H = 105;

  // jsPDF's centring ignores charSpace, so centre spaced text by hand.
  const spaced = (text: string, cx: number, y: number, space: number) => {
    const w = doc.getTextWidth(text) + space * (text.length - 1);
    doc.text(text, cx - w / 2, y, { charSpace: space });
  };
  const diamond = (x: number, y: number, r: number) => {
    doc.setFillColor(CRIMSON);
    doc.setDrawColor(GOLD);
    doc.setLineWidth(0.2);
    doc.lines([[r, -r], [r, r], [-r, r], [-r, -r]], x - r, y, [1, 1], "FD", true);
  };
  const rule = (x1: number, y1: number, x2: number, y2: number, colour = GOLD_DEEP, width = 0.2) => {
    doc.setDrawColor(colour);
    doc.setLineWidth(width);
    doc.line(x1, y1, x2, y2);
  };
  // Tag outline with the two left corners clipped, inset by `d` from the outer edge.
  const tagPts = (d: number): [number, number][] => {
    const l = 9 + d;
    const t = 7 + d;
    const r = W - 7 - d;
    const b = H - 7 - d;
    const cut = 15 - d * 0.6;
    return [[l + cut, t], [r, t], [r, b], [l + cut, b], [l, b - cut], [l, t + cut]];
  };
  const tag = (d: number, style: "F" | "S" | "FD") => {
    const pts = tagPts(d);
    const steps = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
    doc.lines(steps, pts[0][0], pts[0][1], [1, 1], style, true);
  };

  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  // A horizontal rule shaded like gold foil: dark at the ends, bright in the middle.
  const foilLine = (x1: number, x2: number, y: number, width = 0.45) => {
    const dark = rgb(GOLD_DEEP);
    const bright = rgb("#F6E7B4");
    const n = 48;
    doc.setLineWidth(width);
    for (let i = 0; i < n; i++) {
      const t = Math.sin((Math.PI * (i + 0.5)) / n);
      const [r, g, b] = dark.map((d, k) => Math.round(d + (bright[k] - d) * t));
      doc.setDrawColor(r, g, b);
      const a = x1 + ((x2 - x1) * i) / n;
      const z = x1 + ((x2 - x1) * (i + 1)) / n + 0.05;
      doc.line(a, y, z, y);
    }
  };

  // Page and tag with a double gold rule
  doc.setFillColor(PAGE);
  doc.rect(0, 0, W, H, "F");
  doc.setFillColor(INK);
  doc.setDrawColor(GOLD);
  doc.setLineWidth(0.8);
  tag(0, "FD");
  // Fine diamond lattice, like woven cloth: a dark gold so faint it only reads as texture.
  // Each diagonal is trimmed to the tag outline by hand (the polygon is convex and runs clockwise).
  const poly = tagPts(2.4);
  doc.setDrawColor("#2B2210");
  doc.setLineWidth(0.12);
  const diagonal = (x1: number, y1: number, x2: number, y2: number) => {
    let t0 = 0;
    let t1 = 1;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      const nx = ay - by; // inward-pointing normal of this edge
      const ny = bx - ax;
      const num = nx * (x1 - ax) + ny * (y1 - ay);
      const den = nx * (x2 - x1) + ny * (y2 - y1);
      if (den === 0) {
        if (num < 0) return;
      } else {
        const t = -num / den;
        if (den > 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
      }
    }
    if (t0 < t1) doc.line(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0, x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1);
  };
  for (let k = -H; k < W; k += 3.2) {
    diagonal(k, 0, k + H, H);
    diagonal(k, H, k + H, 0);
  }
  doc.setDrawColor(GOLD_DEEP);
  doc.setLineWidth(0.25);
  tag(2.4, "S");

  // Corner brackets on the right-hand corners of the inner frame
  doc.setDrawColor(GOLD);
  doc.setLineWidth(0.5);
  const bx = W - 7 - 2.4 - 1.6;
  const by = 7 + 2.4 + 1.6;
  const bb = H - 7 - 2.4 - 1.6;
  doc.lines([[-5, 0], [0, 5]], bx, by, [1, 1], "S");
  doc.lines([[-5, 0], [0, -5]], bx, bb, [1, 1], "S");

  // Eyelet and crimson cord
  const eyeX = 18;
  const eyeY = H / 2;
  doc.setFillColor(PAGE);
  doc.setDrawColor(GOLD);
  doc.setLineWidth(1.1);
  doc.circle(eyeX, eyeY, 2.6, "FD");
  doc.setDrawColor(CRIMSON);
  doc.setLineWidth(0.55);
  // One soft loop: out over the top of the tag's edge and back underneath.
  doc.lines([[-5, -7, -15, -7, -15, 0]], eyeX, eyeY, [1, 1], "S");
  doc.lines([[0, 7, 10, 7, 15, 0]], eyeX - 15, eyeY, [1, 1], "S");

  // Left panel: logo, shop name, tagline
  const cx = 50;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(GOLD);
  spaced("PRIVILEGE CARD", cx, 18, 1.2);
  if (logo) {
    doc.addImage(logo, "PNG", cx - 17, 23.5, 34, 34);
    doc.setDrawColor(GOLD);
    doc.setLineWidth(0.4);
    doc.circle(cx, 40.5, 18.3, "S");
    doc.setDrawColor(GOLD_DEEP);
    doc.setLineWidth(0.15);
    doc.circle(cx, 40.5, 20, "S");
  }
  doc.setFont("times", "normal");
  doc.setTextColor(GOLD_SOFT);
  let size = 15;
  doc.setFontSize(size);
  const name = shop.name.toUpperCase();
  // Shrink long shop names until they fit the panel with their letter spacing.
  while (size > 8 && doc.getTextWidth(name) + 0.9 * (name.length - 1) > 52) doc.setFontSize(--size);
  spaced(name, cx, 70, 0.9);
  if (shop.tagline) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.6);
    doc.setTextColor(MUTED);
    spaced(shop.tagline.toUpperCase(), cx, 76, 0.8);
  }
  foilLine(cx - 18, cx - 3, 81.5, 0.3);
  foilLine(cx + 3, cx + 18, 81.5, 0.3);
  diamond(cx, 81.5, 1.1);
  doc.setFont("times", "italic");
  doc.setFontSize(9.5);
  doc.setTextColor(IVORY);
  doc.text(doc.splitTextToSize(customerName ? `Reserved for ${customerName}` : "With our compliments", 54)[0], cx, 89, { align: "center" });

  // Stitched divider
  doc.setLineDashPattern([1.4, 1.2], 0);
  rule(80, 15, 80, H - 15, GOLD, 0.3);
  doc.setLineDashPattern([], 0);

  // Offer, centred in the right-hand panel
  const left = 90;
  const right = W - 17;
  const mid = (left + right) / 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(GOLD);
  spaced(c.personal ? "A PERSONAL PRIVILEGE" : "AN EXCLUSIVE PRIVILEGE", mid, 18, 1.3);

  const pct = String(c.percentage);
  doc.setFont("times", "normal");
  doc.setFontSize(62);
  const numW = doc.getTextWidth(pct);
  doc.setFontSize(20);
  const sideW = doc.getTextWidth("OFF") + 2.4;
  const startX = mid - (numW + 4 + sideW) / 2;
  doc.setTextColor(GOLD);
  doc.setFontSize(62);
  doc.text(pct, startX, 40);
  doc.setFontSize(26);
  doc.text("%", startX + numW + 4, 31);
  doc.setFontSize(18);
  doc.setTextColor(IVORY);
  doc.text("OFF", startX + numW + 4, 40, { charSpace: 1.2 });

  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  doc.setTextColor(MUTED);
  doc.text(c.minOrder > 0 ? `on your purchase of Rs. ${inr(c.minOrder)} and above` : "on your next purchase with us", mid, 48, { align: "center" });

  // Code band
  doc.setFillColor("#16120B");
  doc.rect(left, 53, right - left, 18, "F");
  foilLine(left, right, 53, 0.5);
  foilLine(left, right, 71, 0.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.setTextColor(GOLD);
  spaced("PRIVILEGE CODE", mid, 58.5, 1);
  doc.setFont("courier", "bold");
  doc.setFontSize(19);
  doc.setTextColor(GOLD_SOFT);
  spaced(c.code, mid, 67, 1.4);

  // Validity, terms, contact
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(IVORY);
  spaced(c.expiry ? `VALID TILL ${fmtDate(c.expiry).toUpperCase()}` : "NO EXPIRY", mid, 77.5, 0.6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(MUTED);
  const terms = `Present this code at the billing counter. ${c.personal ? "Valid only for the mobile number it was sent to." : "Cannot be combined with other offers."}`;
  doc.text(terms, mid, 82.5, { align: "center" });
  foilLine(left, right, 85.5, 0.25);
  const contact = [shop.address, [shop.phone && `Ph: ${shop.phone}`, shop.instagram && `Instagram: @${shop.instagram}`].filter(Boolean).join("   |   ")]
    .filter(Boolean)
    .map((l) => doc.splitTextToSize(l as string, right - left)[0]);
  doc.text(contact, mid, 89.5, { align: "center", lineHeightFactor: 1.4 });

  return doc;
}

export const couponPdfFileName = (shop: CouponShop, c: CouponPdfData) =>
  `${shop.name.replace(/[^A-Za-z0-9]+/g, "-")}-${c.code}.pdf`;
