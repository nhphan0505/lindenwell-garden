// Hand-painted sunlit limestone courtyard scenery: cached watercolor flagstones, low garden wall,
// terracotta herb planters, mossy Linden Stone Well, Market Chalkboard Stall, and Oak Compost Bin.

import { SEASONS } from '../data/crops-and-seasons.js';

function drawTerracottaPot(ctx, x, y, season) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(42, 30, 18, 0.24)';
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

  ctx.fillStyle = season.particleColors[0];
  ctx.beginPath();
  ctx.arc(-4, -22, 2.4, 0, Math.PI * 2);
  ctx.arc(4, -20, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGardenBench(ctx, cx, y) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.fillStyle = 'rgba(40, 28, 16, 0.22)';
  ctx.fillRect(-52, 14, 104, 8);
  ctx.fillStyle = '#9c7248';
  ctx.strokeStyle = '#53381f';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-48, -14, 96, 8);
  ctx.strokeRect(-48, -14, 96, 8);
  ctx.fillRect(-50, -3, 100, 9);
  ctx.strokeRect(-50, -3, 100, 9);
  ctx.fillStyle = '#6f4c2c';
  ctx.fillRect(-42, 6, 8, 11);
  ctx.fillRect(34, 6, 8, 11);
  ctx.restore();
}

