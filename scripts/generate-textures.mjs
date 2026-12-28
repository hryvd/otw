import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const rootDir = path.resolve(import.meta.dirname, "..");
const outDir = path.join(rootDir, "public", "brand", "textures");
fs.mkdirSync(outDir, { recursive: true });

// Read the exact OTW SVG logo paths from the brand kit
const lightBgSvgPath = path.join(rootDir, "public", "brand", "otw-logo-light-bg.svg");
const rawLogoSvg = fs.readFileSync(lightBgSvgPath, "utf8");
const innerLogoPaths = rawLogoSvg
  .replace(/^<svg[^>]*>/, "")
  .replace(/<\/svg>\s*$/, "");

/**
 * Generates high-resolution side livery PNG (2048 x 1024) mapped across:
 *   X: -2.20m (rear) to +2.20m (front) -> total 4.40m mapped across width 2048px
 *   Y:  0.28m (rocker bottom) to 1.98m (roofline) -> total 1.70m mapped across height 1024px
 *
 * side = "right" (+Z facing camera in hero 3/4 view: rear is LEFT (u=0), front is RIGHT (u=2048))
 * side = "left"  (-Z opposite side: front is LEFT (u=0), rear is RIGHT (u=2048), logo still reads L->R!)
 */
function buildSideLiverySvg(side) {
  const W = 2048;
  const H = 1024;

  // Convert physical van coordinates (x in [-2.20, +2.20], y in [0.28, 1.98]) to SVG pixels
  const xToPx = (x) => {
    const t = (x - -2.2) / 4.4; // 0 at rear, 1 at front
    return side === "right" ? t * W : (1 - t) * W;
  };
  const yToPx = (y) => {
    const t = (y - 0.28) / 1.7; // 0 at bottom, 1 at roof
    return (1 - t) * H;
  };

  // Helper to generate smooth SVG path for a rising rear stripe
  // Matches l300-side-decal.png: horizontal across front & sliding door, rising smoothly
  // just over the top of the rear wheel arch toward the rear taillight!
  function stripePath(yBase, yRearEnd, thicknessMeters) {
    const dy = (thicknessMeters / 1.7) * H;
    const pts = [];
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = -2.19 + u * (2.17 - -2.19);
      let y = yBase;
      if (x < -0.25) {
        const r = Math.min(1, (-0.25 - x) / (2.19 - 0.25));
        const ease = Math.pow(r, 1.42);
        y = yBase + (yRearEnd - yBase) * ease;
      }
      pts.push([xToPx(x), yToPx(y)]);
    }
    const topStr = pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"}${p[0].toFixed(1)},${(p[1] - dy / 2).toFixed(1)}`)
      .join(" ");
    const botStr = [...pts]
      .reverse()
      .map((p) => `L${p[0].toFixed(1)},${(p[1] + dy / 2).toFixed(1)}`)
      .join(" ");
    return `${topStr} ${botStr} Z`;
  }

  // Wheel arch cutouts (rear axle x=-1.04, front axle x=+1.36, center y=0.37, arch radius 0.43m)
  const rxArch = (0.435 / 4.4) * W;
  const ryArch = (0.435 / 1.7) * H;
  const rearWheelCx = xToPx(-1.04);
  const frontWheelCx = xToPx(1.36);
  const wheelCy = yToPx(0.37);

  // Sliding door spans x = -0.46 to +0.75 (center = +0.145). Center OTW logo cleanly inside it!
  const logoCx = xToPx(0.145);
  const logoCy = yToPx(0.83);
  const logoWidthPx = (0.94 / 4.4) * W;
  const logoScale = logoWidthPx / 1100;
  const logoHeightPx = 515 * logoScale;
  const logoTx = logoCx - logoWidthPx / 2 - 140 * logoScale;
  const logoTy = logoCy - logoHeightPx / 2 - 130 * logoScale;

  // Panel seam lines (doors & cab line)
  const frontDoorFrontTopX = xToPx(1.74);
  const bPillarX = xToPx(0.75);
  const cPillarX = xToPx(-0.46);
  const doorTopY = yToPx(1.88);
  const doorBotY = yToPx(0.34);
  const frontSeamStartX = xToPx(1.93);
  const frontSeamStartY = yToPx(1.16);
  const frontSeamEndX = xToPx(1.66);
  const frontSeamEndY = yToPx(0.56);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <mask id="wheel-cutout">
      <rect width="${W}" height="${H}" fill="white"/>
      <ellipse cx="${rearWheelCx.toFixed(1)}" cy="${wheelCy.toFixed(1)}" rx="${rxArch.toFixed(1)}" ry="${ryArch.toFixed(1)}" fill="black"/>
      <ellipse cx="${frontWheelCx.toFixed(1)}" cy="${wheelCy.toFixed(1)}" rx="${rxArch.toFixed(1)}" ry="${ryArch.toFixed(1)}" fill="black"/>
    </mask>
  </defs>

  <!-- Crisp panel seam accents (subtle automotive realism) -->
  <g stroke="#1A222E" stroke-opacity="0.48" stroke-width="5" fill="none" stroke-linecap="round">
    <line x1="${bPillarX.toFixed(1)}" y1="${doorTopY.toFixed(1)}" x2="${bPillarX.toFixed(1)}" y2="${doorBotY.toFixed(1)}"/>
    <line x1="${cPillarX.toFixed(1)}" y1="${doorTopY.toFixed(1)}" x2="${cPillarX.toFixed(1)}" y2="${doorBotY.toFixed(1)}"/>
    <line x1="${cPillarX.toFixed(1)}" y1="${doorTopY.toFixed(1)}" x2="${frontDoorFrontTopX.toFixed(1)}" y2="${doorTopY.toFixed(1)}"/>
    <line x1="${frontSeamStartX.toFixed(1)}" y1="${frontSeamStartY.toFixed(1)}" x2="${frontSeamEndX.toFixed(1)}" y2="${frontSeamEndY.toFixed(1)}" stroke-opacity="0.62" stroke-width="6"/>
  </g>

  <!-- OTW Three Rising Stripes: Go Green #00FF78, Sky Cyan #00D5FF, Drive Amber #FFB000 -->
  <g mask="url(#wheel-cutout)">
    <path d="${stripePath(0.545, 1.07, 0.044)}" fill="#00FF78"/>
    <path d="${stripePath(0.482, 0.995, 0.044)}" fill="#00D5FF"/>
    <path d="${stripePath(0.419, 0.92, 0.044)}" fill="#FFB000"/>
  </g>

  <!-- Exact Brand Kit OTW Logo on Sliding Door (always readable left-to-right!) -->
  <g transform="translate(${logoTx.toFixed(1)}, ${logoTy.toFixed(1)}) scale(${logoScale.toFixed(5)})">
    ${innerLogoPaths}
  </g>
