// Hand-crafted 2.5D raised cedar bed, living N-P-K & moisture soil visuals, irrigation & conservatory
// structures (Drip Line, Copper Sprinkler, Cedar Beehive, Glass Cloche), and gloved gardener hand tools.

import { CROP_BY_ID } from '../data/heirloom-crops.js';
import { classifySoilVisualState, computeOverallFertility } from '../simulation/soil-and-moisture.js';
import { drawBedCrop } from './botanical-crop-sprites.js';

export function drawRaisedGardenBed(ctx, bed, rect, hand, world, time) {
  const shakeX = bed.visualShake > 0 ? Math.sin(time * 48) * bed.visualShake * 4 : 0;
  const x = rect.x + shakeX;
  const y = rect.y;
  const w = rect.w;
  const h = rect.h;
  const wallDepth = 16;
  const isHovered = hand.hoveredBedId === bed.id;
  const isFocused = hand.focusedBedId === bed.id && !hand.pointerInsideCanvas;

  ctx.save();

  // 1. Soft ambient cast shadow + tiny mossy tufts grounding the cedar bed onto the terrace
  ctx.fillStyle = 'rgba(30, 22, 12, 0.32)';
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 8, w, h + wallDepth - 2, 10);
  ctx.fill();

  if (world.seasonId !== 'winter') {
    ctx.fillStyle = world.seasonId === 'autumn' ? 'rgba(120, 114, 48, 0.65)' : 'rgba(72, 122, 52, 0.68)';
    ctx.beginPath();
    ctx.ellipse(x + 12, y + h + wallDepth - 1, 11, 4, -0.1, 0, Math.PI * 2);
    ctx.ellipse(x + w - 14, y + h + wallDepth - 1, 10, 3.8, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Front vertical cedar timber face (2.5D elevation)
  const frontGrad = ctx.createLinearGradient(x, y + h - 4, x, y + h + wallDepth);
  frontGrad.addColorStop(0, '#915e37');
  frontGrad.addColorStop(0.55, '#724625');
  frontGrad.addColorStop(1, '#523017');
  ctx.fillStyle = frontGrad;
  ctx.strokeStyle = '#3f2210';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y + h - 8, w, wallDepth + 8, [0, 0, 9, 9]);
  ctx.fill();
  ctx.stroke();

  // 3. Beveled top cedar rim frame with warm woodgrain highlight
  const rimGrad = ctx.createLinearGradient(x, y, x, y + h);
  rimGrad.addColorStop(0, '#cc945e');
  rimGrad.addColorStop(0.5, '#ad7443');
  rimGrad.addColorStop(1, '#8d5930');
  ctx.fillStyle = rimGrad;
  ctx.strokeStyle = isHovered || isFocused ? '#ffe57a' : '#4a2b14';
  ctx.lineWidth = isHovered || isFocused ? 2.9 : 1.7;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();

  // Top sunlit timber bevel sheen
  ctx.strokeStyle = 'rgba(255, 240, 206, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 2);
  ctx.lineTo(x + w - 10, y + 2);
  ctx.stroke();

  // Crisp winter frost dusting along exposed outdoor rims (warm & snow-free under Glasshouse/Cloche!)
  if (world.seasonId === 'winter' && !bed.glasshouseCovered && !bed.hasCloche) {
    ctx.fillStyle = 'rgba(246, 252, 255, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x + 9, y + 1, w - 18, 4.5, 2.5);
    ctx.fill();
  } else if (bed.glasshouseCovered) {
    ctx.strokeStyle = 'rgba(255, 228, 134, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 8);
    ctx.stroke();
  }

  // Brass corner brackets on all 4 mitered cedar corners
  ctx.fillStyle = '#dba84f';
  for (const [bx, by] of [
    [x + 4, y + 4],
    [x + w - 9, y + 4],
    [x + 4, y + h - 9],
    [x + w - 9, y + h - 9],
  ]) {
    ctx.fillRect(bx, by, 4.8, 4.8);
  }

  // 4. Recessed living organic soil
  const pad = 9;
  const sx = x + pad;
  const sy = y + pad;
  const sw = w - pad * 2;
  const sh = h - pad * 2;

  const soilKind = classifySoilVisualState(bed.soil);
  const soilPalette = {
    untilled: ['#b69870', '#9c7e58'],
    dry_cracked: ['#b79166', '#9a744b'],
    dry: ['#a47c53', '#88623d'],
    damp: ['#6f4b2f', '#593921'],
    moist_rich: ['#472c1b', '#362012'],
    compost_damp: ['#5c3b22', '#472c18'],
    compost_moist: ['#3a2213', '#2a170b'],
    waterlogged: ['#3b4c48', '#2a3633'],
  };
  const [topCol, botCol] = soilPalette[soilKind] || soilPalette.damp;

  const soilGrad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  soilGrad.addColorStop(0, topCol);
  soilGrad.addColorStop(1, botCol);
  ctx.fillStyle = soilGrad;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 4);
  ctx.fill();

  ctx.strokeStyle = 'rgba(26, 14, 7, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sx + 1, sy + 1, sw - 2, sh - 2, 3);
  ctx.stroke();

  if (bed.soil.tilled) {
    ctx.strokeStyle = soilKind.startsWith('dry') ? 'rgba(116, 84, 52, 0.36)' : 'rgba(22, 12, 6, 0.34)';
    ctx.lineWidth = 2;
    for (let r = 1; r <= 3; r++) {
      const fy = sy + (sh * r) / 4;
      ctx.beginPath();
      ctx.moveTo(sx + 8, fy);
      ctx.lineTo(sx + sw - 8, fy);
      ctx.stroke();
    }
  }

  if (soilKind === 'dry_cracked') {
    ctx.strokeStyle = 'rgba(72, 48, 26, 0.58)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(sx + 20, sy + 18);
    ctx.lineTo(sx + 34, sy + 28);
    ctx.lineTo(sx + 28, sy + 48);
    ctx.moveTo(sx + sw - 32, sy + 24);
    ctx.lineTo(sx + sw - 18, sy + 42);
    ctx.lineTo(sx + sw - 36, sy + 54);
    ctx.stroke();
  }

  if (soilKind === 'moist_rich' || soilKind === 'compost_moist') {
    ctx.fillStyle = 'rgba(135, 214, 242, 0.25)';
    for (let d = 0; d < 6; d++) {
      const dx = sx + 14 + ((bed.id * 23 + d * 29) % Math.max(20, sw - 28));
      const dy = sy + 14 + ((bed.id * 17 + d * 19) % Math.max(16, sh - 28));
      ctx.beginPath();
      ctx.arc(dx, dy, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (soilKind === 'waterlogged') {
    ctx.fillStyle = 'rgba(112, 188, 214, 0.38)';
    ctx.beginPath();
    ctx.ellipse(sx + sw * 0.52, sy + sh * 0.54, sw * 0.3, sh * 0.2, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 245, 255, 0.58)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  if (bed.soil.compostDays > 0) {
    ctx.fillStyle = 'rgba(240, 195, 84, 0.74)';
    for (let c = 0; c < 9; c++) {
      const cx = sx + 10 + ((bed.id * 31 + c * 21) % Math.max(18, sw - 20));
      const cy = sy + 10 + ((bed.id * 13 + c * 23) % Math.max(14, sh - 20));
      ctx.fillRect(cx, cy, 2.8, 2.8);
    }
  }

  if (bed.pollinated) {
    ctx.strokeStyle = `rgba(248, 210, 94, ${0.42 + 0.2 * Math.sin(time * 3 + bed.id)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sx + 2, sy + 2, sw - 4, sh - 4, 3);
    ctx.stroke();
  }

  if (bed.hasDripLine) {
    drawCopperDripLine(ctx, sx, sy, sw, sh, time);
  }

  if (bed.soil.weeds > 0.2) {
    drawWeedTuft(ctx, sx + sw * 0.5, sy + sh * 0.55);
  }

  if (bed.hasSprinkler) {
    drawCopperSprinkler(ctx, sx + 18, sy + 18, time);
  }

  // 5. Lush sculptural 5-stage botanical crop canopy
  if (bed.crop) {
    drawBedCrop(ctx, bed, rect.cx + shakeX, rect.cy + (sh < 110 ? 7 : 2), sw, sh, time);
  } else if (isHovered || isFocused) {
    const titleTxt = 'PLANT-NOW vs FAIR CHOICE';
    const subTxt = '2d Radish +20g  |  6d Artichoke 102g';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    const w1 = ctx.measureText(titleTxt).width;
    ctx.font = '700 10.5px "Segoe UI", sans-serif';
    const w2 = ctx.measureText(subTxt).width;
    const pillW = Math.min(sw - 6, Math.max(w1, w2) + 22);
    ctx.fillStyle = 'rgba(30, 21, 14, 0.9)';
    ctx.beginPath();
    ctx.roundRect(rect.cx - pillW * 0.5, rect.cy - 21, pillW, 42, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 210, 98, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffe594';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleTxt, rect.cx, rect.cy - 7, pillW - 14);
    ctx.fillStyle = '#fff9ec';
    ctx.font = '700 10.5px "Segoe UI", sans-serif';
    ctx.fillText(subTxt, rect.cx, rect.cy + 8, pillW - 14);
  }

  // Visible gardening risk/care alert badges (dry/weeds/waterlogged/frost) so failure stakes are clear!
  if (!bed.crop && bed.soil.weeds > 0.3) {
    ctx.fillStyle = 'rgba(154, 52, 34, 0.92)';
    ctx.beginPath();
    ctx.roundRect(rect.cx - 56, sy + 6, 112, 19, 9.5);
    ctx.fill();
    ctx.fillStyle = '#fff4df';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚠ Dry & Weeds [1]', rect.cx, sy + 15.5);
  } else if (soilKind === 'waterlogged') {
    ctx.fillStyle = 'rgba(148, 72, 24, 0.92)';
    ctx.beginPath();
    ctx.roundRect(rect.cx - 52, sy + 6, 104, 19, 9.5);
    ctx.fill();
    ctx.fillStyle = '#fff4df';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💧 Flooded! Aerate', rect.cx, sy + 15.5);
  } else if (bed.crop && bed.crop.withered) {
    ctx.fillStyle = 'rgba(120, 42, 32, 0.92)';
    ctx.beginPath();
    ctx.roundRect(rect.cx - 48, sy + 6, 96, 19, 9.5);
    ctx.fill();
    ctx.fillStyle = '#ffeae0';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('❄ Frost Withered', rect.cx, sy + 15.5);
  }

  // Subtle in-world focused-bed wooden tag cleanly anchored top-left (never collides with ★ RIPE or hand tool!)
  if (isHovered && bed.crop && !bed.crop.withered) {
    const def = CROP_BY_ID[bed.crop.cropId];
    const fert = computeOverallFertility(bed.soil);
    const hasRipeBadge = bed.crop.stage >= 4;
    const label = hasRipeBadge
      ? `${def ? def.shortName : 'Crop'} · 5/5 · ${Math.round(bed.soil.moisture)}% Wet · Soil ${fert}%`
      : `${def ? def.shortName : 'Crop'} · Stg ${bed.crop.stage + 1}/5 · Water ${Math.round(bed.soil.moisture)}% · Soil ${fert}%`;
    ctx.font = '800 10px "Segoe UI", sans-serif';
    const maxTagW = hasRipeBadge ? w - 60 : w - 4;
    const tw = Math.min(maxTagW, ctx.measureText(label).width + 16);
    const tagX = hasRipeBadge ? x + 4 : rect.cx - tw * 0.5;
    const tagY = y - 21;
    ctx.fillStyle = 'rgba(28, 20, 14, 0.92)';
    ctx.strokeStyle = 'rgba(246, 204, 92, 0.82)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(tagX, tagY, tw, 19, 9.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tagX + tw * 0.5, tagY + 9.5, tw - 10);
  }

  if (bed.soil.pests > 0.2) {
    ctx.fillStyle = '#332920';
    for (let p = 0; p < 4; p++) {
      const a = time * 4 + p * 1.6;
      ctx.beginPath();
      ctx.arc(rect.cx + Math.cos(a) * 14, rect.cy - 10 + Math.sin(a * 1.4) * 7, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (bed.hasBeehive) {
    drawCedarBeehive(ctx, x + w - 18, y + 6);
  }

  if (bed.hasCloche) {
    drawGlassCloche(ctx, rect.cx + shakeX, rect.cy - 4, sw * 0.44, sh * 0.5);
  }

  // 6. Dual front-plank inlay gauges: Moisture (azure) + Living N-P-K Fertility (emerald-gold)
  const gaugeY = y + h + 3;
  const totalW = w - 24;
  const halfW = Math.floor((totalW - 10) * 0.5);
  const leftX = x + 12;
  const rightX = leftX + halfW + 10;

  ctx.fillStyle = 'rgba(30, 17, 7, 0.64)';
  ctx.beginPath();
  ctx.roundRect(leftX, gaugeY, halfW, 7, 3.5);
  ctx.fill();
  const mPct = Math.max(0.06, bed.soil.moisture / 100);
  ctx.fillStyle =
    soilKind === 'waterlogged'
      ? '#e89048'
      : bed.soil.moisture < 24
        ? '#dfa750'
        : '#62cef4';
  ctx.beginPath();
  ctx.roundRect(leftX, gaugeY, Math.round(halfW * mPct), 7, 3.5);
  ctx.fill();

  ctx.fillStyle = 'rgba(30, 17, 7, 0.64)';
  ctx.beginPath();
  ctx.roundRect(rightX, gaugeY, halfW, 7, 3.5);
  ctx.fill();
  const fert = computeOverallFertility(bed.soil);
  const fPct = Math.max(0.08, fert / 100);
  ctx.fillStyle = bed.soil.compostDays > 0 ? '#f0c44d' : fert >= 72 ? '#7ad65a' : '#c49652';
  ctx.beginPath();
  ctx.roundRect(rightX, gaugeY, Math.round(halfW * fPct), 7, 3.5);
  ctx.fill();

  // Clean high-contrast RIPE badge on Stage 5 harvest-ready beds
  if (bed.crop && bed.crop.stage === 4 && !bed.crop.withered && !bed.hasBeehive) {
    const bob = Math.sin(time * 3.2 + bed.id) * 1.8;
    ctx.fillStyle = '#1b5731';
    ctx.strokeStyle = '#f8d872';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x + w - 44, y - 9 + bob, 40, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbe4';
    ctx.font = '800 9.8px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ RIPE', x + w - 24, y + bob);
  }

  if (world.pendingPlacementStructure && isHovered) {
    ctx.fillStyle = 'rgba(130, 224, 148, 0.3)';
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 4);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCopperDripLine(ctx, sx, sy, sw, sh, time) {
  ctx.save();
  ctx.strokeStyle = '#c8733b';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(sx + 6, sy + sh - 12);
  ctx.lineTo(sx + sw - 6, sy + sh - 12);
  ctx.stroke();
  const pulse = 0.55 + 0.45 * Math.sin(time * 4);
  for (const frac of [0.22, 0.5, 0.78]) {
    const ex = sx + sw * frac;
    const ey = sy + sh - 12;
    ctx.fillStyle = '#ebb855';
    ctx.beginPath();
    ctx.arc(ex, ey, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(126, 226, 255, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(ex, ey + 4.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWeedTuft(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#4f6e2f';
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  for (const ang of [-0.9, -0.35, 0.2, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.quadraticCurveTo(Math.sin(ang) * 8, -5, Math.sin(ang) * 15, -13);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCopperSprinkler(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#c8723d';
  ctx.strokeStyle = '#5c2c12';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, 7.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(time * 3.2);
  ctx.strokeStyle = '#edc25e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(12, 0);
  ctx.stroke();

  ctx.fillStyle = 'rgba(154, 234, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(-15, 2, 2.2, 0, Math.PI * 2);
  ctx.arc(15, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCedarBeehive(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(35, 24, 12, 0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 15, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e7a944';
  ctx.strokeStyle = '#683f12';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-12, -7, 24, 22, 3);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(104, 63, 18, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-11, 1);
  ctx.lineTo(11, 1);
  ctx.moveTo(-11, 8);
  ctx.lineTo(11, 8);
  ctx.stroke();

  ctx.fillStyle = '#3a220a';
  ctx.beginPath();
  ctx.arc(0, 13, 3.2, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#8e5832';
  ctx.strokeStyle = '#4a2b14';
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.lineTo(0, -17);
  ctx.lineTo(16, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawGlassCloche(ctx, cx, cy, rx, ry) {
  ctx.save();
  ctx.translate(cx, cy);
  const domeGrad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, 4, 0, 0, rx * 1.2);
  domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.44)');
  domeGrad.addColorStop(0.55, 'rgba(204, 240, 245, 0.18)');
  domeGrad.addColorStop(1, 'rgba(145, 204, 212, 0.28)');
  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = 'rgba(232, 252, 255, 0.9)';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(0, 6, rx, ry, 0, Math.PI, 0);
  ctx.quadraticCurveTo(0, 16, -rx, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(242, 252, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(0, -ry + 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-4, 6, rx * 0.72, Math.PI * 1.15, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

export function drawGardenerGloveGrip(ctx, gx, gy, angle = 0) {
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(angle);

  ctx.fillStyle = '#5a8754';
  ctx.strokeStyle = '#294727';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(8, -11, 18, 22, 6);
  ctx.fill();
  ctx.stroke();

  const gloveGrad = ctx.createLinearGradient(-10, -10, 12, 12);
  gloveGrad.addColorStop(0, '#f2d5a4');
  gloveGrad.addColorStop(1, '#cfa468');
  ctx.fillStyle = gloveGrad;
  ctx.strokeStyle = '#6a4722';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.roundRect(-9, -11, 20, 21, 7);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(106, 71, 34, 0.55)';
  ctx.lineWidth = 1.1;
  for (const fy of [-5, 0, 5]) {
    ctx.beginPath();
    ctx.moveTo(-8, fy);
    ctx.lineTo(1, fy);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCopperWateringCanInHand(ctx, world, hand, time) {
  const bob = Math.sin(time * 2.8) * 1.8;
  const x = hand.handX;
  const y = hand.handY + bob;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.3, 1.3);
  ctx.rotate(hand.canTiltAngle);

  ctx.fillStyle = 'rgba(34, 22, 12, 0.17)';
  ctx.beginPath();
  ctx.ellipse(4, 42, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#733417';
  ctx.lineWidth = 7.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -18);
  ctx.bezierCurveTo(38, -32, 46, 14, 24, 20);
  ctx.stroke();
  ctx.strokeStyle = '#e59c5e';
  ctx.lineWidth = 4.4;
  ctx.stroke();

  const spoutGrad = ctx.createLinearGradient(-48, -10, -10, 14);
  spoutGrad.addColorStop(0, '#e69a5e');
  spoutGrad.addColorStop(0.5, '#c86736');
  spoutGrad.addColorStop(1, '#8c3f1d');
  ctx.fillStyle = spoutGrad;
  ctx.strokeStyle = '#5c2810';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-14, 16);
  ctx.lineTo(-48, -7);
  ctx.lineTo(-45, -14);
  ctx.lineTo(-12, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(-49, -11);
  ctx.rotate(-0.62);
  ctx.fillStyle = '#ebb85a';
  ctx.strokeStyle = '#6d4412';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.8, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5b3910';
  for (let dot = -6; dot <= 6; dot += 4) {
    ctx.beginPath();
    ctx.arc(-2, dot, 1.05, 0, Math.PI * 2);
    ctx.arc(1.8, dot + 1.5, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const bodyGrad = ctx.createLinearGradient(-20, -22, 26, 26);
  bodyGrad.addColorStop(0, '#f2aa6d');
  bodyGrad.addColorStop(0.32, '#d67442');
  bodyGrad.addColorStop(0.72, '#ae4f24');
  bodyGrad.addColorStop(1, '#793113');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#52220d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -18);
  ctx.lineTo(22, -18);
  ctx.lineTo(25, 22);
  ctx.quadraticCurveTo(2, 29, -21, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e59a5d';
  ctx.beginPath();
  ctx.ellipse(2, -18, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4c88b0';
  ctx.beginPath();
  ctx.ellipse(5, -18, 13, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 240, 206, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-11, -10, 6.5, 27, 3);
  ctx.fill();

  const fillRatio = Math.max(0, Math.min(1, world.waterCanLevel / Math.max(1, world.maxWaterCan)));
  ctx.fillStyle = 'rgba(38, 20, 10, 0.62)';
  ctx.beginPath();
  ctx.roundRect(7, -8, 6.8, 24, 3);
  ctx.fill();
  const fillH = Math.round(20 * fillRatio);
  ctx.fillStyle = fillRatio <= 0.2 ? '#e89048' : '#7ae2ff';
  ctx.beginPath();
  ctx.roundRect(8.5, 14 - fillH, 3.8, fillH, 2);
  ctx.fill();

  drawGardenerGloveGrip(ctx, 35, -3, 0.34);
  ctx.restore();
}

export function drawGardenerHandTool(ctx, world, hand, time) {
  if (hand.activeTool === 'watering_can') {
    drawCopperWateringCanInHand(ctx, world, hand, time);
    return;
  }

  if (!hand.pointerInsideCanvas && hand.hoveredBedId === null) return;

  const swing = hand.toolSwingTimer > 0 ? Math.sin((hand.toolSwingTimer / 0.24) * Math.PI) * -0.45 : 0;
  ctx.save();
  ctx.translate(hand.handX, hand.handY);
  ctx.rotate(swing);

  if (hand.activeTool === 'basket') {
    ctx.fillStyle = '#cf9651';
    ctx.strokeStyle = '#5c3b1a';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-23, -2);
    ctx.lineTo(23, -2);
    ctx.lineTo(18, 21);
    ctx.lineTo(-18, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#8b5c2b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -2, 18, Math.PI, 0);
    ctx.stroke();
    drawGardenerGloveGrip(ctx, 0, -18, 0.15);
  } else if (hand.activeTool === 'trowel') {
    ctx.rotate(-0.45);
    ctx.fillStyle = '#9b6538';
    ctx.strokeStyle = '#4c2f17';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-4.5, -18, 9, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9aa7ad';
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(7.5, 0);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hand.activeTool === 'seeds') {
    const crop = CROP_BY_ID[hand.activeSeedId];
    ctx.rotate(-0.18);
    ctx.fillStyle = '#f8efd9';
    ctx.strokeStyle = '#734b28';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-15, -19, 30, 36, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = crop ? crop.accentColor : '#3d7a47';
    ctx.beginPath();
    ctx.arc(0, -2, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (hand.activeTool === 'compost') {
    ctx.rotate(-0.3);
    ctx.fillStyle = '#b97b42';
    ctx.strokeStyle = '#5a3519';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-15, -6, 30, 19, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4a2e1a';
    ctx.beginPath();
    ctx.ellipse(0, -6, 13, 6.5, 0, Math.PI, 0);
    ctx.fill();
  } else if (hand.activeTool === 'shears') {
    ctx.strokeStyle = '#6c7a80';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(12, 12);
    ctx.moveTo(12, -12);
    ctx.lineTo(-12, 12);
    ctx.stroke();
    ctx.strokeStyle = '#b85c30';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-11, 13, 5, 0, Math.PI * 2);
    ctx.arc(11, 13, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
