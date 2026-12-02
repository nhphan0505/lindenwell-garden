// 2.5D sunlit watercolor courtyard canvas renderer: cached stone terrace, 12-to-16 raised cedar beds,
// living soil shading, stone well, market chalkboard, structures, bees, weather, and copper watering can in hand.

import { CROP_BY_ID, SEASONS } from '../data/crops-and-seasons.js';
import { classifySoilVisualState } from '../simulation/soil-and-moisture.js';
import { GRID_COLS, GRID_ROWS } from '../simulation/garden-world.js';
import { drawBedCrop } from './botanical-crop-sprites.js';
import {
  buildCourtyardBackdropCanvas,
  drawCompostBinLandmark,
  drawMarketChalkboardLandmark,
  drawStoneWellLandmark,
} from './courtyard-scenery-painter.js';

export class GardenCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 800;
    this.dpr = 1;

    this.backdropCache = null;
    this.backdropKey = '';

    this.bedRects = [];
    this.landmarks = {
      well: { x: 244, y: 418, r: 54 },
      market: { x: 1020, y: 205, w: 102, h: 120 },
      compost: { x: 1024, y: 542, w: 88, h: 74 },
    };

    // Ambient living creatures & drifting seasonal motes
    this.bees = [];
    this.butterflies = [];
    this.ambientMotes = [];
    this.rainDrops = [];
    this.initAmbientEntities();
  }

  initAmbientEntities() {
    for (let i = 0; i < 6; i++) {
      this.bees.push({
        x: 420 + i * 75,
        y: 280 + (i % 3) * 110,
        phase: i * 1.4,
        speed: 0.9 + (i % 3) * 0.25,
        targetBedId: i % 12,
      });
    }
    for (let i = 0; i < 3; i++) {
      this.butterflies.push({
        x: 340 + i * 260,
        y: 210 + i * 120,
        vx: 18 + i * 7,
        vy: 8 - i * 4,
        wingPhase: i * 2.1,
        color: i === 0 ? '#f4a836' : i === 1 ? '#f2d96b' : '#e68aa3',
      });
    }
    for (let i = 0; i < 28; i++) {
      this.ambientMotes.push({
        x: Math.random() * 1280,
        y: Math.random() * 800,
        vx: 9 + Math.random() * 14,
        vy: 10 + Math.random() * 16,
        size: 2.5 + Math.random() * 3.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 65; i++) {
      this.rainDrops.push({
        x: Math.random() * 1360,
        y: Math.random() * 800,
        len: 14 + Math.random() * 14,
        speed: 440 + Math.random() * 180,
      });
    }
  }

  resize(cssWidth, cssHeight, dpr = 1) {
    this.width = Math.max(640, Math.round(cssWidth));
    this.height = Math.max(480, Math.round(cssHeight));
    this.dpr = Math.min(2, dpr || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.backdropKey = '';
  }

  computeLayout(terraceExpanded = false) {
    const w = this.width;
    const h = this.height;
    const rows = terraceExpanded ? GRID_ROWS : 3;
    const cols = GRID_COLS;

    const sideMargin = w > 980 ? 196 : 160;
    const topSafe = 176;
    const bottomSafe = 114;
    const availW = Math.max(420, w - sideMargin * 2 - 150);
    const availH = Math.max(300, h - topSafe - bottomSafe);

    const gapX = 20;
    const gapY = terraceExpanded ? 18 : 26;
    const bedW = Math.min(144, Math.floor((availW - gapX * (cols - 1)) / cols));
    const bedH = Math.min(terraceExpanded ? 94 : 114, Math.floor((availH - gapY * (rows - 1)) / rows));

    const gridW = cols * bedW + (cols - 1) * gapX;
    const gridH = rows * bedH + (rows - 1) * gapY;
    const startX = Math.round((w - gridW) * 0.5);
    const startY = Math.round(topSafe + (availH - gridH) * 0.48);

    this.bedRects = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const id = r * GRID_COLS + c;
        const x = startX + c * (bedW + gapX);
        const y = startY + r * (bedH + gapY);
        this.bedRects[id] = {
          id,
          x,
          y,
          w: bedW,
          h: bedH,
          cx: x + bedW * 0.5,
          cy: y + bedH * 0.5,
        };
      }
    }

    // Courtyard landmarks positioned cleanly in sunlit walkways clear of side drawers
    const leftCorridorX = Math.max(198, Math.round((sideMargin + startX) * 0.5 - 6));
    const rightCorridorX = Math.min(w - 196, Math.round((startX + gridW + (w - sideMargin)) * 0.5 + 8));

    this.landmarks = {
      well: { x: leftCorridorX, y: Math.round(startY + gridH * 0.54), r: 50 },
      market: { x: rightCorridorX - 48, y: Math.max(106, startY - 30), w: 98, h: 118 },
      compost: { x: rightCorridorX - 42, y: Math.round(startY + gridH * 0.66), w: 86, h: 72 },
    };
  }

  getBedCenter(bedId) {
    const rect = this.bedRects[bedId];
    return rect ? { x: rect.cx, y: rect.cy } : { x: this.width * 0.5, y: this.height * 0.5 };
  }

  hitTest(x, y, world) {
    for (const bed of world.beds) {
      if (!bed.unlocked) continue;
      const r = this.bedRects[bed.id];
      if (!r) continue;
      if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 12 && y <= r.y + r.h + 18) {
        return { kind: 'bed', bedId: bed.id, rect: r };
      }
    }

    const well = this.landmarks.well;
    if (Math.hypot(x - well.x, y - well.y) <= well.r + 12) {
      return { kind: 'landmark', id: 'well', x: well.x, y: well.y };
    }

    const mk = this.landmarks.market;
    if (x >= mk.x - 6 && x <= mk.x + mk.w + 6 && y >= mk.y - 8 && y <= mk.y + mk.h + 8) {
      return { kind: 'landmark', id: 'market', x: mk.x + mk.w * 0.5, y: mk.y + mk.h * 0.5 };
    }

    const cp = this.landmarks.compost;
    if (x >= cp.x - 6 && x <= cp.x + cp.w + 6 && y >= cp.y - 8 && y <= cp.y + cp.h + 8) {
      return { kind: 'landmark', id: 'compost', x: cp.x + cp.w * 0.5, y: cp.y + cp.h * 0.5 };
    }

    return null;
  }

  /**
   * Builds and caches the hand-painted sunlit watercolor stone terrace & garden wall backdrop.
   */
  ensureBackdropCache(seasonId) {
    const key = `${this.width}x${this.height}:${seasonId}`;
    if (this.backdropCache && this.backdropKey === key) return;
    this.backdropCache = buildCourtyardBackdropCanvas(this.width, this.height, seasonId);
    this.backdropKey = key;
  }

  /**
   * Renders a single 2.5D raised cedar garden bed with living soil, structures, crops, and subtle status trim.
   */
  drawRaisedGardenBed(ctx, bed, rect, hand, world, time) {
    const shakeX = bed.visualShake > 0 ? Math.sin(time * 48) * bed.visualShake * 4 : 0;
    const x = rect.x + shakeX;
    const y = rect.y;
    const w = rect.w;
    const h = rect.h;
    const wallDepth = 15;
    const isHovered = hand.hoveredBedId === bed.id;
    const isFocused = hand.focusedBedId === bed.id && !hand.pointerInsideCanvas;

    ctx.save();

    // 1. Grounded cast shadow onto limestone terrace
    ctx.fillStyle = 'rgba(38, 28, 16, 0.28)';
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 8, w, h + wallDepth - 2, 9);
    ctx.fill();

    // 2. Front vertical cedar plank face (2.5D depth!)
    const frontGrad = ctx.createLinearGradient(x, y + h - 4, x, y + h + wallDepth);
    frontGrad.addColorStop(0, '#8d5b35');
    frontGrad.addColorStop(0.55, '#734827');
    frontGrad.addColorStop(1, '#58351a');
    ctx.fillStyle = frontGrad;
    ctx.strokeStyle = '#472a14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y + h - 8, w, wallDepth + 8, [0, 0, 8, 8]);
    ctx.fill();
    ctx.stroke();

    // Horizontal cedar plank joint line
    ctx.strokeStyle = 'rgba(54, 30, 12, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + h + 4);
    ctx.lineTo(x + w - 4, y + h + 4);
    ctx.stroke();

    // 3. Top cedar timber rim frame
    const rimGrad = ctx.createLinearGradient(x, y, x, y + h);
    rimGrad.addColorStop(0, '#c28a56');
    rimGrad.addColorStop(0.5, '#a87041');
    rimGrad.addColorStop(1, '#8c5a32');
    ctx.fillStyle = rimGrad;
    ctx.strokeStyle = isHovered || isFocused ? '#ffdf78' : '#533219';
    ctx.lineWidth = isHovered || isFocused ? 2.6 : 1.7;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Brass corner brackets on all 4 mitered cedar corners
    ctx.fillStyle = '#d3a24c';
    for (const [bx, by] of [
      [x + 4, y + 4],
      [x + w - 8, y + 4],
      [x + 4, y + h - 8],
      [x + w - 8, y + h - 8],
    ]) {
      ctx.fillRect(bx, by, 4, 4);
    }

    // 4. Inner recessed living soil bed
    const pad = 9;
    const sx = x + pad;
    const sy = y + pad;
    const sw = w - pad * 2;
    const sh = h - pad * 2;

    const soilKind = classifySoilVisualState(bed.soil);
    const soilPalette = {
      untilled: ['#b69870', '#9c7e58'],
      dry_cracked: ['#b08a60', '#967149'],
      dry: ['#9e774f', '#845f3b'],
      damp: ['#724d31', '#5c3c24'],
      moist_rich: ['#4d311f', '#3c2415'],
      compost_damp: ['#5d3c23', '#492d19'],
      compost_moist: ['#3f2616', '#2f1b0e'],
      waterlogged: ['#3d4b47', '#2b3633'],
    };
    const [topCol, botCol] = soilPalette[soilKind] || soilPalette.damp;

    const soilGrad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    soilGrad.addColorStop(0, topCol);
    soilGrad.addColorStop(1, botCol);
    ctx.fillStyle = soilGrad;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 4);
    ctx.fill();

    // Inner recessed lip shadow from the cedar rim onto the soil
    ctx.strokeStyle = 'rgba(30, 17, 9, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sx + 1, sy + 1, sw - 2, sh - 2, 3);
    ctx.stroke();

    // Tilled garden soil rows & organic soil grain
    if (bed.soil.tilled) {
      ctx.strokeStyle = soilKind.startsWith('dry') ? 'rgba(116, 84, 52, 0.35)' : 'rgba(26, 15, 8, 0.32)';
      ctx.lineWidth = 2;
      for (let r = 1; r <= 3; r++) {
        const fy = sy + (sh * r) / 4;
        ctx.beginPath();
        ctx.moveTo(sx + 7, fy);
        ctx.lineTo(sx + sw - 7, fy);
        ctx.stroke();
      }
    }

    // Dry cracks when soil moisture drops low
    if (soilKind === 'dry_cracked') {
      ctx.strokeStyle = 'rgba(72, 49, 28, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx + 18, sy + 18);
      ctx.lineTo(sx + 30, sy + 27);
      ctx.lineTo(sx + 25, sy + 42);
      ctx.moveTo(sx + sw - 28, sy + 24);
      ctx.lineTo(sx + sw - 18, sy + 38);
      ctx.lineTo(sx + sw - 32, sy + 48);
      ctx.stroke();
    }

    // Glistening moisture sheen & dew sparkles when well-watered
    if (soilKind === 'moist_rich' || soilKind === 'compost_moist') {
      ctx.fillStyle = 'rgba(135, 210, 238, 0.24)';
      for (let d = 0; d < 5; d++) {
        const dx = sx + 16 + ((bed.id * 23 + d * 29) % Math.max(20, sw - 32));
        const dy = sy + 14 + ((bed.id * 17 + d * 19) % Math.max(16, sh - 28));
        ctx.beginPath();
        ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Reflective puddle glint if overwatered / waterlogged
    if (soilKind === 'waterlogged') {
      ctx.fillStyle = 'rgba(112, 184, 210, 0.34)';
      ctx.beginPath();
      ctx.ellipse(sx + sw * 0.52, sy + sh * 0.54, sw * 0.3, sh * 0.2, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 245, 255, 0.52)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Golden compost flecks when compost-enriched
    if (bed.soil.compostDays > 0) {
      ctx.fillStyle = 'rgba(232, 184, 78, 0.65)';
      for (let c = 0; c < 7; c++) {
        const cx = sx + 10 + ((bed.id * 31 + c * 19) % Math.max(18, sw - 20));
        const cy = sy + 10 + ((bed.id * 13 + c * 23) % Math.max(14, sh - 20));
        ctx.fillRect(cx, cy, 2.4, 2.4);
      }
    }

    // Subtle soft honey-gold pollination halo along inner rim when adjacent to blooming flower or beehive
    if (bed.pollinated) {
      ctx.strokeStyle = `rgba(246, 206, 92, ${0.38 + 0.2 * Math.sin(time * 3 + bed.id)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(sx + 2, sy + 2, sw - 4, sh - 4, 3);
      ctx.stroke();
    }

    // Weeds tuft if untended
    if (bed.soil.weeds > 0.2) {
      this.drawWeedTuft(ctx, sx + sw * 0.5, sy + sh * 0.55);
    }

    // 5. Placed Copper Sprinkler (under canopy)
    if (bed.hasSprinkler) {
      this.drawCopperSprinkler(ctx, sx + 16, sy + 16, time);
    }

    // 6. Botanical Crop rendered across all 5 unmistakable growth stages!
    if (bed.crop) {
      drawBedCrop(ctx, bed, rect.cx + shakeX, rect.cy + 2, sw, sh, time);
    }

    // 7. Buzzing pest cluster warning if pests present
    if (bed.soil.pests > 0.2) {
      ctx.fillStyle = '#332920';
      for (let p = 0; p < 4; p++) {
        const a = time * 4 + p * 1.6;
        ctx.beginPath();
        ctx.arc(rect.cx + Math.cos(a) * 14, rect.cy - 10 + Math.sin(a * 1.4) * 7, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 8. Placed Cedar Beehive perched neatly on top-right corner of cedar rim
    if (bed.hasBeehive) {
      this.drawCedarBeehive(ctx, x + w - 16, y + 6);
    }

    // 9. Placed Glass Cloche mini-greenhouse dome arching cleanly over the bed!
    if (bed.hasCloche) {
      this.drawGlassCloche(ctx, rect.cx + shakeX, rect.cy - 4, sw * 0.44, sh * 0.52);
    }

    // 10. Clean integrated moisture gauge inlaid on the front cedar timber plank (readable, zero clutter!)
    const barW = Math.round(w * 0.56);
    const barX = Math.round(x + (w - barW) * 0.5);
    const barY = y + h + 3;
    ctx.fillStyle = 'rgba(38, 22, 10, 0.52)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 5, 3);
    ctx.fill();

    const mPct = Math.max(0.04, bed.soil.moisture / 100);
    ctx.fillStyle =
      soilKind === 'waterlogged'
        ? '#e58e49'
        : bed.soil.moisture < 24
          ? '#d9a452'
          : '#69c9eb';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.round(barW * mPct), 5, 3);
    ctx.fill();

    // Small golden ripe harvest badge pill ONLY when ready to pick (Stage 4) and not under active pour
    if (bed.crop && bed.crop.stage === 4 && !bed.crop.withered) {
      const bob = Math.sin(time * 3.4 + bed.id) * 2;
      ctx.fillStyle = 'rgba(46, 98, 52, 0.9)';
      ctx.strokeStyle = '#f6d26b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x + w - 26, y - 8 + bob, 22, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff8dc';
      ctx.font = '800 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', x + w - 15, y + bob);
    }

    // Placement highlight if player is placing a Sprinkler / Beehive / Cloche
    if (world.pendingPlacementStructure && isHovered) {
      ctx.fillStyle = 'rgba(130, 220, 145, 0.28)';
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 4);
      ctx.fill();
    }

    ctx.restore();
  }

  drawWeedTuft(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#4f6e2f';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const ang of [-0.9, -0.35, 0.2, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(Math.sin(ang) * 8, -5, Math.sin(ang) * 15, -13);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCopperSprinkler(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#c8723d';
    ctx.strokeStyle = '#5c2c12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(time * 3.2);
    ctx.strokeStyle = '#e5b254';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    // Fine mist pearls
    ctx.fillStyle = 'rgba(154, 228, 250, 0.78)';
    ctx.beginPath();
    ctx.arc(-13, 2, 1.8, 0, Math.PI * 2);
    ctx.arc(13, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCedarBeehive(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(35, 24, 12, 0.25)';
    ctx.beginPath();
    ctx.ellipse(2, 14, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Slatted wooden beehive body
    ctx.fillStyle = '#dfa242';
    ctx.strokeStyle = '#683f12';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-11, -6, 22, 20, 3);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(104, 63, 18, 0.5)';
    ctx.beginPath();
    ctx.moveTo(-10, 1);
    ctx.lineTo(10, 1);
    ctx.moveTo(-10, 8);
    ctx.lineTo(10, 8);
    ctx.stroke();

    // Entrance arch
    ctx.fillStyle = '#3a220a';
    ctx.beginPath();
    ctx.arc(0, 12, 3, Math.PI, 0);
    ctx.fill();

    // Pitched cedar roof
    ctx.fillStyle = '#8e5832';
    ctx.strokeStyle = '#4a2b14';
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.lineTo(0, -15);
    ctx.lineTo(15, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawGlassCloche(ctx, cx, cy, rx, ry) {
    ctx.save();
    ctx.translate(cx, cy);
    const domeGrad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, 4, 0, 0, rx * 1.2);
    domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    domeGrad.addColorStop(0.55, 'rgba(204, 240, 245, 0.18)');
    domeGrad.addColorStop(1, 'rgba(145, 204, 212, 0.26)');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = 'rgba(230, 250, 252, 0.85)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0, 6, rx, ry, 0, Math.PI, 0);
    ctx.quadraticCurveTo(0, 16, -rx, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glass knob handle at apex
    ctx.fillStyle = 'rgba(240, 252, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(0, -ry + 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp specular curve highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-4, 6, rx * 0.72, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Renders the hero Hammered-Copper Watering Can (or active hand tool) right at the gardener's cursor!
   */
  drawGardenerHandTool(ctx, world, hand, time) {
    if (hand.activeTool === 'watering_can') {
      this.drawCopperWateringCanInHand(ctx, world, hand, time);
      return;
    }

    if (!hand.pointerInsideCanvas && hand.hoveredBedId === null) return;

    const swing = hand.toolSwingTimer > 0 ? Math.sin((hand.toolSwingTimer / 0.24) * Math.PI) * -0.45 : 0;
    ctx.save();
    ctx.translate(hand.handX, hand.handY);
    ctx.rotate(swing);

    if (hand.activeTool === 'basket') {
      // Woven wicker Harvest Basket in hand
      ctx.fillStyle = '#c8924f';
      ctx.strokeStyle = '#5c3b1a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-20, -2);
      ctx.lineTo(20, -2);
      ctx.lineTo(15, 18);
      ctx.lineTo(-15, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#8b5c2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -2, 16, Math.PI, 0);
      ctx.stroke();
    } else if (hand.activeTool === 'trowel') {
      ctx.rotate(-0.45);
      ctx.fillStyle = '#9b6538';
      ctx.strokeStyle = '#4c2f17';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-4, -18, 8, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9aa7ad';
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 22);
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
      ctx.roundRect(-14, -18, 28, 34, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = crop ? crop.accentColor : '#3d7a47';
      ctx.beginPath();
      ctx.arc(0, -2, 7.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (hand.activeTool === 'compost') {
      ctx.rotate(-0.3);
      ctx.fillStyle = '#b97b42';
      ctx.strokeStyle = '#5a3519';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, -6, 28, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4a2e1a';
      ctx.beginPath();
      ctx.ellipse(0, -6, 12, 6, 0, Math.PI, 0);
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

  /**
   * Paints an unmistakable, hand-crafted Hammered-Copper Watering Can tilted cleanly in hand,
   * complete with arched handle, long brass rose-spout, live water gauge slit, and droplets!
   */
  drawCopperWateringCanInHand(ctx, world, hand, time) {
    const bob = Math.sin(time * 2.8) * 1.8;
    const x = hand.handX;
    const y = hand.handY + bob;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.18, 1.18);
    ctx.rotate(hand.canTiltAngle);

    // Subtle soft shadow floating beneath the copper can
    ctx.fillStyle = 'rgba(34, 22, 12, 0.16)';
    ctx.beginPath();
    ctx.ellipse(4, 42, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear & top arched brass handle
    ctx.strokeStyle = '#733417';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -18);
    ctx.bezierCurveTo(38, -32, 46, 14, 24, 20);
    ctx.stroke();
    ctx.strokeStyle = '#df9457';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Long tapered copper spout pointing left-downward toward the soil bed
    const spoutGrad = ctx.createLinearGradient(-48, -10, -10, 14);
    spoutGrad.addColorStop(0, '#e3965b');
    spoutGrad.addColorStop(0.5, '#c66535');
    spoutGrad.addColorStop(1, '#8c3f1d');
    ctx.fillStyle = spoutGrad;
    ctx.strokeStyle = '#5c2810';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, 16);
    ctx.lineTo(-47, -7);
    ctx.lineTo(-44, -14);
    ctx.lineTo(-12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Perforated brass shower rose head at tip of spout
    ctx.save();
    ctx.translate(-48, -11);
    ctx.rotate(-0.62);
    ctx.fillStyle = '#e7b357';
    ctx.strokeStyle = '#6d4412';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5b3910';
    for (let dot = -6; dot <= 6; dot += 4) {
      ctx.beginPath();
      ctx.arc(-2, dot, 1.0, 0, Math.PI * 2);
      ctx.arc(1.8, dot + 1.5, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Main cylindrical hammered-copper body
    const bodyGrad = ctx.createLinearGradient(-20, -22, 26, 26);
    bodyGrad.addColorStop(0, '#f0a66a');
    bodyGrad.addColorStop(0.32, '#d57342');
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

    // Copper rim collar & half-lid splash guard
    ctx.fillStyle = '#e59a5d';
    ctx.beginPath();
    ctx.ellipse(2, -18, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4c7ea1';
    ctx.beginPath();
    ctx.ellipse(5, -18, 13, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm hammered copper specular reflection stripe
    ctx.fillStyle = 'rgba(255, 238, 204, 0.42)';
    ctx.beginPath();
    ctx.roundRect(-11, -10, 6.5, 27, 3);
    ctx.fill();

    // Side brass water-level window slit right on the copper can!
    const fillRatio = Math.max(0, Math.min(1, world.waterCanLevel / Math.max(1, world.maxWaterCan)));
    ctx.fillStyle = 'rgba(38, 20, 10, 0.58)';
    ctx.beginPath();
    ctx.roundRect(7, -8, 6.5, 24, 3);
    ctx.fill();
    const fillH = Math.round(20 * fillRatio);
    ctx.fillStyle = fillRatio <= 0.2 ? '#e58e49' : '#7ae0ff';
    ctx.beginPath();
    ctx.roundRect(8.5, 14 - fillH, 3.5, fillH, 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders sparkling water droplets, soil splash rings, flying harvest arcs, pollinators & popups.
   */
  drawParticlesAndPollinators(ctx, world, hand, time) {
    // 1. Splash rings on watered soil
    for (const r of hand.splashRings) {
      const alpha = Math.max(0, r.life / r.maxLife) * 0.72;
      ctx.strokeStyle = `rgba(218, 248, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Glistening turquoise-white water droplets pouring from copper rose head
    for (const d of hand.waterDrops) {
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.4);
      ctx.fillStyle = `rgba(175, 236, 255, ${(alpha * 0.92).toFixed(2)})`;
      ctx.strokeStyle = `rgba(54, 144, 186, ${(alpha * 0.75).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.size * 0.75, d.size * 1.35, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(d.x - 0.7, d.y - 0.8, d.size * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Soil/seed/compost/leaf burst particles
    for (const p of hand.gardenParticles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Flying harvested produce arcs zooming toward the Harvest Basket
    for (const arc of hand.harvestArcs) {
      const t = Math.max(0, Math.min(1, arc.t));
      const x = arc.fromX + (arc.toX - arc.fromX) * t;
      const y = arc.fromY + (arc.toY - arc.fromY) * t - Math.sin(t * Math.PI) * 95;
      ctx.save();
      ctx.fillStyle = arc.color || '#d9454e';
      ctx.strokeStyle = '#fff9eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 8.5 * (1 - t * 0.25), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Animated Bumblebees flying around beehives & blooming pollinator flowers!
    const flowerBedCenters = [];
    for (const bed of world.beds) {
      if (!bed.unlocked) continue;
      const def = bed.crop ? CROP_BY_ID[bed.crop.cropId] : null;
      if (bed.hasBeehive || (def && def.pollinatorAura && bed.crop.stage >= 3)) {
        flowerBedCenters.push(this.getBedCenter(bed.id));
      }
    }

    const activeBees = Math.min(this.bees.length, Math.max(2, flowerBedCenters.length * 2));
    for (let i = 0; i < activeBees; i++) {
      const bee = this.bees[i];
      const anchor = flowerBedCenters[i % Math.max(1, flowerBedCenters.length)] || {
        x: this.width * 0.5,
        y: this.height * 0.48,
      };
      const angle = time * bee.speed + bee.phase;
      const bx = anchor.x + Math.cos(angle) * 44 + Math.sin(angle * 2.1) * 14;
      const by = anchor.y - 24 + Math.sin(angle * 1.5) * 20;

      ctx.save();
      ctx.translate(bx, by);
      // Fluttering translucent wings
      const wingY = Math.sin(time * 38 + i) * 2.4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(-1.5, -4 + wingY * 0.4, 3.6, 2.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(2.5, -4 - wingY * 0.4, 3.6, 2.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      // Fuzzy golden-striped bee body
      ctx.fillStyle = '#f2be2e';
      ctx.strokeStyle = '#33200a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.8, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2d1c09';
      ctx.fillRect(-1.5, -3, 1.8, 6);
      ctx.fillRect(1.5, -2.5, 1.5, 5);
      ctx.restore();
    }

    // 6. Monarch & Brimstone Butterflies drifting across sunlit beds
    for (const bf of this.butterflies) {
      const bx = ((bf.x + time * bf.vx) % (this.width - 280)) + 140;
      const by = 170 + ((bf.y + Math.sin(time * 1.1 + bf.wingPhase) * 48) % 380);
      const flap = Math.abs(Math.sin(time * 9 + bf.wingPhase));
      ctx.save();
      ctx.translate(bx, by);
      ctx.fillStyle = bf.color;
      ctx.strokeStyle = '#472814';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(-4 * flap, -2, 5.2 * flap + 1, 4.2, -0.3, 0, Math.PI * 2);
      ctx.ellipse(4 * flap, -2, 5.2 * flap + 1, 4.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 7. Weather effects (Seasonal blossoms/leaves, Rain streaks, Dew Frost shimmer)
    const season = SEASONS[world.seasonId] || SEASONS.spring;
    const weather = world.getTodayWeather();

    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      const mx = (m.x + time * m.vx + Math.sin(time + m.phase) * 18) % this.width;
      const my = (m.y + time * m.vy) % this.height;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(time + m.phase);
      ctx.fillStyle = season.particleColors[i % season.particleColors.length];
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(0, 0, m.size, m.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (weather.id === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(196, 232, 248, 0.52)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const drop of this.rainDrops) {
        const rx = ((drop.x - time * 90) % (this.width + 120) + this.width + 120) % (this.width + 120) - 40;
        const ry = (drop.y + time * drop.speed) % this.height;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + drop.len);
      }
      ctx.stroke();
      ctx.restore();
    } else if (weather.id === 'frost') {
      ctx.save();
      ctx.fillStyle = 'rgba(218, 242, 255, 0.14)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    // 8. Crisp floating feedback popups (+28g, ★ Pollinated!, etc.)
    for (const pop of hand.floatingPopups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 12.5px "Segoe UI", sans-serif';
      const tw = ctx.measureText(pop.text).width;
      ctx.fillStyle = pop.badgeBg;
      ctx.beginPath();
      ctx.roundRect(pop.x - tw * 0.5 - 9, pop.y - 11, tw + 18, 22, 11);
      ctx.fill();
      ctx.fillStyle = pop.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  /**
   * Master frame draw called at 60fps from GardenGameController.
   */
  render(world, hand, time) {
    this.computeLayout(world.terraceExpanded);
    this.ensureBackdropCache(world.seasonId);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Cached sunlit watercolor courtyard stone terrace
    ctx.drawImage(this.backdropCache, 0, 0);

    // 2. Diagonal warm greenhouse sunbeam shafts
    ctx.save();
    const beamAlpha = world.getTodayWeather().id === 'rain' ? 0.03 : 0.11;
    const beamGrad = ctx.createLinearGradient(160, 0, 680, 540);
    beamGrad.addColorStop(0, `rgba(255, 248, 206, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(255, 248, 206, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(140, 0);
    ctx.lineTo(440, 0);
    ctx.lineTo(820, this.height);
    ctx.lineTo(420, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Courtyard landmarks (Well, Market Chalkboard, Compost Bin)
    drawStoneWellLandmark(ctx, this.landmarks.well, world, hand, time);
    drawMarketChalkboardLandmark(ctx, this.landmarks.market, world, hand);
    drawCompostBinLandmark(ctx, this.landmarks.compost, hand);

    // 4. All unlocked raised 2.5D cedar beds (sorted top-to-bottom for clean botanical overlap)
    for (const bed of world.beds) {
      if (!bed.unlocked) continue;
      const rect = this.bedRects[bed.id];
      if (!rect) continue;
      this.drawRaisedGardenBed(ctx, bed, rect, hand, world, time);
    }

    // 5. Particles, droplets, pollinators & floating popups
    this.drawParticlesAndPollinators(ctx, world, hand, time);

    // 6. Hero Hammered-Copper Watering Can (or active tool) right in the gardener's hand
    this.drawGardenerHandTool(ctx, world, hand, time);

    ctx.restore();
  }
}
