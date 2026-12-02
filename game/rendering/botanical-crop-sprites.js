// Procedural botanical illustrations for all 15 heirloom crops across 5 unmistakable growth stages,
// plus cached offscreen canvas icons (data:image/png) for Seed Satchel and Harvest Basket HUD cards.

import { CROP_BY_ID } from '../data/crops-and-seasons.js';
import { HONEY_ITEM_ID } from '../simulation/weather-and-market.js';

const iconDataUrlCache = new Map();

function drawLeaf(ctx, x, y, len, wid, angle, fill, stroke = '#284522') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.48, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.48, wid, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  // Delicate central leaf vein
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(len * 0.78, 0);
  ctx.strokeStyle = 'rgba(255, 252, 232, 0.35)';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.restore();
}

function drawGroundShadow(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.fillStyle = 'rgba(28, 18, 10, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWoodenMarkerStake(ctx, x, y, accentColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.08);
  ctx.fillStyle = '#c89b68';
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3.5, 2);
  ctx.lineTo(-4.5, -16);
  ctx.lineTo(4.5, -16);
  ctx.lineTo(3.5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Painted species color dot on the little wooden garden tag
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, -10.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Stage 0: Freshly Sown Seed Mounds (distinct dark soil hillocks + tucked pale seeds + garden stake).
 */
function drawStageSeed(ctx, cx, cy, bedW, bedH, crop, time) {
  const spots = [
    [-0.28, -0.14],
    [0.02, -0.18],
    [0.29, -0.1],
    [-0.18, 0.16],
    [0.16, 0.18],
  ];

  for (let i = 0; i < spots.length; i++) {
    const px = cx + spots[i][0] * bedW * 0.72;
    const py = cy + spots[i][1] * bedH * 0.62;
    // Soft soil mound
    ctx.fillStyle = 'rgba(54, 34, 20, 0.72)';
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(92, 62, 38, 0.6)';
    ctx.beginPath();
    ctx.ellipse(px - 1, py, 8.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tucked heirloom seeds peeking out of furrow
    ctx.fillStyle = '#ead7a8';
    ctx.strokeStyle = '#5f4324';
    ctx.lineWidth = 0.85;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.ellipse(px + s * 3.4, py - 0.8 + (s === 0 ? -1 : 0.4), 2.3, 1.5, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Wooden plant label stake at upper right corner of bed
  const bob = Math.sin(time * 2) * 0.3;
  drawWoodenMarkerStake(ctx, cx + bedW * 0.33, cy - bedH * 0.2 + bob, crop.accentColor);
}

/**
 * Stage 1: Tender Cotyledon Sprouts (vibrant twin bright-lime baby leaves curving from soil).
 */
function drawStageSprout(ctx, cx, cy, bedW, bedH, crop, time, swayPhase) {
  const spots = [
    [-0.27, -0.15, 0.95],
    [0.03, -0.18, 1.05],
    [0.29, -0.1, 0.92],
    [-0.18, 0.16, 1.08],
    [0.16, 0.17, 1.0],
  ];

  for (let i = 0; i < spots.length; i++) {
    const [ox, oy, sc] = spots[i];
    const px = cx + ox * bedW * 0.72;
    const py = cy + oy * bedH * 0.62;
    const sway = Math.sin(time * 2.4 + swayPhase + i * 0.9) * 1.4;

    drawGroundShadow(ctx, px, py + 2, 7 * sc, 3.2 * sc);

    // Stem
    ctx.strokeStyle = '#4e8a35';
    ctx.lineWidth = 2.1 * sc;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py + 1);
    ctx.quadraticCurveTo(px + sway * 0.5, py - 6 * sc, px + sway, py - 11 * sc);
    ctx.stroke();

    // Twin bright chartreuse cotyledons
    drawLeaf(ctx, px + sway, py - 10 * sc, 10 * sc, 4.4 * sc, -2.55 + sway * 0.04, '#8ecf55', '#366927');
    drawLeaf(ctx, px + sway, py - 10 * sc, 10 * sc, 4.4 * sc, -0.55 + sway * 0.04, '#a2dc64', '#366927');

    // Morning dew highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(px + sway + 4 * sc, py - 12 * sc, 1.2 * sc, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws a single lush plant tuft for Stages 2, 3, or 4 tailored to each of the 15 crop species.
 */
function drawSpeciesCluster(ctx, px, py, scale, crop, stage, time, idx) {
  const sway = Math.sin(time * 2.1 + idx * 1.35) * (stage >= 3 ? 2.1 : 1.3);
  const leafDark = crop.leafColor;
  const leafMid = '#589c49';
  const leafBright = '#7fc25f';

  ctx.save();
  ctx.translate(px, py);

  // Ground shadow under foliage tuft
  drawGroundShadow(ctx, 0, 3, 14 * scale, 6 * scale);

  const isTall = crop.category === 'vine' || crop.category === 'trellis' || crop.category === 'tall_flower';
  const isFlowering = stage >= 3;
  const isRipe = stage >= 4;

  // Cedar stake or bamboo trellis for climbing crops (Tomatoes & Snap Peas)
  if (crop.category === 'vine' || crop.category === 'trellis') {
    ctx.strokeStyle = crop.category === 'trellis' ? '#9e8453' : '#7b5230';
    ctx.lineWidth = 2.6 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(sway * 0.3, -(isRipe ? 36 : isFlowering ? 30 : 23) * scale);
    ctx.stroke();

    if (crop.category === 'trellis') {
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(-8 * scale, 2);
      ctx.lineTo(sway * 0.3, -(isRipe ? 34 : 24) * scale);
      ctx.lineTo(8 * scale, 2);
      ctx.stroke();
    }
  }

  // Tall flower stalk (Gilded Sunburst)
  if (crop.category === 'tall_flower') {
    const stalkH = (isRipe ? 34 : isFlowering ? 27 : 18) * scale;
    ctx.strokeStyle = '#3f7630';
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(sway * 0.4, -stalkH * 0.5, sway, -stalkH);
    ctx.stroke();

    drawLeaf(ctx, sway * 0.25, -stalkH * 0.35, 14 * scale, 6.2 * scale, -2.55, leafDark);
    drawLeaf(ctx, sway * 0.35, -stalkH * 0.52, 14 * scale, 6.2 * scale, -0.45, leafMid);
    if (stage >= 3) {
      drawLeaf(ctx, sway * 0.5, -stalkH * 0.68, 11 * scale, 5 * scale, -2.35, leafBright);
    }

    // Sunflower head
    const headX = sway;
    const headY = -stalkH;
    if (isRipe) {
      const petals = 12;
      for (let p = 0; p < petals; p++) {
        const a = (Math.PI * 2 * p) / petals + time * 0.1;
        ctx.save();
        ctx.translate(headX, headY);
        ctx.rotate(a);
        ctx.fillStyle = p % 2 === 0 ? '#f6be28' : '#ffd857';
        ctx.strokeStyle = '#996512';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(9.5 * scale, 0, 5.2 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#5c361a';
      ctx.strokeStyle = '#331c0b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(headX, headY, 6.4 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Golden seed ring detail
      ctx.fillStyle = '#b97b2e';
      for (let d = 0; d < 6; d++) {
        const da = (Math.PI * 2 * d) / 6;
        ctx.beginPath();
        ctx.arc(headX + Math.cos(da) * 3 * scale, headY + Math.sin(da) * 3 * scale, 1.05 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isFlowering) {
      // Swelling yellow bud
      ctx.fillStyle = '#e5b933';
      ctx.strokeStyle = '#3d6927';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(headX, headY, 5.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Base foliage rosette for roots, berries, herbs, flowers, vines, squash, melons
  const leafCount = stage >= 3 ? 6 : 4;
  const leafLen = (stage >= 4 ? 15.5 : stage === 3 ? 13.5 : 11.5) * scale;
  const leafWid = (crop.category === 'squash' || crop.category === 'melon' ? 7.2 : 4.8) * scale;
  for (let l = 0; l < leafCount; l++) {
    const spread = -Math.PI + 0.35 + (l / Math.max(1, leafCount - 1)) * (Math.PI - 0.7);
    const col = l % 3 === 0 ? leafDark : l % 3 === 1 ? leafMid : leafBright;
    drawLeaf(ctx, sway * 0.25, -2 * scale, leafLen, leafWid, spread + sway * 0.03, col);
  }

  if (isTall) {
    // Upper vine canopy leaves
    const vh = (isRipe ? 26 : 19) * scale;
    drawLeaf(ctx, sway * 0.3, -vh * 0.5, 12 * scale, 4.5 * scale, -2.5, leafMid);
    drawLeaf(ctx, sway * 0.35, -vh * 0.62, 12 * scale, 4.5 * scale, -0.5, leafBright);
    drawLeaf(ctx, sway * 0.45, -vh * 0.85, 10 * scale, 4 * scale, -2.2, leafDark);
  }

  // ---- STAGE 3 BLOSSOMS (Unmistakable colorful flowering stage) ----
  if (stage === 3) {
    const budColor =
      crop.category === 'flower'
        ? crop.accentColor
        : crop.category === 'vine' || crop.category === 'squash'
          ? '#f8d348'
          : '#fff9eb';
    const budSpots = isTall
      ? [[-6, -18], [6, -23], [0, -29]]
      : [[-7, -11], [6, -12], [0, -16]];
    for (const [bx, by] of budSpots) {
      const fx = bx * scale + sway * 0.6;
      const fy = by * scale;
      ctx.fillStyle = budColor;
      ctx.strokeStyle = 'rgba(45, 33, 24, 0.55)';
      ctx.lineWidth = 0.8;
      for (let p = 0; p < 5; p++) {
        const a = (Math.PI * 2 * p) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 2.4 * scale, fy + Math.sin(a) * 2.4 * scale, 2.2 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e7a928';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- STAGE 4 RIPE HARVEST (Lush species-specific produce!) ----
  if (isRipe) {
    if (crop.category === 'root') {
      // Dew Radish / Ember Turnip plump root bulb peeking out of soil!
      const bx = sway * 0.15;
      const by = 1 * scale;
      const grad = ctx.createRadialGradient(bx - 3 * scale, by - 4 * scale, 1.5, bx, by, 10 * scale);
      grad.addColorStop(0, crop.secondaryColor);
      grad.addColorStop(0.55, crop.accentColor);
      grad.addColorStop(1, '#681c2b');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#3f161b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(bx, by, 8.8 * scale, 7.6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crisp white bottom root tip & shine
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(bx - 3 * scale, by - 2.5 * scale, 2.4 * scale, 1.3 * scale, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.category === 'berry') {
      // Meadowbell Strawberries drooping in ruby-red clusters with golden achenes
      const berries = [
        [-8, -5, 1.0],
        [7, -6, 1.05],
        [0, -13, 0.95],
      ];
      for (const [bx, by, bsc] of berries) {
        const fx = bx * scale + sway * 0.45;
        const fy = by * scale;
        ctx.fillStyle = crop.accentColor;
        ctx.strokeStyle = '#6e1622';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 5 * scale * bsc);
        ctx.bezierCurveTo(fx + 6 * scale * bsc, fy - 4 * scale * bsc, fx + 5 * scale * bsc, fy + 4 * scale * bsc, fx, fy + 6.5 * scale * bsc);
        ctx.bezierCurveTo(fx - 5 * scale * bsc, fy + 4 * scale * bsc, fx - 6 * scale * bsc, fy - 4 * scale * bsc, fx, fy - 5 * scale * bsc);
        ctx.fill();
        ctx.stroke();
        // Little golden strawberry seeds & white specular
        ctx.fillStyle = '#ffe59c';
        ctx.fillRect(fx - 2 * scale, fy - 1 * scale, 1.2 * scale, 1.2 * scale);
        ctx.fillRect(fx + 1.4 * scale, fy + 0.5 * scale, 1.2 * scale, 1.2 * scale);
        ctx.fillRect(fx - 0.5 * scale, fy + 2.5 * scale, 1.2 * scale, 1.2 * scale);
        // Green berry calyx
        ctx.fillStyle = '#3c7e38';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 4.5 * scale * bsc, 3.6 * scale * bsc, 1.6 * scale * bsc, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'vine') {
      // Hearth Tomatoes: heavy glossy scarlet globes hanging along the cedar stake
      const tomatoes = [
        [-7, -11, 6.2],
        [6, -18, 6.8],
        [-3, -27, 5.8],
      ];
      for (const [tx, ty, rad] of tomatoes) {
        const fx = tx * scale + sway * 0.45;
        const fy = ty * scale;
        const grad = ctx.createRadialGradient(fx - 2 * scale, fy - 2 * scale, 1, fx, fy, rad * scale);
        grad.addColorStop(0, '#ff8761');
        grad.addColorStop(0.45, crop.accentColor);
        grad.addColorStop(1, '#8c1f14');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#5c1810';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(fx, fy, rad * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glossy specular highlight
        ctx.fillStyle = 'rgba(255, 250, 240, 0.72)';
        ctx.beginPath();
        ctx.ellipse(fx - 2.1 * scale, fy - 2.1 * scale, 1.9 * scale, 1.1 * scale, -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'trellis') {
      // Treble Snap Peas: curved bright emerald pea pods dangling from bamboo stakes
      const pods = [
        [-7, -12, 0.35],
        [6, -18, -0.3],
        [-4, -26, 0.25],
        [5, -28, -0.45],
      ];
      for (const [ox, oy, rot] of pods) {
        ctx.save();
        ctx.translate(ox * scale + sway * 0.4, oy * scale);
        ctx.rotate(rot);
        ctx.fillStyle = '#89cc4b';
        ctx.strokeStyle = '#2d6122';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.1 * scale, 8.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Plump pea bumps inside pod
        ctx.fillStyle = 'rgba(235, 255, 196, 0.55)';
        ctx.beginPath();
        ctx.arc(-0.5 * scale, -3.5 * scale, 1.5 * scale, 0, Math.PI * 2);
        ctx.arc(-0.5 * scale, 0.5 * scale, 1.5 * scale, 0, Math.PI * 2);
        ctx.arc(-0.5 * scale, 4 * scale, 1.4 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (crop.category === 'bush') {
      // Amber Bell Peppers or Velvet Figs hanging brightly on sturdy stems
      const fruits = [
        [-7, -9, 1.0],
        [6, -11, 1.05],
        [0, -17, 0.92],
      ];
      for (const [fx0, fy0, fsc] of fruits) {
        const fx = fx0 * scale + sway * 0.45;
        const fy = fy0 * scale;
        ctx.fillStyle = crop.accentColor;
        ctx.strokeStyle = '#472212';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        if (crop.id === 'velvet_fig') {
          ctx.moveTo(fx, fy - 6 * scale * fsc);
          ctx.bezierCurveTo(fx + 6 * scale * fsc, fy - 1 * scale * fsc, fx + 5 * scale * fsc, fy + 6 * scale * fsc, fx, fy + 6 * scale * fsc);
          ctx.bezierCurveTo(fx - 5 * scale * fsc, fy + 6 * scale * fsc, fx - 6 * scale * fsc, fy - 1 * scale * fsc, fx, fy - 6 * scale * fsc);
        } else {
          ctx.roundRect(fx - 5.2 * scale * fsc, fy - 5.2 * scale * fsc, 10.4 * scale * fsc, 10.6 * scale * fsc, 4 * scale * fsc);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 248, 224, 0.55)';
        ctx.beginPath();
        ctx.ellipse(fx - 1.8 * scale, fy - 1.8 * scale, 1.6 * scale, 2.6 * scale, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'squash' || crop.category === 'melon') {
      // Plump Honeyglow Pumpkin or striped Cloudberry Melon resting proudly on broad vines
      const fx = sway * 0.15;
      const fy = -5 * scale;
      const rx = 12.2 * scale;
      const ry = 9.4 * scale;
      ctx.fillStyle = crop.accentColor;
      ctx.strokeStyle = crop.category === 'squash' ? '#6c320d' : '#265930';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ribbing / jade stripes
      ctx.strokeStyle = crop.category === 'squash' ? 'rgba(122, 52, 12, 0.5)' : 'rgba(34, 88, 42, 0.55)';
      ctx.lineWidth = 1.25;
      for (const offset of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(fx + offset * rx * 0.45, fy, rx * 0.34, ry * 0.96, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Curly green vine stem on top
      ctx.strokeStyle = '#3b6a2c';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.moveTo(fx, fy - ry + 1);
      ctx.quadraticCurveTo(fx + 3 * scale, fy - ry - 6 * scale, fx + 7 * scale, fy - ry - 4 * scale);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 250, 232, 0.48)';
      ctx.beginPath();
      ctx.ellipse(fx - 4 * scale, fy - 3.5 * scale, 3 * scale, 1.6 * scale, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.category === 'herb') {
      // Lush Moonmint silver-emerald aromatic flower sprigs
      for (let s = -1; s <= 1; s++) {
        const sx = s * 6.5 * scale + sway * 0.55;
        ctx.strokeStyle = '#2d6e56';
        ctx.lineWidth = 1.8 * scale;
        ctx.beginPath();
        ctx.moveTo(s * 2 * scale, -2 * scale);
        ctx.lineTo(sx, -22 * scale);
        ctx.stroke();
        drawLeaf(ctx, sx, -11 * scale, 8 * scale, 3.6 * scale, -2.5, '#68c89e', '#235943');
        drawLeaf(ctx, sx, -15 * scale, 8 * scale, 3.6 * scale, -0.6, '#8ee2bc', '#235943');
        ctx.fillStyle = crop.secondaryColor;
        ctx.beginPath();
        ctx.arc(sx, -22 * scale, 3 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.category === 'flower') {
      // Linden Lavender spikes, Saffron Marigold pom-poms, Starlight Dahlias, Copper Saffron crocuses
      if (crop.id === 'linden_lavender') {
        for (let s = -1; s <= 1; s++) {
          const sx = s * 6 * scale + sway * 0.7;
          ctx.strokeStyle = '#4e7957';
          ctx.lineWidth = 1.5 * scale;
          ctx.beginPath();
          ctx.moveTo(s * 2.5 * scale, -2 * scale);
          ctx.lineTo(sx, -26 * scale);
          ctx.stroke();
          for (let f = 0; f < 5; f++) {
            const fy = -14 * scale - f * 3.2 * scale;
            ctx.fillStyle = f % 2 === 0 ? crop.accentColor : crop.secondaryColor;
            ctx.beginPath();
            ctx.ellipse(sx - 2 * scale, fy, 2.6 * scale, 1.8 * scale, -0.4, 0, Math.PI * 2);
            ctx.ellipse(sx + 2 * scale, fy, 2.6 * scale, 1.8 * scale, 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Radiant layered blossom (Marigold / Dahlia / Copper Saffron)
        const blooms = [
          [-6, -15, 0.88],
          [6, -16, 0.92],
          [0, -23, 1.08],
        ];
        for (const [bx, by, bsc] of blooms) {
          const fx = bx * scale + sway * 0.65;
          const fy = by * scale;
          const petals = crop.id === 'starlight_dahlia' ? 10 : crop.id === 'copper_saffron' ? 6 : 8;
          for (let p = 0; p < petals; p++) {
            const a = (Math.PI * 2 * p) / petals;
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(a);
            ctx.fillStyle = p % 2 === 0 ? crop.accentColor : crop.secondaryColor;
            ctx.strokeStyle = 'rgba(55, 25, 18, 0.45)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.ellipse(4.5 * scale * bsc, 0, 4.2 * scale * bsc, 2.3 * scale * bsc, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          // Saffron crimson threads or golden bloom center
          ctx.fillStyle = crop.id === 'copper_saffron' ? '#e8381d' : '#ffdf6b';
          ctx.beginPath();
          ctx.arc(fx, fy, 2.6 * scale * bsc, 0, Math.PI * 2);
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

  // Withered state if left out-of-season without a Glass Cloche
  if (bed.crop.withered) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    for (let i = -1; i <= 1; i++) {
      const px = centerX + i * bedW * 0.22;
      const py = centerY + (i === 0 ? 4 : -4);
      drawLeaf(ctx, px, py, 13, 4.5, -2.6, '#8a7352', '#524029');
      drawLeaf(ctx, px, py, 13, 4.5, -0.5, '#9d8259', '#524029');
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

  // Stages 2, 3, 4: rich, generous botanical canopy filling the raised cedar bed lushly!
  const isLarge = crop.category === 'squash' || crop.category === 'melon';
  const isTall = crop.category === 'vine' || crop.category === 'trellis' || crop.category === 'tall_flower';
  const stageBoost = stage === 4 ? 1.28 : stage === 3 ? 1.14 : 1.04;
  const layout = isLarge
    ? [
        [-0.25, -0.06, 1.18 * stageBoost],
        [0.24, 0.11, 1.24 * stageBoost],
      ]
    : isTall
      ? [
          [-0.29, -0.1, 1.04 * stageBoost],
          [0.02, -0.14, 1.12 * stageBoost],
          [0.3, -0.08, 1.06 * stageBoost],
          [-0.16, 0.21, 1.16 * stageBoost],
          [0.19, 0.21, 1.14 * stageBoost],
        ]
      : [
          [-0.31, -0.18, 1.02 * stageBoost],
          [0.01, -0.21, 1.08 * stageBoost],
          [0.31, -0.16, 1.04 * stageBoost],
          [-0.27, 0.17, 1.14 * stageBoost],
          [0.02, 0.2, 1.18 * stageBoost],
          [0.29, 0.16, 1.12 * stageBoost],
        ];

  for (let i = 0; i < layout.length; i++) {
    const [ox, oy, sc] = layout[i];
    const px = centerX + ox * bedW * 0.86;
    const py = centerY + oy * bedH * 0.68;
    drawSpeciesCluster(ctx, px, py, sc, crop, stage, time, bed.id * 7 + i);
  }

  // Warm golden harvest sparkles gently twinkling above fully ripe Stage 4 crops!
  if (stage === 4) {
    ctx.save();
    for (let s = 0; s < 3; s++) {
      const phase = time * 2.5 + bed.id * 1.7 + s * 2.1;
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(phase));
      const sx = centerX + Math.cos(phase * 0.7 + s) * bedW * 0.32;
      const sy = centerY - 22 - Math.sin(phase) * 9 - s * 4;
      const r = 3.2 + Math.sin(phase * 1.4) * 1.1;
      ctx.fillStyle = `rgba(255, 241, 168, ${alpha.toFixed(2)})`;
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

  // Soft watercolor cream disc backdrop
  const bg = ctx.createRadialGradient(24, 20, 4, 28, 28, 28);
  bg.addColorStop(0, '#fffdf7');
  bg.addColorStop(1, '#ede1c5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 56, 56);

  if (itemId === HONEY_ITEM_ID) {
    // Hand-drawn Golden Linden Honey Jar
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
    // Linen jar cloth lid
    ctx.fillStyle = '#c86b3c';
    ctx.beginPath();
    ctx.roundRect(13, 11, 30, 9, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    const crop = CROP_BY_ID[itemId];
    if (crop) {
      const yPos = crop.category === 'tall_flower' || crop.category === 'vine' || crop.category === 'trellis' ? 48 : 42;
      const sc = crop.category === 'tall_flower' ? 1.02 : crop.category === 'squash' || crop.category === 'melon' ? 1.32 : 1.25;
      drawSpeciesCluster(ctx, 28, yPos, sc, crop, 4, 0.4, 0);
    }
  }

  const url = canvas.toDataURL('image/png');
  iconDataUrlCache.set(itemId, url);
  return url;
}