function drawCornerFoliage(ctx, x, y, dir, season) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Soft cast shadow under lush corner courtyard flowerbed
  ctx.fillStyle = 'rgba(34, 24, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(54, -4, 72, 18, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Layered watercolor fern & lavender leaves
  const fronds = [
    [12, -26, 32, 14, -0.75, season.foliageBase],
    [34, -36, 36, 15, -0.45, season.foliageLight],
    [62, -24, 34, 14, -0.2, season.foliageBase],
    [88, -12, 28, 12, 0.05, season.foliageLight],
    [24, -14, 30, 13, -0.35, '#4c8140'],
    [52, -10, 32, 13, -0.1, '#689c4f'],
  ];
  for (const [fx, fy, rx, ry, rot, col] of fronds) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.strokeStyle = 'rgba(35, 58, 28, 0.52)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Painted terracotta urn tucked neatly into corner foliage
  drawTerracottaPot(ctx, 26, -14, season);

  // Delicate seasonal flower clusters blooming out of the corner hedge
  const blooms = [
    [48, -32], [58, -26], [70, -20], [82, -14], [42, -18], [64, -12],
  ];
  for (let i = 0; i < blooms.length; i++) {
    const [bx, by] = blooms[i];
    ctx.fillStyle = i % 2 === 0 ? '#a177cc' : season.particleColors[i % season.particleColors.length];
    ctx.strokeStyle = 'rgba(54, 34, 24, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe585';
    ctx.beginPath();
    ctx.arc(bx, by, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Paints the complete sunlit Cotswold limestone terrace & garden wall onto a cached offscreen canvas.
 */
export function buildCourtyardBackdropCanvas(width, height, seasonId) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  const season = SEASONS[seasonId] || SEASONS.spring;
  const w = width;
  const h = height;

  const baseGrad = ctx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0, '#c8d6a8');
  baseGrad.addColorStop(0.35, season.groundWarmth);
  baseGrad.addColorStop(0.7, '#d9ceb2');
  baseGrad.addColorStop(1, '#c5be9f');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  const wallY = 128;
  const hedgeGrad = ctx.createLinearGradient(0, 0, 0, wallY + 12);
  hedgeGrad.addColorStop(0, season.foliageBase);
  hedgeGrad.addColorStop(1, season.foliageLight);
  ctx.fillStyle = hedgeGrad;
  ctx.fillRect(0, 0, w, wallY);

  for (let i = 0; i < 26; i++) {
    const bx = (i / 25) * w + Math.sin(i * 2.1) * 18;
    const by = 78 + (i % 3) * 14;
    const br = 36 + (i % 4) * 12;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(72, 118, 56, 0.55)' : 'rgba(130, 168, 86, 0.45)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    if (i % 3 === 0) {
      ctx.fillStyle = season.particleColors[i % season.particleColors.length];
      for (let f = 0; f < 4; f++) {
        ctx.beginPath();
        ctx.arc(bx - 12 + f * 9, by - 4 + (f % 2) * 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tileW = 74;
  const tileH = 52;
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let row = 0; row * tileH < h - wallY + tileH; row++) {
    const offset = (row % 2) * (tileW * 0.5);
    for (let col = -1; col * tileW < w + tileW; col++) {
      const tx = col * tileW + offset;
      const ty = wallY + 26 + row * tileH;
      const pad = 3.5;
      const rw = tileW - pad * 2;
      const rh = tileH - pad * 2;

      if (rand() < 0.34) {
        ctx.fillStyle = 'rgba(102, 138, 70, 0.35)';
        ctx.beginPath();
        ctx.ellipse(tx + tileW * 0.5, ty + tileH - 1, 18 + rand() * 12, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const tone = 210 + Math.floor(rand() * 24);
      const warmR = Math.min(244, tone + 12);
      const warmG = Math.min(236, tone + 4);
      const warmB = Math.max(162, tone - 24);
      ctx.fillStyle = `rgb(${warmR}, ${warmG}, ${warmB})`;
      ctx.strokeStyle = 'rgba(116, 102, 79, 0.44)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(tx + pad, ty + pad, rw, rh, 7);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 250, 234, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx + pad + 7, ty + pad + 1.5);
      ctx.lineTo(tx + pad + rw - 7, ty + pad + 1.5);
      ctx.stroke();
    }
  }

  ctx.fillStyle = 'rgba(46, 36, 24, 0.22)';
  ctx.fillRect(0, wallY + 24, w, 14);

  const wallGrad = ctx.createLinearGradient(0, wallY - 12, 0, wallY + 28);
  wallGrad.addColorStop(0, '#e3d8be');
  wallGrad.addColorStop(0.45, '#cdc0a2');
  wallGrad.addColorStop(1, '#afa082');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, wallY - 8, w, 34);

  ctx.strokeStyle = 'rgba(94, 80, 60, 0.52)';
  ctx.lineWidth = 1.2;
  for (let bx = 0; bx < w; bx += 62) {
    ctx.strokeRect(bx, wallY + 4, 62, 22);
    ctx.fillStyle = '#ece3cc';
    ctx.fillRect(bx + 1, wallY - 11, 60, 14);
    ctx.strokeRect(bx, wallY - 11, 62, 14);
  }

  // Creeping sunlit conservatory ivy garlands draping organically across the stone garden wall
  for (const ix of [185, 345, 550, 745, 925, 1085]) {
    ctx.fillStyle = 'rgba(72, 118, 52, 0.72)';
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      ctx.ellipse(ix + v * 7 - 12, wallY - 4 + Math.sin(v * 1.1) * 7 + v * 3.5, 6.5, 4, v * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const px of [232, 274, 415, 456, 818, 860]) {
    drawTerracottaPot(ctx, px, wallY + 20, season);
  }
  drawGardenBench(ctx, Math.round(w * 0.5), wallY + 12);
  drawCornerFoliage(ctx, 22, h - 18, 1, season);
  drawCornerFoliage(ctx, w - 22, h - 18, -1, season);

  const sunWash = ctx.createRadialGradient(w * 0.22, 80, 40, w * 0.45, h * 0.45, w * 0.78);
  sunWash.addColorStop(0, 'rgba(255, 245, 204, 0.26)');
  sunWash.addColorStop(0.6, season.skyTint);
  sunWash.addColorStop(1, 'rgba(54, 42, 28, 0.08)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(0, 0, w, h);

  return off;
}

export function drawStoneWellLandmark(ctx, well, world, hand, time) {
  const { x, y, r } = well;
  const isHovered = hand.hoveredLandmark === 'well';
  const lowWater = world.waterCanLevel <= 2;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(38, 28, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(4, 14, r + 6, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isHovered || lowWater) {
    const pulse = 0.55 + 0.45 * Math.sin(time * 5);
    ctx.strokeStyle = lowWater
      ? `rgba(74, 182, 224, ${0.55 + pulse * 0.4})`
      : 'rgba(255, 243, 186, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 6, r + 8, r * 0.68, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const stoneGrad = ctx.createLinearGradient(-r, 0, r, 0);
  stoneGrad.addColorStop(0, '#96907d');
  stoneGrad.addColorStop(0.5, '#c8c2ae');
  stoneGrad.addColorStop(1, '#857f6e');
  ctx.fillStyle = stoneGrad;
  ctx.strokeStyle = '#4e483c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 12, r * 0.86, r * 0.46, 0, 0, Math.PI);
  ctx.lineTo(-r * 0.86, -12);
  ctx.ellipse(0, -12, r * 0.86, r * 0.46, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(65, 58, 46, 0.45)';
  ctx.lineWidth = 1.1;
  for (let sx = -26; sx <= 26; sx += 17) {
    ctx.beginPath();
    ctx.moveTo(sx, -2);
    ctx.lineTo(sx, 26);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(84, 128, 60, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-28, 12, 11, 5, 0.25, 0, Math.PI * 2);
  ctx.ellipse(22, 18, 9, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ddd6c2';
  ctx.strokeStyle = '#534c3f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -12, r * 0.9, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const waterGrad = ctx.createRadialGradient(-6, -14, 3, 0, -11, r * 0.68);
  waterGrad.addColorStop(0, '#89dcf5');
  waterGrad.addColorStop(0.55, '#3b95ba');
  waterGrad.addColorStop(1, '#1c5773');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.ellipse(0, -11, r * 0.66, r * 0.33, 0, 0, Math.PI * 2);
  ctx.fill();

  const ripple = hand.wellRippleTimer > 0 ? 1 - hand.wellRippleTimer / 0.9 : (time * 0.55) % 1;
  ctx.strokeStyle = `rgba(235, 252, 255, ${(1 - ripple) * 0.72})`;
  ctx.lineWidth = hand.wellRippleTimer > 0 ? 2.2 : 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -11, r * 0.58 * ripple, r * 0.28 * ripple, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#7b502d';
  ctx.strokeStyle = '#472c16';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-34, -64, 7, 54);
  ctx.strokeRect(-34, -64, 7, 54);
  ctx.fillRect(27, -64, 7, 54);
  ctx.strokeRect(27, -64, 7, 54);

  ctx.fillStyle = '#5c3c21';
  ctx.fillRect(-35, -48, 70, 5);
  ctx.strokeStyle = '#c5a46d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, -24 + Math.sin(time * 2) * 1.5);
  ctx.stroke();

  ctx.fillStyle = '#9a5f38';
  ctx.strokeStyle = '#4e2e16';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-45, -56);
  ctx.lineTo(0, -86);
  ctx.lineTo(45, -56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isHovered || lowWater ? '#2c6f91' : 'rgba(45, 33, 24, 0.78)';
  ctx.beginPath();
  ctx.roundRect(-36, 30, 72, 19, 9);
  ctx.fill();
  ctx.fillStyle = '#fdf6e4';
  ctx.font = '700 10.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lowWater ? 'REFILL WELL!' : 'Stone Well', 0, 39.5);
  ctx.restore();
}

export function drawMarketChalkboardLandmark(ctx, market, world, hand) {
  const { x, y, w, h } = market;
  const isHovered = hand.hoveredLandmark === 'market';
  const spotCrop = world.weatherMarket.getSpotlightCrop();
  const spotPrice = world.weatherMarket.getPriceInfo(spotCrop.id);

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(38, 28, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5 + 3, h - 2, w * 0.48, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#5c3b20';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, h - 18);
  ctx.lineTo(8, h);
  ctx.moveTo(w - 14, h - 18);
  ctx.lineTo(w - 8, h);
  ctx.stroke();

  ctx.fillStyle = isHovered ? '#9e683b' : '#855630';
  ctx.strokeStyle = '#4a2d15';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(0, 6, w, h - 22, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2d3531';
  ctx.beginPath();
  ctx.roundRect(7, 13, w - 14, h - 36, 4);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f9dc8a';
  ctx.font = '800 10px "Segoe UI", sans-serif';
  ctx.fillText('MARKET +35%', w * 0.5, 29);

  ctx.strokeStyle = 'rgba(248, 241, 225, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(14, 36);
  ctx.lineTo(w - 14, 36);
  ctx.stroke();

  ctx.fillStyle = '#fff9eb';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText(spotCrop.shortName, w * 0.5, 55);

  ctx.fillStyle = '#8ee298';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillText(`${spotPrice.price}g ▲`, w * 0.5, 74);

  ctx.fillStyle = 'rgba(255, 248, 225, 0.72)';
  ctx.font = '600 9px "Segoe UI", sans-serif';
  ctx.fillText('Click: Almanac', w * 0.5, 92);
  ctx.restore();
}

export function drawCompostBinLandmark(ctx, compost, hand) {
  const { x, y, w, h } = compost;
  const isHovered = hand.hoveredLandmark === 'compost';

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(38, 28, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h - 2, w * 0.48, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isHovered ? '#9f6a3e' : '#855732';
  ctx.strokeStyle = '#4b2f18';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(6, 18, w - 12, h - 24, 5);
  ctx.fill();
  ctx.stroke();

  for (let sy = 28; sy < h - 10; sy += 11) {
    ctx.beginPath();
    ctx.moveTo(7, sy);
    ctx.lineTo(w - 7, sy);
    ctx.strokeStyle = 'rgba(65, 39, 18, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.fillStyle = '#3d2618';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, 19, w * 0.36, 11, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d49d3b';
  ctx.beginPath();
  ctx.arc(w * 0.4, 14, 2.2, 0, Math.PI * 2);
  ctx.arc(w * 0.58, 12, 2.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(45, 33, 24, 0.78)';
  ctx.beginPath();
  ctx.roundRect(w * 0.5 - 32, h - 2, 64, 17, 8);
  ctx.fill();
  ctx.fillStyle = '#fdf6e4';
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Compost 5g', w * 0.5, h + 6.5);
  ctx.restore();
}