</svg>`;
}

/**
 * Generates crisp front nose OTW emblem PNG (1024 x 512, transparent background)
 */
function buildFrontBadgeSvg() {
  const W = 1024;
  const H = 512;
  const scale = 0.78;
  const tx = (W - 1100 * scale) / 2 - 140 * scale;
  const ty = (H - 515 * scale) / 2 - 130 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <g transform="translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale})">
    ${innerLogoPaths}
  </g>
</svg>`;
}

/**
 * Generates crisp Philippine-style OTW License Plate PNG (1024 x 340)
 */
function buildPlateSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="340" viewBox="0 0 1024 340">
  <rect x="8" y="8" width="1008" height="324" rx="28" fill="#F5F7FA" stroke="#18202B" stroke-width="14"/>
  <!-- Top 3-color micro accent strip -->
  <rect x="44" y="28" width="312" height="14" rx="7" fill="#00FF78"/>
  <rect x="356" y="28" width="312" height="14" rx="7" fill="#00D5FF"/>
  <rect x="668" y="28" width="312" height="14" rx="7" fill="#FFB000"/>
  <!-- Bolt holes -->
  <circle cx="90" cy="170" r="14" fill="#CBD5E1" stroke="#64748B" stroke-width="4"/>
  <circle cx="934" cy="170" r="14" fill="#CBD5E1" stroke="#64748B" stroke-width="4"/>
  <!-- Bold OTW lettering -->
  <text x="512" y="226" text-anchor="middle" font-family="Arial Black, Impact, Poppins, sans-serif" font-weight="900" font-size="184" letter-spacing="14" fill="#0B0F17">OTW</text>
  <text x="512" y="294" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="10" fill="#475569">OWN THE WAY</text>
</svg>`;
}

/**
 * Generates Rear Tailgate OTW decal PNG (1024 x 512, transparent background)
 */
function buildRearBadgeSvg() {
  const W = 1024;
  const H = 512;
  const scale = 0.56;
  const tx = (W - 1100 * scale) / 2 - 140 * scale;
  const ty = 44 - 130 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <g transform="translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale})">
    ${innerLogoPaths}
  </g>
  <rect x="190" y="380" width="214" height="22" rx="11" fill="#00FF78"/>
  <rect x="405" y="380" width="214" height="22" rx="11" fill="#00D5FF"/>
  <rect x="620" y="380" width="214" height="22" rx="11" fill="#FFB000"/>
  <text x="512" y="458" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="42" letter-spacing="8" fill="#1E293B">OWN THE WAY · +63 962 825 8762</text>
</svg>`;
}

async function run() {
  const outputs = [
    ["l300-side-right.png", buildSideLiverySvg("right")],
    ["l300-side-left.png", buildSideLiverySvg("left")],
    ["l300-front-badge.png", buildFrontBadgeSvg()],
    ["l300-plate.png", buildPlateSvg()],
    ["l300-rear-badge.png", buildRearBadgeSvg()],
  ];

  for (const [filename, svg] of outputs) {
    const dest = path.join(outDir, filename);
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(dest);
    const stat = fs.statSync(dest);
    console.log(`Generated ${filename} (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
