// Procedural botanical illustrations for all 24 original heirloom crops across 5 unmistakable
// growth stages, plus cached 64x64 offscreen canvas icons (data:image/png) for HUD packets & basket.

import { CROP_BY_ID } from '../data/heirloom-crops.js';
import { HONEY_ITEM_ID } from '../simulation/weather-and-market.js';

const iconDataUrlCache = new Map();

function drawLeaf(ctx, x, y, len, wid, angle, fill, stroke = '#254220') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.48, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.48, wid, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(len * 0.78, 0);
  ctx.strokeStyle = 'rgba(255, 252, 234, 0.36)';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.restore();
}

function drawGroundShadow(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.fillStyle = 'rgba(26, 16, 8, 0.26)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWoodenMarkerStake(ctx, x, y, accentColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.08);
  ctx.fillStyle = '#cf9f6a';
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.lineTo(-5, -18);
  ctx.lineTo(5, -18);
  ctx.lineTo(4, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, -11.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Stage 0: Freshly Sown Seed Mounds (distinct tilled hillocks + tucked pale seeds + cedar stake).
 */
export function drawStageSeed(ctx, cx, cy, bedW, bedH, crop, time) {
  const spots = [
    [-0.29, -0.15],
    [0.02, -0.19],
    [0.3, -0.11],
    [-0.19, 0.17],
    [0.17, 0.19],
  ];

  for (let i = 0; i < spots.length; i++) {
    const px = cx + spots[i][0] * bedW * 0.72;
    const py = cy + spots[i][1] * bedH * 0.62;
    ctx.fillStyle = 'rgba(50, 31, 18, 0.76)';
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 13, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(96, 65, 40, 0.64)';
    ctx.beginPath();
    ctx.ellipse(px - 1, py, 10, 4.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#efe0b4';
    ctx.strokeStyle = '#5c4022';
    ctx.lineWidth = 0.9;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.ellipse(px + s * 3.8, py - 0.8 + (s === 0 ? -1.1 : 0.4), 2.5, 1.65, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  const bob = Math.sin(time * 2) * 0.3;
  drawWoodenMarkerStake(ctx, cx + bedW * 0.34, cy - bedH * 0.21 + bob, crop.accentColor);
}

/**
 * Stage 1: Tender Cotyledon Sprouts (vibrant bright-lime twin baby leaves curving from loam).
 */
export function drawStageSprout(ctx, cx, cy, bedW, bedH, crop, time, swayPhase) {
  const spots = [
    [-0.28, -0.16, 1.05],
    [0.03, -0.19, 1.15],
    [0.3, -0.11, 1.02],
    [-0.19, 0.17, 1.18],
    [0.18, 0.18, 1.1],
  ];

  for (let i = 0; i < spots.length; i++) {
    const [ox, oy, sc] = spots[i];
    const px = cx + ox * bedW * 0.72;
    const py = cy + oy * bedH * 0.62;
    const sway = Math.sin(time * 2.4 + swayPhase + i * 0.9) * 1.4;

    drawGroundShadow(ctx, px, py + 2, 7.5 * sc, 3.5 * sc);

    ctx.strokeStyle = '#488832';
    ctx.lineWidth = 2.3 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py + 1);
    ctx.quadraticCurveTo(px + sway * 0.5, py - 7 * sc, px + sway, py - 12.5 * sc);
    ctx.stroke();

    drawLeaf(ctx, px + sway, py - 11.5 * sc, 11 * sc, 4.9 * sc, -2.55 + sway * 0.04, '#8ed254', '#336524');
    drawLeaf(ctx, px + sway, py - 11.5 * sc, 11 * sc, 4.9 * sc, -0.55 + sway * 0.04, '#a6e068', '#336524');

    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.arc(px + sway + 4.2 * sc, py - 13.5 * sc, 1.35 * sc, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws a rich, unmistakable species-tailored botanical cluster for Stages 2, 3, and 4.
 */
function drawSpeciesCluster(ctx, px, py, scale, crop, stage, time, idx) {
  const sway = Math.sin(time * 2.1 + idx * 1.35) * (stage >= 3 ? 2.1 : 1.3);
  const leafDark = crop.leafColor;
  const leafMid = crop.category === 'leafy' ? '#4e9688' : '#589f48';
  const leafBright = crop.category === 'leafy' ? '#7fc9bc' : '#80c660';

  ctx.save();
  ctx.translate(px, py);
  drawGroundShadow(ctx, 0, 3, 14.5 * scale, 6.2 * scale);

  const isTall =
    crop.category === 'vine' ||
    crop.category === 'trellis' ||
    crop.category === 'tall_flower' ||
    crop.category === 'orchid';
  const isFlowering = stage >= 3;
  const isRipe = stage >= 4;

  // Cedar stake or bamboo A-frame trellis for climbing crops
  if (crop.category === 'vine' || crop.category === 'trellis') {
    ctx.strokeStyle = crop.category === 'trellis' ? '#a48752' : '#7b502c';
    ctx.lineWidth = 2.8 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(sway * 0.3, -(isRipe ? 38 : isFlowering ? 31 : 24) * scale);
    ctx.stroke();

    if (crop.category === 'trellis') {
      ctx.lineWidth = 1.7 * scale;
      ctx.beginPath();
      ctx.moveTo(-8.5 * scale, 2);
      ctx.lineTo(sway * 0.3, -(isRipe ? 36 : 25) * scale);
      ctx.lineTo(8.5 * scale, 2);
      ctx.stroke();
    }
  }

  // Tall Sunflower stalk (Gilded Sunburst)
  if (crop.category === 'tall_flower') {
    const stalkH = (isRipe ? 36 : isFlowering ? 28 : 19) * scale;
    ctx.strokeStyle = '#3f7630';
    ctx.lineWidth = 3.4 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(sway * 0.4, -stalkH * 0.5, sway, -stalkH);
    ctx.stroke();

    drawLeaf(ctx, sway * 0.25, -stalkH * 0.35, 14.5 * scale, 6.4 * scale, -2.55, leafDark);
    drawLeaf(ctx, sway * 0.35, -stalkH * 0.52, 14.5 * scale, 6.4 * scale, -0.45, leafMid);
    if (stage >= 3) {
      drawLeaf(ctx, sway * 0.5, -stalkH * 0.68, 11.5 * scale, 5.2 * scale, -2.35, leafBright);
    }

    const headX = sway;
    const headY = -stalkH;
    if (isRipe) {
      const petals = 12;
      for (let p = 0; p < petals; p++) {
        const a = (Math.PI * 2 * p) / petals + time * 0.08;
        ctx.save();
        ctx.translate(headX, headY);
        ctx.rotate(a);
        ctx.fillStyle = p % 2 === 0 ? '#f6be24' : '#ffdb58';
        ctx.strokeStyle = '#945f10';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(10 * scale, 0, 5.5 * scale, 2.7 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#5c361a';
      ctx.strokeStyle = '#331c0b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(headX, headY, 6.8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c4832f';
      for (let d = 0; d < 6; d++) {
        const da = (Math.PI * 2 * d) / 6;
        ctx.beginPath();
        ctx.arc(headX + Math.cos(da) * 3.2 * scale, headY + Math.sin(da) * 3.2 * scale, 1.15 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isFlowering) {
      ctx.fillStyle = '#e8bd34';
      ctx.strokeStyle = '#3a6625';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(headX, headY, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Base foliage rosette
  const leafCount = stage >= 3 ? 6 : 4;
  const leafLen = (stage >= 4 ? 16 : stage === 3 ? 14 : 12) * scale;
  const leafWid =
    crop.category === 'squash' || crop.category === 'melon'
      ? 7.5 * scale
      : crop.category === 'leafy'
        ? 6.6 * scale
        : 5 * scale;
  for (let l = 0; l < leafCount; l++) {
    const spread = -Math.PI + 0.35 + (l / Math.max(1, leafCount - 1)) * (Math.PI - 0.7);
    const col = l % 3 === 0 ? leafDark : l % 3 === 1 ? leafMid : leafBright;
    drawLeaf(ctx, sway * 0.25, -2 * scale, leafLen, leafWid, spread + sway * 0.03, col);
  }

  if (isTall) {
    const vh = (isRipe ? 27 : 20) * scale;
    drawLeaf(ctx, sway * 0.3, -vh * 0.5, 12.5 * scale, 4.7 * scale, -2.5, leafMid);
    drawLeaf(ctx, sway * 0.35, -vh * 0.62, 12.5 * scale, 4.7 * scale, -0.5, leafBright);
    drawLeaf(ctx, sway * 0.45, -vh * 0.85, 10.5 * scale, 4.2 * scale, -2.2, leafDark);
  }

  // ---- STAGE 3 BLOSSOMS (Colorful unmistakable flowering buds) ----
  if (stage === 3) {
    const budColor =
      crop.category === 'flower' || crop.category === 'orchid'
        ? crop.accentColor
        : crop.category === 'vine' || crop.category === 'squash'
          ? '#f8d348'
          : '#fff9eb';
    const budSpots = isTall
      ? [[-6.5, -18], [6.5, -24], [0, -30]]
      : [[-7.5, -11.5], [6.5, -12.5], [0, -17]];
    for (const [bx, by] of budSpots) {
      const fx = bx * scale + sway * 0.6;
      const fy = by * scale;
      ctx.fillStyle = budColor;
      ctx.strokeStyle = 'rgba(45, 33, 24, 0.55)';
      ctx.lineWidth = 0.85;
      for (let p = 0; p < 5; p++) {
        const a = (Math.PI * 2 * p) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 2.6 * scale, fy + Math.sin(a) * 2.6 * scale, 2.4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e7a928';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.9 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- STAGE 4 RIPE HARVEST (Lush species-specific heirloom produce!) ----
  if (isRipe) {
    if (crop.category === 'root') {
      const bx = sway * 0.15;
      const by = 1 * scale;
      const grad = ctx.createRadialGradient(bx - 3 * scale, by - 4 * scale, 1.5, bx, by, 10.5 * scale);
      grad.addColorStop(0, crop.secondaryColor);
      grad.addColorStop(0.55, crop.accentColor);
      grad.addColorStop(1, crop.id === 'frost_parsnip' ? '#8c7848' : '#681c2b');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#3f211b';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      if (crop.id === 'frost_parsnip') {
        ctx.moveTo(bx - 6.5 * scale, by - 4 * scale);
        ctx.lineTo(bx + 6.5 * scale, by - 4 * scale);
        ctx.lineTo(bx, by + 10 * scale);
        ctx.closePath();
      } else {
        ctx.ellipse(bx, by, 9.2 * scale, 8 * scale, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(bx - 3 * scale, by - 2.5 * scale, 2.5 * scale, 1.4 * scale, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.category === 'leafy') {
      // Ruffled Snowdrop Kale jade-silver head
      for (let r = 0; r < 7; r++) {
        const a = (Math.PI * 2 * r) / 7;
        drawLeaf(
          ctx,
          sway * 0.3,
          -8 * scale,
          12.5 * scale,
          6.2 * scale,
          a,
          r % 2 === 0 ? crop.accentColor : crop.secondaryColor,
          '#204d46',
        );
      }
      ctx.fillStyle = '#e8fbf6';
      ctx.beginPath();
      ctx.arc(sway * 0.3, -8 * scale, 4.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.category === 'leek') {
      // Pearlescent tall Crystal Leek stalks
      for (const ox of [-5.5, 0, 5.5]) {
        ctx.fillStyle = crop.secondaryColor;
        ctx.strokeStyle = '#355c3e';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect((ox - 2.6) * scale + sway * 0.25, -18 * scale, 5.2 * scale, 20 * scale, 2.4 * scale);
        ctx.fill();
        ctx.stroke();
        drawLeaf(ctx, ox * scale + sway * 0.3, -17 * scale, 12 * scale, 3.2 * scale, -1.9, crop.accentColor, '#265336');
        drawLeaf(ctx, ox * scale + sway * 0.3, -17 * scale, 12 * scale, 3.2 * scale, -1.2, crop.leafColor, '#265336');
      }
    } else if (crop.category === 'thistle') {
      // Sculpted Gilded Artichoke crown with violet silk apex
      const fx = sway * 0.3;
      const fy = -12 * scale;
      for (let b = -2; b <= 2; b++) {
        drawLeaf(ctx, fx, fy + 4 * scale, 12 * scale, 4.6 * scale, -Math.PI * 0.5 + b * 0.32, '#5e964b', '#274d24');
      }
      ctx.fillStyle = crop.accentColor;
      ctx.strokeStyle = '#274d24';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 8.8 * scale, 10.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Violet silk crown tuft
      ctx.fillStyle = crop.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(fx, fy - 9 * scale, 5.2 * scale, 3.4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.category === 'orchid') {
      // Luminous Conservatory Aurora Orchid on arched stem
      const stalkH = 30 * scale;
      ctx.strokeStyle = '#2d6854';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(sway - 6 * scale, -stalkH * 0.6, sway + 4 * scale, -stalkH);
      ctx.stroke();
      const blooms = [[sway - 1 * scale, -stalkH * 0.65, 0.9], [sway + 4 * scale, -stalkH, 1.15]];
      for (const [bx, by, bsc] of blooms) {
        for (let p = 0; p < 5; p++) {
          const a = (Math.PI * 2 * p) / 5 - 0.3;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(a);
          ctx.fillStyle = p % 2 === 0 ? crop.accentColor : '#f29ad0';
          ctx.strokeStyle = '#6e1d4f';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.ellipse(4.5 * scale * bsc, 0, 5.2 * scale * bsc, 3 * scale * bsc, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = crop.secondaryColor;
        ctx.beginPath();
        ctx.arc(bx, by, 2.8 * scale * bsc, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'berry') {
      const berries = [
        [-8.5, -5, 1.04],
        [7.5, -6, 1.08],
        [0, -13.5, 0.98],
      ];
      for (const [bx, by, bsc] of berries) {
        const fx = bx * scale + sway * 0.45;
        const fy = by * scale;
        ctx.fillStyle = crop.accentColor;
        ctx.strokeStyle = crop.id === 'iceberry_currant' ? '#1c4b75' : '#6e1622';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        if (crop.id === 'iceberry_currant') {
          ctx.arc(fx, fy, 5.4 * scale * bsc, 0, Math.PI * 2);
        } else {
          ctx.moveTo(fx, fy - 5.2 * scale * bsc);
          ctx.bezierCurveTo(fx + 6.4 * scale * bsc, fy - 4 * scale * bsc, fx + 5.2 * scale * bsc, fy + 4 * scale * bsc, fx, fy + 7 * scale * bsc);
          ctx.bezierCurveTo(fx - 5.2 * scale * bsc, fy + 4 * scale * bsc, fx - 6.4 * scale * bsc, fy - 4 * scale * bsc, fx, fy - 5.2 * scale * bsc);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = crop.id === 'iceberry_currant' ? '#ffffff' : '#ffe59c';
        ctx.fillRect(fx - 2 * scale, fy - 1 * scale, 1.3 * scale, 1.3 * scale);
        ctx.fillRect(fx + 1.5 * scale, fy + 0.6 * scale, 1.3 * scale, 1.3 * scale);
        ctx.fillStyle = '#3c7e38';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 4.8 * scale * bsc, 3.8 * scale * bsc, 1.7 * scale * bsc, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'vine') {
      const tomatoes = [
        [-7.5, -11, 6.6],
        [6.5, -19, 7.2],
        [-3, -28.5, 6.2],
      ];
      for (const [tx, ty, rad] of tomatoes) {
        const fx = tx * scale + sway * 0.45;
        const fy = ty * scale;
        const grad = ctx.createRadialGradient(fx - 2 * scale, fy - 2 * scale, 1, fx, fy, rad * scale);
        grad.addColorStop(0, '#ff8d66');
        grad.addColorStop(0.45, crop.accentColor);
        grad.addColorStop(1, '#8c1f14');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#5c1810';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(fx, fy, rad * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 250, 240, 0.78)';
        ctx.beginPath();
        ctx.ellipse(fx - 2.2 * scale, fy - 2.2 * scale, 2 * scale, 1.15 * scale, -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'trellis') {
      const pods = [
        [-7.5, -12, 0.35],
        [6.5, -19, -0.3],
        [-4, -27, 0.25],
        [5.5, -29, -0.45],
      ];
      for (const [ox, oy, rot] of pods) {
        ctx.save();
        ctx.translate(ox * scale + sway * 0.4, oy * scale);
        ctx.rotate(rot);
        ctx.fillStyle = '#8ad14a';
        ctx.strokeStyle = '#2d6122';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.3 * scale, 8.8 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(235, 255, 196, 0.6)';
        ctx.beginPath();
        ctx.arc(-0.5 * scale, -3.5 * scale, 1.55 * scale, 0, Math.PI * 2);
        ctx.arc(-0.5 * scale, 0.5 * scale, 1.55 * scale, 0, Math.PI * 2);
        ctx.arc(-0.5 * scale, 4.1 * scale, 1.45 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (crop.category === 'bush') {
      const fruits = [
        [-7.5, -9, 1.04],
        [6.5, -11, 1.08],
        [0, -17.5, 0.96],
      ];
      for (const [fx0, fy0, fsc] of fruits) {
        const fx = fx0 * scale + sway * 0.45;
        const fy = fy0 * scale;
        ctx.fillStyle = crop.accentColor;
        ctx.strokeStyle = '#472212';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        if (crop.id === 'velvet_fig') {
          ctx.moveTo(fx, fy - 6.2 * scale * fsc);
          ctx.bezierCurveTo(fx + 6.2 * scale * fsc, fy - 1 * scale * fsc, fx + 5.2 * scale * fsc, fy + 6.2 * scale * fsc, fx, fy + 6.2 * scale * fsc);
          ctx.bezierCurveTo(fx - 5.2 * scale * fsc, fy + 6.2 * scale * fsc, fx - 6.2 * scale * fsc, fy - 1 * scale * fsc, fx, fy - 6.2 * scale * fsc);
        } else {
          ctx.roundRect(fx - 5.4 * scale * fsc, fy - 5.4 * scale * fsc, 10.8 * scale * fsc, 11 * scale * fsc, 4 * scale * fsc);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 248, 224, 0.58)';
        ctx.beginPath();
        ctx.ellipse(fx - 1.8 * scale, fy - 1.8 * scale, 1.7 * scale, 2.7 * scale, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'squash' || crop.category === 'melon') {
      const fx = sway * 0.15;
      const fy = -5 * scale;
      const rx = 13 * scale;
      const ry = 10 * scale;
      ctx.fillStyle = crop.accentColor;
      ctx.strokeStyle = crop.category === 'squash' ? '#6c320d' : '#265930';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = crop.category === 'squash' ? 'rgba(122, 52, 12, 0.54)' : 'rgba(34, 88, 42, 0.58)';
      ctx.lineWidth = 1.3;
      for (const offset of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(fx + offset * rx * 0.45, fy, rx * 0.34, ry * 0.96, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#3b6a2c';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(fx, fy - ry + 1);
      ctx.quadraticCurveTo(fx + 3 * scale, fy - ry - 6 * scale, fx + 7.5 * scale, fy - ry - 4 * scale);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 250, 232, 0.52)';
      ctx.beginPath();
      ctx.ellipse(fx - 4 * scale, fy - 3.5 * scale, 3.2 * scale, 1.7 * scale, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.category === 'herb') {
      for (let s = -1; s <= 1; s++) {
        const sx = s * 6.8 * scale + sway * 0.55;
        ctx.strokeStyle = crop.leafColor;
        ctx.lineWidth = 1.9 * scale;
        ctx.beginPath();
        ctx.moveTo(s * 2 * scale, -2 * scale);
        ctx.lineTo(sx, -23 * scale);
        ctx.stroke();
        drawLeaf(ctx, sx, -11 * scale, 8.5 * scale, 3.8 * scale, -2.5, crop.accentColor, '#235943');
        drawLeaf(ctx, sx, -15.5 * scale, 8.5 * scale, 3.8 * scale, -0.6, crop.secondaryColor, '#235943');
        ctx.fillStyle = crop.id === 'sun_chive' ? crop.accentColor : crop.secondaryColor;
        ctx.beginPath();
        ctx.arc(sx, -23 * scale, 3.5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'flower') {
      if (crop.id === 'linden_lavender') {
        for (let s = -1; s <= 1; s++) {
          const sx = s * 6.4 * scale + sway * 0.7;
          ctx.strokeStyle = '#4e7957';
          ctx.lineWidth = 1.6 * scale;
          ctx.beginPath();
          ctx.moveTo(s * 2.5 * scale, -2 * scale);
          ctx.lineTo(sx, -27 * scale);
          ctx.stroke();
          for (let f = 0; f < 5; f++) {
            const fy = -14 * scale - f * 3.4 * scale;
            ctx.fillStyle = f % 2 === 0 ? crop.accentColor : crop.secondaryColor;
            ctx.beginPath();
            ctx.ellipse(sx - 2.2 * scale, fy, 2.8 * scale, 1.9 * scale, -0.4, 0, Math.PI * 2);
            ctx.ellipse(sx + 2.2 * scale, fy, 2.8 * scale, 1.9 * scale, 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const blooms = [
          [-6.5, -15.5, 0.92],
          [6.5, -16.5, 0.96],
          [0, -24, 1.12],
        ];
        for (const [bx, by, bsc] of blooms) {
          const fx = bx * scale + sway * 0.65;
          const fy = by * scale;
          const petals =
            crop.id === 'starlight_dahlia'
              ? 10
              : crop.id === 'copper_saffron' || crop.id === 'winter_hellebore'
                ? 6
                : 8;
          for (let p = 0; p < petals; p++) {
            const a = (Math.PI * 2 * p) / petals;
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(a);
            ctx.fillStyle = p % 2 === 0 ? crop.accentColor : crop.secondaryColor;
            ctx.strokeStyle = 'rgba(55, 25, 18, 0.48)';
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.ellipse(4.8 * scale * bsc, 0, 4.4 * scale * bsc, 2.4 * scale * bsc, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = crop.id === 'copper_saffron' ? '#e8381d' : '#ffdf6b';
          ctx.beginPath();
          ctx.arc(fx, fy, 2.7 * scale * bsc, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  ctx.restore();
}

/**
 * Main entry point called by GardenCanvasRenderer to paint a bed's full multi-plant crop canopy.
 */
export function drawBedCrop(ctx, bed, centerX, centerY, bedW, bedH, time) {
  if (!bed.crop) return;
  const crop = CROP_BY_ID[bed.crop.cropId];
  if (!crop) return;

  const stage = bed.crop.stage ?? 0;

  if (bed.crop.withered) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    for (let i = -1; i <= 1; i++) {
      const px = centerX + i * bedW * 0.22;
      const py = centerY + (i === 0 ? 4 : -4);
      drawLeaf(ctx, px, py, 14, 4.8, -2.6, '#8a7352', '#524029');
      drawLeaf(ctx, px, py, 14, 4.8, -0.5, '#9d8259', '#524029');
    }
    ctx.restore();
    return;
  }

  if (stage === 0) {
    drawStageSeed(ctx, centerX, centerY, bedW, bedH, crop, time);
    return;
  }

  if (stage === 1) {
    drawStageSprout(ctx, centerX, centerY, bedW, bedH, crop, time, bed.crop.swayPhase || 0);
    return;
  }

  // Sculptural, bold botanical individuals (3–4 generous hero plants per bed that scale cleanly
  // to both 3x4 and 4x4 raised terraces without overlapping neighboring water/soil gauges!)
  const sizeMult = Math.max(0.86, Math.min(1.4, Math.min(bedW / 138, bedH / 98)));
  const isLarge = crop.category === 'squash' || crop.category === 'melon' || crop.category === 'thistle';
  const isTall =
    crop.category === 'vine' ||
    crop.category === 'trellis' ||
    crop.category === 'tall_flower' ||
    crop.category === 'orchid';
  const stageBoost = (stage === 4 ? 1.44 : stage === 3 ? 1.28 : 1.14) * sizeMult;
  const layout = isLarge
    ? [
        [-0.25, -0.08, 1.18 * stageBoost],
        [0.24, -0.06, 1.15 * stageBoost],
        [0.0, 0.21, 1.26 * stageBoost],
      ]
    : isTall
      ? [
          [-0.26, -0.04, 1.12 * stageBoost],
          [0.26, -0.02, 1.14 * stageBoost],
          [0.0, 0.22, 1.22 * stageBoost],
        ]
      : [
          [-0.26, -0.1, 1.1 * stageBoost],
          [0.26, -0.08, 1.12 * stageBoost],
          [-0.14, 0.21, 1.18 * stageBoost],
          [0.19, 0.2, 1.16 * stageBoost],
        ];

  for (let i = 0; i < layout.length; i++) {
    const [ox, oy, sc] = layout[i];
    const px = centerX + ox * bedW * 0.82;
    const py = centerY + oy * bedH * 0.64;
    drawSpeciesCluster(ctx, px, py, sc, crop, stage, time, bed.id * 7 + i);
  }

  // Clean sunlit harvest sparkles gently twinkling above ripe Stage 4 crops
  if (stage === 4) {
    ctx.save();
    for (let s = 0; s < 3; s++) {
      const phase = time * 2.5 + bed.id * 1.7 + s * 2.1;
      const alpha = 0.42 + 0.58 * Math.abs(Math.sin(phase));
      const sx = centerX + Math.cos(phase * 0.7 + s) * bedW * 0.3;
      const sy = centerY - 24 - Math.sin(phase) * 8 - s * 4;
      const r = 3.8 + Math.sin(phase * 1.4) * 1.2;
      ctx.fillStyle = `rgba(255, 244, 178, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r * 0.32, sy - r * 0.32);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx + r * 0.32, sy + r * 0.32);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r * 0.32, sy + r * 0.32);
      ctx.lineTo(sx - r, sy);
      ctx.lineTo(sx - r * 0.32, sy - r * 0.32);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Generates and caches a crisp 56x56 botanical illustration data:image/png for HUD Seed Packets & Harvest Basket.
 */
export function getCropIconDataUrl(itemId) {
  if (iconDataUrlCache.has(itemId)) {
    return iconDataUrlCache.get(itemId);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 56;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createRadialGradient(24, 20, 4, 28, 28, 28);
  bg.addColorStop(0, '#fffdf7');
  bg.addColorStop(1, '#ede1c5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 56, 56);

  if (itemId === HONEY_ITEM_ID) {
    ctx.fillStyle = '#e79e22';
    ctx.strokeStyle = '#6c3e08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 18, 28, 28, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe588';
    ctx.beginPath();
    ctx.ellipse(22, 26, 4, 7, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c86b3c';
    ctx.beginPath();
    ctx.roundRect(13, 11, 30, 9, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    const crop = CROP_BY_ID[itemId];
    if (crop) {
      const yPos =
        crop.category === 'tall_flower' ||
        crop.category === 'vine' ||
        crop.category === 'trellis' ||
        crop.category === 'orchid'
          ? 48
          : 42;
      const sc =
        crop.category === 'tall_flower' || crop.category === 'orchid'
          ? 1.0
          : crop.category === 'squash' || crop.category === 'melon' || crop.category === 'thistle'
            ? 1.28
            : 1.24;
      drawSpeciesCluster(ctx, 28, yPos, sc, crop, 4, 0.4, 0);
    }
  }

  const url = canvas.toDataURL('image/png');
  iconDataUrlCache.set(itemId, url);
  return url;
}
