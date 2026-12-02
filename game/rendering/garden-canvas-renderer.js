// Master full-bleed 2.5D courtyard canvas compositor: hero raised cedar bed geometry (~78% viewport),
// pointer hit-testing for beds & landmarks, pollinators, weather particles (rain/snow/petals), and popups.

import { CROP_BY_ID } from '../data/heirloom-crops.js';
import { SEASONS } from '../data/seasons-and-weather.js';
import { GRID_COLS, GRID_ROWS } from '../simulation/garden-world.js';
import {
  drawGardenerHandTool,
  drawRaisedGardenBed,
} from './bed-and-structures-painter.js';
import {
  buildCourtyardBackdropCanvas,
  drawCompostBinLandmark,
  drawConservatoryGlasshouseRow,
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
      well: { x: 112, y: 266, r: 46 },
      order_board: { x: 30, y: 400, w: 162, h: 162 },
      market: { x: 1084, y: 186, w: 166, h: 170 },
      compost: { x: 1106, y: 438, w: 120, h: 86 },
    };

    this.bees = [];
    this.butterflies = [];
    this.ambientMotes = [];
    this.rainDrops = [];
    this.initAmbientEntities();
  }

  initAmbientEntities() {
    for (let i = 0; i < 7; i++) {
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
    for (let i = 0; i < 30; i++) {
      this.ambientMotes.push({
        x: Math.random() * 1280,
        y: Math.random() * 800,
        vx: 9 + Math.random() * 14,
        vy: 10 + Math.random() * 16,
        size: 2.6 + Math.random() * 3.4,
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

  /**
   * Computes massive hero raised-bed geometry spanning ~76% width with zero sidebars or giant billboards!
   */
  computeLayout(terraceExpanded = false) {
    const w = this.width;
    const h = this.height;
    const rows = terraceExpanded ? GRID_ROWS : 3;
    const cols = GRID_COLS;

    const sideApron = w > 1060 ? 158 : 96;
    const topSafe = 144;
    const bottomSafe = 98;
    const availW = Math.max(520, w - sideApron * 2);
    const availH = Math.max(360, h - topSafe - bottomSafe);

    const gapX = 16;
    const gapY = terraceExpanded ? 17 : 26;
    const maxBedW = 228;
    const maxBedH = terraceExpanded ? 120 : 156;

    const bedW = Math.min(maxBedW, Math.floor((availW - gapX * (cols - 1)) / cols));
    const bedH = Math.min(maxBedH, Math.floor((availH - gapY * (rows - 1)) / rows));

    const gridW = cols * bedW + (cols - 1) * gapX;
    const gridH = rows * bedH + (rows - 1) * gapY;
    const startX = Math.round((w - gridW) * 0.5);
    const startY = Math.round(topSafe + (availH - gridH) * 0.44);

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

    const leftMidX = Math.round(startX * 0.5);
    const rightMidX = Math.round(startX + gridW + (w - (startX + gridW)) * 0.5);

    this.landmarks = {
      well: { x: Math.max(54, leftMidX - 2), y: Math.round(startY + 122), r: 42 },
      order_board: { x: -400, y: -400, w: 0, h: 0 }, // Villager Order lives cleanly in the top ribbon!
      market: {
        x: Math.min(w - 134, rightMidX - 62),
        y: Math.round(startY + 18),
        w: 124,
        h: 152,
      },
      compost: {
        x: Math.min(w - 118, rightMidX - 50),
        y: Math.round(startY + gridH - 112),
        w: 100,
        h: 78,
      },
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
    if (Math.hypot(x - well.x, y - well.y) <= well.r + 14) {
      return { kind: 'landmark', id: 'well', x: well.x, y: well.y };
    }

    const ob = this.landmarks.order_board;
    if (x >= ob.x - 4 && x <= ob.x + ob.w + 4 && y >= ob.y - 4 && y <= ob.y + ob.h + 4) {
      return { kind: 'landmark', id: 'order_board', x: ob.x + ob.w * 0.5, y: ob.y + ob.h * 0.5 };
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

  ensureBackdropCache(seasonId) {
    const key = `${this.width}x${this.height}:${seasonId}`;
    if (this.backdropCache && this.backdropKey === key) return;
    this.backdropCache = buildCourtyardBackdropCanvas(this.width, this.height, seasonId);
    this.backdropKey = key;
  }

  drawParticlesAndPollinators(ctx, world, hand, time) {
    for (const r of hand.splashRings) {
      const alpha = Math.max(0, r.life / r.maxLife) * 0.78;
      ctx.strokeStyle = `rgba(220, 249, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const d of hand.waterDrops) {
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.45);
      ctx.fillStyle = `rgba(175, 238, 255, ${(alpha * 0.94).toFixed(2)})`;
      ctx.strokeStyle = `rgba(48, 138, 182, ${(alpha * 0.8).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.size * 0.78, d.size * 1.4, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(d.x - 0.7, d.y - 0.8, d.size * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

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

    for (const arc of hand.harvestArcs) {
      const t = Math.max(0, Math.min(1, arc.t));
      const x = arc.fromX + (arc.toX - arc.fromX) * t;
      const y = arc.fromY + (arc.toY - arc.fromY) * t - Math.sin(t * Math.PI) * 95;
      ctx.save();
      ctx.fillStyle = arc.color || '#d9454e';
      ctx.strokeStyle = '#fff9eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 8.8 * (1 - t * 0.25), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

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
      const bx = anchor.x + Math.cos(angle) * 48 + Math.sin(angle * 2.1) * 14;
      const by = anchor.y - 26 + Math.sin(angle * 1.5) * 20;

      ctx.save();
      ctx.translate(bx, by);
      const wingY = Math.sin(time * 38 + i) * 2.4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
      ctx.beginPath();
      ctx.ellipse(-1.5, -4.5 + wingY * 0.4, 4, 2.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(2.8, -4.5 - wingY * 0.4, 4, 2.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5c22e';
      ctx.strokeStyle = '#33200a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.4, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2d1c09';
      ctx.fillRect(-1.8, -3.4, 2, 6.8);
      ctx.fillRect(1.6, -2.8, 1.7, 5.6);
      ctx.restore();
    }

    if (world.seasonId !== 'winter') {
      for (const bf of this.butterflies) {
        const bx = ((bf.x + time * bf.vx) % (this.width - 280)) + 140;
        const by = 160 + ((bf.y + Math.sin(time * 1.1 + bf.wingPhase) * 48) % 380);
        const flap = Math.abs(Math.sin(time * 9 + bf.wingPhase));
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = bf.color;
        ctx.strokeStyle = '#472814';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(-4.2 * flap, -2, 5.6 * flap + 1, 4.4, -0.3, 0, Math.PI * 2);
        ctx.ellipse(4.2 * flap, -2, 5.6 * flap + 1, 4.4, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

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
      ctx.globalAlpha = world.seasonId === 'winter' ? 0.84 : 0.68;
      ctx.beginPath();
      ctx.ellipse(0, 0, m.size, world.seasonId === 'winter' ? m.size : m.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (weather.id === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(205, 240, 255, 0.7)';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      for (const drop of this.rainDrops) {
        const rx = ((drop.x - time * 90) % (this.width + 120) + this.width + 120) % (this.width + 120) - 40;
        const ry = (drop.y + time * drop.speed) % this.height;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + drop.len + 4);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(218, 248, 255, 0.58)';
      ctx.lineWidth = 1.35;
      for (let i = 0; i < 8; i++) {
        const bed = world.beds[i];
        const r = this.bedRects[i];
        if (!bed?.unlocked || !r) continue;
        const phase = (time * 1.4 + i * 0.37) % 1;
        ctx.beginPath();
        ctx.ellipse(r.cx + ((i % 3) - 1) * 28, r.cy + 10, 4 + phase * 11, 2 + phase * 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (weather.id === 'frost' || weather.id === 'snow') {
      ctx.save();
      ctx.fillStyle = 'rgba(216, 240, 255, 0.16)';
      ctx.fillRect(0, 0, this.width, this.height);
      if (weather.id === 'snow') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        for (let s = 0; s < 58; s++) {
          const sx = (s * 97 + time * (22 + (s % 5) * 6)) % this.width;
          const sy = (s * 67 + time * (38 + (s % 4) * 10)) % this.height;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8 + (s % 3) * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    for (const pop of hand.floatingPopups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 13.5px "Segoe UI", sans-serif';
      const tw = ctx.measureText(pop.text).width;
      ctx.fillStyle = pop.badgeBg;
      ctx.beginPath();
      ctx.roundRect(pop.x - tw * 0.5 - 10, pop.y - 12, tw + 20, 24, 12);
      ctx.fill();
      ctx.fillStyle = pop.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  render(world, hand, time) {
    this.computeLayout(world.terraceExpanded);
    this.ensureBackdropCache(world.seasonId);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.drawImage(this.backdropCache, 0, 0);

    // Warm sunlit conservatory shafts
    ctx.save();
    const weatherId = world.getTodayWeather().id;
    const beamAlpha = weatherId === 'rain' ? 0.03 : weatherId === 'snow' ? 0.07 : 0.12;
    const beamGrad = ctx.createLinearGradient(140, 0, 720, 560);
    beamGrad.addColorStop(0, `rgba(255, 248, 206, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(255, 248, 206, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(120, 0);
    ctx.lineTo(460, 0);
    ctx.lineTo(860, this.height);
    ctx.lineTo(420, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawStoneWellLandmark(ctx, this.landmarks.well, world, hand, time);
    drawMarketChalkboardLandmark(ctx, this.landmarks.market, world, hand);
    drawCompostBinLandmark(ctx, this.landmarks.compost, hand);

    for (const bed of world.beds) {
      if (!bed.unlocked) continue;
      const rect = this.bedRects[bed.id];
      if (!rect) continue;
      drawRaisedGardenBed(ctx, bed, rect, hand, world, time);
    }

    if (world.hasGlasshouse) {
      drawConservatoryGlasshouseRow(ctx, this.bedRects.slice(0, 4));
    }

    this.drawParticlesAndPollinators(ctx, world, hand, time);
    drawGardenerHandTool(ctx, world, hand, time);

    ctx.restore();
  }
}
