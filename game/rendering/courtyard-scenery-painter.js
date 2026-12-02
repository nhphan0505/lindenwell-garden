// Full-bleed 4-season botanical conservatory estate scenery painter: rolling Cotswold hills,
// Victorian arched conservatory glasshouse facade, climbing-rose cedar pergola with glowing brass lanterns,
// lush clover meadow verges, curved limestone stepping stones, mossy Stone Well with perched robin,
// Villager Order Noticeboard, Striped-Awning Farmers' Market Stall, and Oak N-P-K Compost Bin.

import { SEASONS } from '../data/seasons-and-weather.js';
import { evaluateOrderProgress } from '../simulation/villager-orders-and-fair.js';

function drawTerracottaPot(ctx, x, y, season, isWinter = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(34, 24, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c86e42';
  ctx.strokeStyle = '#6f371c';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(12, -8);
  ctx.lineTo(9, 11);
  ctx.lineTo(-9, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#da8153';
  ctx.beginPath();
  ctx.roundRect(-14, -12, 28, 6, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = season.foliageBase;
  ctx.beginPath();
  ctx.arc(-5, -18, 8, 0, Math.PI * 2);
  ctx.arc(5, -17, 7.5, 0, Math.PI * 2);
  ctx.arc(0, -23, 8.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isWinter ? '#ffffff' : season.particleColors[0];
  ctx.beginPath();
  ctx.arc(-4, -22, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -20, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGardenBench(ctx, cx, y, isWinter = false) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.fillStyle = 'rgba(36, 24, 14, 0.24)';
  ctx.fillRect(-50, 13, 100, 8);
  ctx.fillStyle = '#9c7248';
  ctx.strokeStyle = '#53381f';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-46, -13, 92, 7.5);
  ctx.strokeRect(-46, -13, 92, 7.5);
  ctx.fillRect(-48, -3, 96, 8.5);
  ctx.strokeRect(-48, -3, 96, 8.5);
  ctx.fillStyle = '#6f4c2c';
  ctx.fillRect(-40, 5.5, 8, 10);
  ctx.fillRect(32, 5.5, 8, 10);
  if (isWinter) {
    ctx.fillStyle = 'rgba(245, 251, 255, 0.9)';
    ctx.beginPath();
    ctx.roundRect(-45, -14, 90, 4, 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLushFlowerBorder(ctx, x, y, dir, season) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  ctx.fillStyle = 'rgba(26, 36, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(66, -4, 84, 20, -0.06, 0, Math.PI * 2);
  ctx.fill();

  const fronds = [
    [14, -30, 34, 15, -0.75, season.foliageBase],
    [40, -38, 38, 16, -0.45, season.foliageLight],
    [72, -26, 36, 15, -0.2, season.foliageBase],
    [102, -14, 30, 13, 0.05, season.foliageLight],
    [28, -16, 32, 14, -0.35, season.foliageBase],
    [60, -10, 34, 14, -0.1, season.hedgeHighlight || season.foliageLight],
  ];
  for (const [fx, fy, rx, ry, rot, col] of fronds) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.strokeStyle = 'rgba(24, 44, 20, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawTerracottaPot(ctx, 28, -14, season, season.id === 'winter');

  const blooms = [
    [52, -34], [64, -27], [78, -20], [94, -14], [46, -18], [72, -12], [108, -10],
  ];
  for (let i = 0; i < blooms.length; i++) {
    const [bx, by] = blooms[i];
    ctx.fillStyle = season.particleColors[i % season.particleColors.length];
    ctx.strokeStyle = 'rgba(54, 34, 24, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = season.id === 'winter' ? '#b9e2ff' : '#ffe585';
    ctx.beginPath();
    ctx.arc(bx, by, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSteppingStonePath(ctx, points, isWinter, isAutumn) {
  for (const [sx, sy, rx, ry, rot] of points) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(34, 42, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(2, 3, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isWinter ? '#dce5ea' : isAutumn ? '#e0cca4' : '#e6ddc2';
    ctx.strokeStyle = isWinter ? '#8ca0ac' : '#968364';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 240, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-rx * 0.15, -ry * 0.15, rx * 0.55, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Paints the full-bleed sunlit botanical conservatory estate backdrop: rolling Cotswold hills,
 * Victorian arched glasshouse skyline, lush clover meadow verges, curved stepping stones,
 * cobblestone-curbed gravel parterre, climbing-rose cedar pergola, and warm brass lanterns.
 */
export function buildCourtyardBackdropCanvas(width, height, seasonId) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  const season = SEASONS[seasonId] || SEASONS.spring;
  const isWinter = seasonId === 'winter';
  const isAutumn = seasonId === 'autumn';
  const w = width;
  const h = height;

  // 1. Painterly 4-season sky, rolling Cotswold hills, orchard canopy & grand Victorian Conservatory Pavilion
  const wallY = 122;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, wallY);
  if (isWinter) {
    skyGrad.addColorStop(0, '#5a80a4');
    skyGrad.addColorStop(0.55, '#9ec2da');
    skyGrad.addColorStop(1, '#e1f0f8');
  } else if (isAutumn) {
    skyGrad.addColorStop(0, '#c8683c');
    skyGrad.addColorStop(0.5, '#eca85b');
    skyGrad.addColorStop(1, '#fae4a6');
  } else if (seasonId === 'summer') {
    skyGrad.addColorStop(0, '#6dbce6');
    skyGrad.addColorStop(0.6, '#bee7f4');
    skyGrad.addColorStop(1, '#fff3cd');
  } else {
    skyGrad.addColorStop(0, '#8bc8e6');
    skyGrad.addColorStop(0.58, '#d4eedc');
    skyGrad.addColorStop(1, '#fcf4d4');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, wallY + 6);

  // Soft sunlit sky clouds / aurora glow
  if (isWinter) {
    const aurora = ctx.createLinearGradient(w * 0.15, 22, w * 0.85, 80);
    aurora.addColorStop(0, 'rgba(130, 232, 212, 0)');
    aurora.addColorStop(0.35, 'rgba(138, 240, 224, 0.24)');
    aurora.addColorStop(0.65, 'rgba(182, 218, 255, 0.22)');
    aurora.addColorStop(1, 'rgba(130, 232, 212, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 14, w, 66);
  } else {
    const sunHalo = ctx.createRadialGradient(w * 0.22, 58, 12, w * 0.22, 58, 210);
    sunHalo.addColorStop(0, isAutumn ? 'rgba(255, 238, 168, 0.72)' : 'rgba(255, 252, 226, 0.65)');
    sunHalo.addColorStop(1, 'rgba(255, 245, 200, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, w, wallY);

    ctx.fillStyle = isAutumn ? 'rgba(255, 234, 186, 0.42)' : 'rgba(255, 254, 246, 0.56)';
    for (const [cx, cy, rx, ry] of [
      [180, 56, 62, 16],
      [230, 52, 48, 14],
      [980, 54, 68, 17],
      [1045, 58, 52, 14],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far & near rolling botanical hills
  ctx.fillStyle = isWinter ? '#8ca8b8' : isAutumn ? '#b57b48' : '#7ea878';
  ctx.beginPath();
  ctx.moveTo(0, wallY);
  for (let hx = 0; hx <= w; hx += 64) {
    ctx.lineTo(hx, 76 + Math.sin(hx * 0.0048) * 14 + Math.cos(hx * 0.011) * 6);
  }
  ctx.lineTo(w, wallY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isWinter ? '#6c8d9e' : isAutumn ? '#945d32' : '#5c8c54';
  ctx.beginPath();
  ctx.moveTo(0, wallY);
  for (let hx = 0; hx <= w; hx += 48) {
    ctx.lineTo(hx, 92 + Math.cos(hx * 0.0068 + 1.1) * 10);
  }
  ctx.lineTo(w, wallY);
  ctx.closePath();
  ctx.fill();

  // Painterly flowering orchard trees & cypress silhouettes flanking left & right (leaving center dome wide open!)
  const drawOrchardTree = (tx, ty, scale, colA, colB, blossomCol) => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(-5, -16, 10, 26);
    const puffs = [
      [-26, -24, 24, colA],
      [26, -22, 23, colA],
      [0, -36, 28, colB],
      [-14, -14, 20, colB],
      [16, -14, 20, colA],
    ];
    for (const [px, py, pr, col] of puffs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = blossomCol;
    for (const [bx, by] of [
      [-24, -28], [-8, -42], [10, -34], [26, -24], [-12, -18], [16, -16], [0, -24],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const treeA = isWinter ? '#4c706b' : isAutumn ? '#b94426' : '#3d763e';
  const treeB = isWinter ? '#6b948e' : isAutumn ? '#e2882b' : '#5ea150';
  const treeBlossom = isWinter ? '#eef7ff' : isAutumn ? '#ffd45e' : '#ffdbe6';
  for (const [tx, ty, sc] of [
    [68, wallY - 6, 1.05],
    [176, wallY - 2, 0.92],
    [282, wallY - 4, 0.86],
    [998, wallY - 4, 0.86],
    [1104, wallY - 2, 0.94],
    [1212, wallY - 6, 1.05],
  ]) {
    drawOrchardTree(tx, ty, sc, treeA, treeB, treeBlossom);
  }

  // UNOBSTRUCTED GRAND VICTORIAN ARCHED GLASS CONSERVATORY PAVILION (centerpiece estate silhouette!)
  ctx.save();
  const domeCx = w * 0.5;
  const wingW = 470;
  const wingTop = wallY - 46;
  const ironStroke = isWinter ? '#3e5e6c' : '#375447';

  // Side glass wings
  const wingGlass = ctx.createLinearGradient(domeCx, wingTop, domeCx, wallY);
  wingGlass.addColorStop(0, isWinter ? 'rgba(220, 245, 255, 0.82)' : isAutumn ? 'rgba(255, 236, 186, 0.78)' : 'rgba(235, 252, 246, 0.78)');
  wingGlass.addColorStop(1, isWinter ? 'rgba(154, 198, 218, 0.65)' : isAutumn ? 'rgba(232, 184, 118, 0.62)' : 'rgba(176, 220, 200, 0.62)');
  ctx.fillStyle = wingGlass;
  ctx.strokeStyle = ironStroke;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(domeCx - wingW * 0.5, wingTop, wingW, 46, [12, 12, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Warm interior botanical hanging lantern glow inside the conservatory wings
  for (const lx of [domeCx - 165, domeCx - 85, domeCx, domeCx + 85, domeCx + 165]) {
    const glow = ctx.createRadialGradient(lx, wallY - 20, 3, lx, wallY - 20, isWinter ? 46 : 34);
    glow.addColorStop(0, isWinter ? 'rgba(255, 224, 130, 0.92)' : 'rgba(255, 236, 158, 0.76)');
    glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, wallY - 20, isWinter ? 46 : 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tall arched central Victorian glass dome
  const domeW = 248;
  const domeH = 74;
  const domeGrad = ctx.createLinearGradient(domeCx, wallY - domeH, domeCx, wallY);
  domeGrad.addColorStop(0, isWinter ? 'rgba(236, 250, 255, 0.92)' : 'rgba(255, 253, 240, 0.88)');
  domeGrad.addColorStop(0.55, isWinter ? 'rgba(184, 224, 242, 0.74)' : isAutumn ? 'rgba(252, 216, 152, 0.74)' : 'rgba(202, 238, 222, 0.72)');
  domeGrad.addColorStop(1, isWinter ? 'rgba(148, 194, 214, 0.65)' : 'rgba(168, 214, 192, 0.62)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.ellipse(domeCx, wallY, domeW * 0.5, domeH, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wrought-iron dome mullions & finial spire
  ctx.lineWidth = 1.4;
  for (const rx of [28, 62, 96]) {
    ctx.beginPath();
    ctx.ellipse(domeCx, wallY, rx, domeH, 0, Math.PI, 0);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(domeCx - domeW * 0.48, wallY - 28);
  ctx.lineTo(domeCx + domeW * 0.48, wallY - 28);
  ctx.moveTo(domeCx - domeW * 0.36, wallY - 52);
  ctx.lineTo(domeCx + domeW * 0.36, wallY - 52);
  ctx.stroke();

  for (let mx = domeCx - wingW * 0.5 + 28; mx < domeCx + wingW * 0.5; mx += 28) {
    if (Math.abs(mx - domeCx) < domeW * 0.5) continue;
    ctx.beginPath();
    ctx.moveTo(mx, wingTop);
    ctx.lineTo(mx, wallY);
    ctx.stroke();
  }

  // Brass spire finial + hanging golden interior lanterns
  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(domeCx, wallY - domeH);
  ctx.lineTo(domeCx, wallY - domeH - 12);
  ctx.stroke();
  ctx.fillStyle = '#f2c864';
  ctx.beginPath();
  ctx.arc(domeCx, wallY - domeH - 13, 3.5, 0, Math.PI * 2);
  ctx.fill();
  for (const lx of [domeCx - 165, domeCx - 85, domeCx, domeCx + 85, domeCx + 165]) {
    ctx.fillStyle = '#ffe082';
    ctx.strokeStyle = '#5a3a18';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx - 4, wallY - 26, 8, 10, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 2. SUNLIT LUSH WATERCOLOR MEADOW LAWN
  const meadowGrad = ctx.createLinearGradient(0, wallY, 0, h);
  if (isWinter) {
    meadowGrad.addColorStop(0, '#c6d8e3');
    meadowGrad.addColorStop(0.5, '#d7e5ee');
    meadowGrad.addColorStop(1, '#b8ccd8');
  } else if (isAutumn) {
    meadowGrad.addColorStop(0, '#a68d4a');
    meadowGrad.addColorStop(0.5, '#bc9f54');
    meadowGrad.addColorStop(1, '#8d783d');
  } else {
    meadowGrad.addColorStop(0, '#78ad5a');
    meadowGrad.addColorStop(0.45, '#8ec069');
    meadowGrad.addColorStop(1, '#689b4d');
  }
  ctx.fillStyle = meadowGrad;
  ctx.fillRect(0, wallY, w, h - wallY);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Soft watercolor sunlight dappled patches & tiny meadow clover/wildflowers across left/right lawn
  for (let p = 0; p < 55; p++) {
    const px = rand() * w;
    const py = wallY + 26 + rand() * (h - wallY - 110);
    const pr = 22 + rand() * 44;
    ctx.fillStyle = isWinter
      ? 'rgba(248, 253, 255, 0.26)'
      : isAutumn
        ? 'rgba(242, 190, 86, 0.18)'
        : 'rgba(182, 224, 114, 0.22)';
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.4, pr * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate grass blades & tiny wildflower dots on the sunlit meadow flanks
  for (let b = 0; b < 240; b++) {
    const bx = rand() * w;
    const by = wallY + 32 + rand() * (h - wallY - 116);
    if (bx > w * 0.17 && bx < w * 0.83 && by > wallY + 34 && by < h - 104) continue;
    ctx.strokeStyle = isWinter ? 'rgba(128, 158, 170, 0.45)' : 'rgba(48, 92, 34, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 2, by - 6);
    ctx.moveTo(bx + 2, by);
    ctx.lineTo(bx + 4, by - 5);
    ctx.stroke();
    if (b % 6 === 0) {
      ctx.fillStyle = season.particleColors[b % season.particleColors.length];
      ctx.beginPath();
      ctx.arc(bx + 1, by - 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Curved limestone stepping-stone paths connecting Well, Market & Compost into the beds!
  drawSteppingStonePath(
    ctx,
    [
      [114, 344, 21, 12, 0.12],
      [152, 368, 22, 13, -0.14],
      [1156, 392, 23, 13, -0.12],
      [1112, 412, 21, 12, 0.14],
      [1160, 566, 23, 13, 0.08],
      [1114, 578, 21, 12, -0.1],
    ],
    isWinter,
    isAutumn,
  );

  // 3. GRAND STEPPED 3-TERRACE BOTANICAL PARTERRE COURT (stretches wide across ~76% of screen!)
  const courtX = Math.round(w * 0.118);
  const courtY = wallY + 20;
  const courtW = Math.round(w * 0.764);
  const courtH = Math.max(544, h - courtY - 94);

  // Natural cobblestone spring brook & miniature lotus/lily pond winding along the left meadow!
  ctx.save();
  ctx.strokeStyle = isWinter ? '#8ca6b6' : '#7a705a';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(74, 336);
  ctx.bezierCurveTo(48, 414, 108, 476, 82, 576);
  ctx.stroke();

  const brookGrad = ctx.createLinearGradient(50, 336, 100, 610);
  brookGrad.addColorStop(0, isWinter ? '#b6d8ea' : '#58bce0');
  brookGrad.addColorStop(1, isWinter ? '#8fb7ce' : '#328cb3');
  ctx.strokeStyle = brookGrad;
  ctx.lineWidth = 14;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(235, 252, 255, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(72, 346);
  ctx.bezierCurveTo(50, 414, 104, 476, 80, 566);
  ctx.stroke();

  // Miniature lily pond basin at the foot of the spring brook
  ctx.fillStyle = isWinter ? '#8ca6b6' : '#80765e';
  ctx.beginPath();
  ctx.ellipse(82, 594, 44, 24, -0.08, 0, Math.PI * 2);
  ctx.fill();
  const pondGrad = ctx.createRadialGradient(74, 588, 4, 82, 594, 38);
  pondGrad.addColorStop(0, isWinter ? '#d4eefb' : '#7ed6f2');
  pondGrad.addColorStop(1, isWinter ? '#7ba2ba' : '#2a7da1');
  ctx.fillStyle = pondGrad;
  ctx.beginPath();
  ctx.ellipse(82, 594, 37, 19, -0.08, 0, Math.PI * 2);
  ctx.fill();
  if (!isWinter) {
    // Floating emerald lily pads & pink lotus bloom!
    for (const [lx, ly, lr] of [[66, 590, 7.5], [96, 598, 8], [82, 603, 6]]) {
      ctx.fillStyle = '#3b8c48';
      ctx.strokeStyle = '#1f5328';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0.3, Math.PI * 2 - 0.15);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffadc6';
    ctx.beginPath();
    ctx.arc(96, 596, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe272';
    ctx.beginPath();
    ctx.arc(96, 596, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Soft outer shadow lip & warm limestone terrace curb
  ctx.fillStyle = 'rgba(30, 42, 20, 0.28)';
  ctx.beginPath();
  ctx.roundRect(courtX - 7, courtY - 5, courtW + 18, courtH + 16, 20);
  ctx.fill();

  ctx.fillStyle = isWinter ? '#cfdce4' : isAutumn ? '#d5be92' : '#ddd1b2';
  ctx.strokeStyle = isWinter ? '#788e9c' : '#857050';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(courtX - 6, courtY - 6, courtW + 12, courtH + 12, 18);
  ctx.fill();
  ctx.stroke();

  // Warm sunlit pea-gravel & terracotta-sand botanical walkway inside the stepped terrace
  const gravelGrad = ctx.createLinearGradient(courtX, courtY, courtX, courtY + courtH);
  if (isWinter) {
    gravelGrad.addColorStop(0, '#e2ebf0');
    gravelGrad.addColorStop(0.5, '#d5e0e7');
    gravelGrad.addColorStop(1, '#c4d2dc');
  } else if (isAutumn) {
    gravelGrad.addColorStop(0, '#ecd3a4');
    gravelGrad.addColorStop(0.5, '#dec08d');
    gravelGrad.addColorStop(1, '#caab78');
  } else {
    gravelGrad.addColorStop(0, '#f2e8cc');
    gravelGrad.addColorStop(0.5, '#e7dbb8');
    gravelGrad.addColorStop(1, '#d7c99f');
  }
  ctx.fillStyle = gravelGrad;
  ctx.beginPath();
  ctx.roundRect(courtX + 2, courtY + 2, courtW - 4, courtH - 4, 13);
  ctx.fill();

  // Subtle architectural stepped stone terrace bands creating true 3-level garden depth!
  for (const frac of [0.34, 0.67]) {
    const stepY = Math.round(courtY + courtH * frac);
    ctx.fillStyle = isWinter ? 'rgba(130, 152, 166, 0.25)' : 'rgba(122, 100, 68, 0.2)';
    ctx.fillRect(courtX + 8, stepY, courtW - 16, 5);
    ctx.fillStyle = 'rgba(255, 252, 240, 0.45)';
    ctx.fillRect(courtX + 8, stepY - 2, courtW - 16, 2);
  }

  for (let g = 0; g < 440; g++) {
    const gx = courtX + 12 + rand() * (courtW - 24);
    const gy = courtY + 12 + rand() * (courtH - 24);
    ctx.fillStyle = g % 2 === 0 ? 'rgba(116, 98, 72, 0.16)' : 'rgba(255, 250, 236, 0.36)';
    ctx.beginPath();
    ctx.arc(gx, gy, 1.3 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Low Cotswold limestone conservatory wall with carved stone finials & climbing ivy
  ctx.fillStyle = 'rgba(36, 46, 22, 0.24)';
  ctx.fillRect(0, wallY + 16, w, 10);

  const wallGrad = ctx.createLinearGradient(0, wallY - 8, 0, wallY + 18);
  wallGrad.addColorStop(0, isWinter ? '#edf3f7' : '#ece1c9');
  wallGrad.addColorStop(0.5, isWinter ? '#cfdce3' : '#d3c6a8');
  wallGrad.addColorStop(1, isWinter ? '#adbdc6' : '#b2a282');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, wallY - 6, w, 24);

  ctx.strokeStyle = 'rgba(90, 78, 60, 0.45)';
  ctx.lineWidth = 1.1;
  for (let bx = 0; bx < w; bx += 64) {
    ctx.strokeRect(bx, wallY + 4, 64, 14);
    ctx.fillStyle = isWinter ? '#f8fbff' : '#f4ebd6';
    ctx.fillRect(bx + 1, wallY - 8, 62, 11);
    ctx.strokeRect(bx, wallY - 8, 64, 11);
  }
  if (isWinter) {
    ctx.fillStyle = 'rgba(250, 253, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(0, wallY - 10, w, 5, 2.5);
    ctx.fill();
  }

  for (const ix of [136, 338, 942, 1144]) {
    ctx.fillStyle = isAutumn ? 'rgba(196, 98, 42, 0.8)' : isWinter ? 'rgba(64, 104, 92, 0.8)' : 'rgba(62, 114, 46, 0.8)';
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      ctx.ellipse(ix + v * 7 - 12, wallY - 2 + Math.sin(v * 1.1) * 5 + v * 2.8, 6, 3.6, v * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const px of [120, 286, 994, 1160]) {
    drawTerracottaPot(ctx, px, wallY + 13, season, isWinter);
  }
  drawGardenBench(ctx, Math.round(w * 0.5), wallY + 6, isWinter);
  drawLushFlowerBorder(ctx, 10, h - 92, 1, season);
  drawLushFlowerBorder(ctx, w - 10, h - 92, -1, season);

  const sunWash = ctx.createRadialGradient(w * 0.22, 62, 40, w * 0.48, h * 0.45, w * 0.82);
  sunWash.addColorStop(
    0,
    isWinter ? 'rgba(218, 240, 255, 0.2)' : isAutumn ? 'rgba(255, 214, 130, 0.28)' : 'rgba(255, 246, 200, 0.26)',
  );
  sunWash.addColorStop(0.58, season.skyTint);
  sunWash.addColorStop(1, 'rgba(34, 28, 18, 0.08)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(0, 0, w, h);

  return off;
}

export function drawConservatoryGlasshouseRow(ctx, rowRects) {
  if (!rowRects || rowRects.length === 0) return;
  const first = rowRects[0];
  const last = rowRects[rowRects.length - 1];
  const x = first.x - 7;
  const y = first.y - 14;
  const w = last.x + last.w - first.x + 14;
  const h = first.h + 30;

  ctx.save();
  const glassGrad = ctx.createLinearGradient(x, y, x, y + h);
  glassGrad.addColorStop(0, 'rgba(232, 252, 255, 0.3)');
  glassGrad.addColorStop(0.5, 'rgba(255, 246, 206, 0.12)');
  glassGrad.addColorStop(1, 'rgba(215, 248, 250, 0.2)');
  ctx.fillStyle = glassGrad;
  ctx.strokeStyle = 'rgba(224, 248, 252, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(58, 92, 86, 0.7)';
  ctx.lineWidth = 2.2;
  for (let i = 1; i < rowRects.length; i++) {
    const midX = (rowRects[i - 1].x + rowRects[i - 1].w + rowRects[i].x) * 0.5;
    ctx.beginPath();
    ctx.moveTo(midX, y);
    ctx.lineTo(midX, y + h);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(24, 70, 64, 0.94)';
  ctx.beginPath();
  ctx.roundRect(x + w * 0.5 - 74, y - 10, 148, 19, 9.5);
  ctx.fill();
  ctx.fillStyle = '#eafffa';
  ctx.font = '800 10.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ HEATED GLASSHOUSE', x + w * 0.5, y - 0.5);
  ctx.restore();
}

export function drawStoneWellLandmark(ctx, well, world, hand, time) {
  const { x, y, r } = well;
  const isHovered = hand.hoveredLandmark === 'well';
  const lowWater = world.waterCanLevel <= 2;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(28, 36, 18, 0.3)';
  ctx.beginPath();
  ctx.ellipse(4, 14, r + 6, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isHovered || lowWater) {
    const pulse = 0.55 + 0.45 * Math.sin(time * 5);
    ctx.strokeStyle = lowWater
      ? `rgba(74, 182, 224, ${0.55 + pulse * 0.4})`
      : 'rgba(255, 243, 186, 0.9)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 6, r + 8, r * 0.66, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const stoneGrad = ctx.createLinearGradient(-r, 0, r, 0);
  stoneGrad.addColorStop(0, '#96907d');
  stoneGrad.addColorStop(0.5, '#d2ccba');
  stoneGrad.addColorStop(1, '#827c6c');
  ctx.fillStyle = stoneGrad;
  ctx.strokeStyle = '#4a4438';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(0, 12, r * 0.86, r * 0.46, 0, 0, Math.PI);
  ctx.lineTo(-r * 0.86, -12);
  ctx.ellipse(0, -12, r * 0.86, r * 0.46, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(78, 126, 54, 0.8)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.55, 11, 11, 5, 0.25, 0, Math.PI * 2);
  ctx.ellipse(r * 0.42, 16, 9.5, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2dbc7';
  ctx.strokeStyle = '#534c3f';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(0, -12, r * 0.9, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const waterGrad = ctx.createRadialGradient(-6, -14, 3, 0, -11, r * 0.68);
  waterGrad.addColorStop(0, '#96e6fc');
  waterGrad.addColorStop(0.55, '#3b95ba');
  waterGrad.addColorStop(1, '#1c5773');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.ellipse(0, -11, r * 0.66, r * 0.33, 0, 0, Math.PI * 2);
  ctx.fill();

  const ripple = hand.wellRippleTimer > 0 ? 1 - hand.wellRippleTimer / 0.9 : (time * 0.55) % 1;
  ctx.strokeStyle = `rgba(235, 252, 255, ${(1 - ripple) * 0.78})`;
  ctx.lineWidth = hand.wellRippleTimer > 0 ? 2.4 : 1.3;
  ctx.beginPath();
  ctx.ellipse(0, -11, r * 0.58 * ripple, r * 0.28 * ripple, 0, 0, Math.PI * 2);
  ctx.stroke();

  const postX = Math.round(r * 0.68);
  ctx.fillStyle = '#7b502d';
  ctx.strokeStyle = '#472c16';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-postX - 3, -64, 7, 54);
  ctx.strokeRect(-postX - 3, -64, 7, 54);
  ctx.fillRect(postX - 4, -64, 7, 54);
  ctx.strokeRect(postX - 4, -64, 7, 54);

  ctx.fillStyle = '#5c3c21';
  ctx.fillRect(-postX - 3, -48, (postX + 3) * 2, 5);
  ctx.strokeStyle = '#c5a46d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, -24 + Math.sin(time * 2) * 1.5);
  ctx.stroke();

  ctx.fillStyle = '#9e6238';
  ctx.strokeStyle = '#4e2e16';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-r * 0.96, -56);
  ctx.lineTo(0, -88);
  ctx.lineTo(r * 0.96, -56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Charming red-breasted garden robin perched on the Stone Well roof!
  const bob = Math.sin(time * 3.2) * 1.1;
  ctx.fillStyle = '#6f4c36';
  ctx.beginPath();
  ctx.ellipse(16, -77 + bob, 6.5, 4.8, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d95836';
  ctx.beginPath();
  ctx.arc(19.5, -76 + bob, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#261810';
  ctx.beginPath();
  ctx.arc(21, -79 + bob, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2b838';
  ctx.beginPath();
  ctx.moveTo(22.5, -78 + bob);
  ctx.lineTo(26, -77 + bob);
  ctx.lineTo(22.5, -76 + bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isHovered || lowWater ? '#1b6488' : 'rgba(34, 24, 16, 0.92)';
  ctx.beginPath();
  ctx.roundRect(-48, 29, 96, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#fff9ec';
  ctx.font = '800 11.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lowWater ? 'REFILL WELL!' : 'Stone Well [R]', 0, 40);
  ctx.restore();
}

export function drawVillagerOrderBoardLandmark(ctx, board, world, hand) {
  const { x, y, w, h } = board;
  const order = world.getActiveOrder();
  if (!order) return;
  const prog = evaluateOrderProgress(order, world.harvest);
  const isHovered = hand.hoveredLandmark === 'order_board';

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(28, 36, 18, 0.26)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h - 2, w * 0.44, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6f4725';
  ctx.strokeStyle = '#3f2410';
  ctx.lineWidth = 1.5;
  ctx.fillRect(14, h - 24, 9, 24);
  ctx.strokeRect(14, h - 24, 9, 24);
  ctx.fillRect(w - 23, h - 24, 9, 24);
  ctx.strokeRect(w - 23, h - 24, 9, 24);

  ctx.fillStyle = isHovered ? '#9c6639' : '#85552f';
  ctx.strokeStyle = prog.ready ? '#f8d264' : '#4a2b14';
  ctx.lineWidth = prog.ready ? 2.5 : 1.8;
  ctx.beginPath();
  ctx.roundRect(0, 10, w, h - 28, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6c4120';
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(w * 0.5, -2);
  ctx.lineTo(w + 6, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fcf4e1';
  ctx.strokeStyle = '#c49d62';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(8, 19, w - 16, h - 46, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c84b36';
  ctx.beginPath();
  ctx.arc(w * 0.5, 23, 3.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#8b4e09';
  ctx.font = '800 10px "Segoe UI", sans-serif';
  ctx.fillText(`VILLAGER ORDER · +${order.rewardGold}g`, w * 0.5, 38, w - 22);

  ctx.fillStyle = '#261b12';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText(order.title, w * 0.5, 55, w - 22);

  let ry = 73;
  for (const it of prog.items) {
    ctx.fillStyle = it.met || order.completed ? '#1c6334' : '#574333';
    ctx.font = '800 11.5px "Segoe UI", sans-serif';
    const mark = it.met || order.completed ? '✓ ' : '• ';
    const shownHave = order.completed ? it.need : Math.min(it.have, it.need);
    ctx.fillText(`${mark}${it.shortName}: ${shownHave}/${it.need}`, w * 0.5, ry, w - 22);
    ry += 17;
  }

  ctx.fillStyle = order.completed ? '#286f42' : prog.ready ? '#d6891c' : 'rgba(120, 80, 48, 0.16)';
  ctx.beginPath();
  ctx.roundRect(16, h - 54, w - 32, 22, 11);
  ctx.fill();
  ctx.fillStyle = order.completed || prog.ready ? '#ffffff' : '#5e4936';
  ctx.font = '800 10.8px "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    order.completed ? '✓ Order Delivered' : prog.ready ? `Click: Deliver +${order.rewardGold}g` : 'Harvest Crops',
    w * 0.5,
    h - 43,
  );
  ctx.restore();
}

export function drawMarketChalkboardLandmark(ctx, market, world, hand) {
  const { x, y, w, h } = market;
  const isHovered = hand.hoveredLandmark === 'market';
  const spotCrop = world.weatherMarket.getSpotlightCrop();
  const spotPrice = world.weatherMarket.getPriceInfo(spotCrop.id);

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(28, 36, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5 + 2, h - 2, w * 0.48, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#5a381d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, h - 22);
  ctx.lineTo(10, h);
  ctx.moveTo(w - 16, h - 22);
  ctx.lineTo(w - 10, h);
  ctx.stroke();

  ctx.fillStyle = isHovered ? '#a66d3e' : '#895830';
  ctx.strokeStyle = '#452812';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(4, 22, w - 8, h - 40, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e2924';
  ctx.beginPath();
  ctx.roundRect(11, 29, w - 22, h - 54, 5);
  ctx.fill();

  const stripes = 6;
  const sw = (w + 8) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c95c34' : '#fbf3e2';
    ctx.strokeStyle = '#5e2b14';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-4 + i * sw, 0, sw + 0.5, 25, [4, 4, 8, 8]);
    ctx.fill();
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdc75';
  ctx.font = '800 10.5px "Segoe UI", sans-serif';
  ctx.fillText('SURGE +35%', w * 0.5, 48, w - 24);

  ctx.strokeStyle = 'rgba(248, 241, 225, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(16, 56);
  ctx.lineTo(w - 16, 56);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(spotCrop.shortName, w * 0.5, 78, w - 24);

  ctx.fillStyle = '#8ef5a0';
  ctx.font = '800 18.5px "Segoe UI", sans-serif';
  ctx.fillText(`${spotPrice.price}g ▲`, w * 0.5, 102, w - 24);

  ctx.fillStyle = '#e7dec8';
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.fillText('Almanac [B]', w * 0.5, 120, w - 24);
  ctx.restore();
}

export function drawCompostBinLandmark(ctx, compost, hand) {
  const { x, y, w, h } = compost;
  const isHovered = hand.hoveredLandmark === 'compost';

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(28, 36, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h - 2, w * 0.48, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isHovered ? '#a26b3f' : '#875731';
  ctx.strokeStyle = '#4b2f18';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.roundRect(8, 20, w - 16, h - 26, 6);
  ctx.fill();
  ctx.stroke();

  for (let sy = 31; sy < h - 9; sy += 11) {
    ctx.beginPath();
    ctx.moveTo(9, sy);
    ctx.lineTo(w - 9, sy);
    ctx.strokeStyle = 'rgba(65, 39, 18, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.fillStyle = '#3b2416';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, 21, w * 0.36, 12, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#e8b342';
  for (const [fx, fy] of [[0.38, 14], [0.56, 12], [0.48, 17]]) {
    ctx.beginPath();
    ctx.arc(w * fx, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(34, 24, 16, 0.92)';
  ctx.beginPath();
  ctx.roundRect(w * 0.5 - 52, h - 1, 104, 21, 10.5);
  ctx.fill();
  ctx.fillStyle = '#fff9ec';
  ctx.font = '800 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N-P-K Compost 5g', w * 0.5, h + 9.5);
  ctx.restore();
}
