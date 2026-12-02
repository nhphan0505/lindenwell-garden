// Gardener hand controller: active tool, watering can tilt & droplet arc physics,
// keyboard/mouse bed focus, floating harvest pops, and tactile particle emitters.

import { TOOL_DEFS } from '../data/seasons-and-weather.js';
import { GRID_COLS, GRID_ROWS } from '../simulation/garden-world.js';

export class GardenerHandController {
  constructor() {
    this.activeTool = 'watering_can';
    this.activeSeedId = 'meadowbell_berry';

    // Pointer / keyboard cursor world position
    this.pointerX = 720;
    this.pointerY = 440;
    this.handX = 720;
    this.handY = 440;
    this.pointerInsideCanvas = false;

    this.hoveredBedId = null;
    this.focusedBedId = 5;
    this.hoveredLandmark = null;

    // Hammered-copper watering can pour animation state
    this.isPouring = false;
    this.pourTimer = 0;
    this.canTiltAngle = -0.14;
    this.toolSwingTimer = 0;
    this.wellRippleTimer = 0;

    // Rich tactile garden particles & floating labels
    this.waterDrops = [];
    this.splashRings = [];
    this.gardenParticles = [];
    this.floatingPopups = [];
    this.harvestArcs = [];
  }

  selectTool(toolId) {
    if (TOOL_DEFS.some((t) => t.id === toolId)) {
      this.activeTool = toolId;
      this.toolSwingTimer = 0.16;
    }
  }

  selectSeed(cropId) {
    this.activeSeedId = cropId;
    this.activeTool = 'seeds';
  }

  setPointer(x, y, inside = true) {
    this.pointerX = x;
    this.pointerY = y;
    this.pointerInsideCanvas = inside;
  }

  moveFocusByKey(dRow, dCol, beds) {
    const current = beds[this.focusedBedId] || beds[0];
    const maxRow = beds.some((b) => b.row === 3 && b.unlocked) ? GRID_ROWS - 1 : 2;
    const nextRow = Math.max(0, Math.min(maxRow, current.row + dRow));
    const nextCol = Math.max(0, Math.min(GRID_COLS - 1, current.col + dCol));
    this.focusedBedId = nextRow * GRID_COLS + nextCol;
    this.hoveredBedId = this.focusedBedId;
  }

  triggerWaterPour(targetX, targetY, duration = 0.62) {
    this.isPouring = true;
    this.pourTimer = Math.max(this.pourTimer, duration);
    this.handX = targetX + 72;
    this.handY = targetY - 58;
    this.pointerX = targetX;
    this.pointerY = targetY;

    // Immediate burst of glistening water droplets arcing into the soil bed
    for (let i = 0; i < 24; i++) {
      const t = i / 24;
      this.waterDrops.push({
        x: targetX + 20 + (Math.random() - 0.5) * 18,
        y: targetY - 38 + (Math.random() - 0.5) * 14,
        vx: -54 - Math.random() * 44,
        vy: 18 + Math.random() * 34 + t * 25,
        gravity: 340,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.7,
        size: 2.2 + Math.random() * 2.1,
        targetY: targetY + 6 + (Math.random() - 0.5) * 26,
      });
    }

    for (let i = 0; i < 4; i++) {
      this.splashRings.push({
        x: targetX + (Math.random() - 0.5) * 44,
        y: targetY + 4 + (Math.random() - 0.5) * 20,
        radius: 3,
        maxRadius: 16 + Math.random() * 10,
        life: 0.48,
        maxLife: 0.48,
      });
    }
  }

  /**
   * Seeds a live continuous arc of mid-air droplets cleanly offset so the watered plant stays visible.
   */
  seedMidPourArc(bedX, bedY) {
    this.activeTool = 'watering_can';
    this.isPouring = true;
    this.pourTimer = 1.2;
    this.canTiltAngle = -0.58;
    this.pointerX = bedX;
    this.pointerY = bedY;
    this.handX = bedX + 90;
    this.handY = bedY - 36;
    this.waterDrops = [];
    this.splashRings = [];

    const spoutX = this.handX - 58;
    const spoutY = this.handY + 12;
    for (let i = 0; i < 28; i++) {
      const frac = i / 28;
      const spread = Math.sin(i * 4.7) * 0.45 * (7 + frac * 22);
      const x = spoutX - frac * 34 + spread;
      const y = spoutY + frac * 42 + frac * frac * 12 + Math.cos(i * 3.1) * 2.5;
      this.waterDrops.push({
        x,
        y,
        vx: -46 - (i % 5) * 7,
        vy: 54 + frac * 86,
        gravity: 320,
        life: 0.45,
        maxLife: 0.65,
        size: 2.3 + (i % 3) * 0.85,
        targetY: bedY + 28,
      });
    }

    for (let i = 0; i < 4; i++) {
      this.splashRings.push({
        x: bedX - 14 + i * 12,
        y: bedY + 18 + (i % 2) * 8,
        radius: 5 + i * 2.4,
        maxRadius: 20,
        life: 0.34,
        maxLife: 0.48,
      });
    }
  }

  triggerToolPulse(x, y, kind, color = '#7c5333') {
    this.toolSwingTimer = 0.24;
    const count = kind === 'compost' ? 18 : 12;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 26 + Math.random() * 68;
      this.gardenParticles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        gravity: kind === 'compost' ? 95 : 185,
        color,
        size: kind === 'seeds' ? 2.5 : 3 + Math.random() * 2.5,
        life: 0.48 + Math.random() * 0.35,
        maxLife: 0.8,
        kind,
      });
    }
  }

  spawnHarvestArc(fromX, fromY, toX, toY, cropId, color) {
    this.harvestArcs.push({
      fromX,
      fromY,
      toX,
      toY,
      cropId,
      color,
      t: 0,
      duration: 0.58,
    });
  }

  spawnPopup(x, y, text, color = '#fff7e1', badgeBg = 'rgba(45, 33, 24, 0.85)') {
    this.floatingPopups.push({
      x,
      y,
      text,
      color,
      badgeBg,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  triggerWellRipple() {
    this.wellRippleTimer = 0.9;
  }

  update(dt, hoveredBedCenter) {
    // Smoothly track cursor or keyboard focused bed with natural spring feel
    const targetHandX = this.pointerInsideCanvas
      ? this.pointerX + (this.activeTool === 'watering_can' ? 58 : 22)
      : hoveredBedCenter
        ? hoveredBedCenter.x + (this.activeTool === 'watering_can' ? 68 : 26)
        : this.handX;
    const targetHandY = this.pointerInsideCanvas
      ? this.pointerY + (this.activeTool === 'watering_can' ? -44 : -14)
      : hoveredBedCenter
        ? hoveredBedCenter.y + (this.activeTool === 'watering_can' ? -54 : -18)
        : this.handY;

    const lerp = Math.min(1, dt * 15);
    this.handX += (targetHandX - this.handX) * lerp;
    this.handY += (targetHandY - this.handY) * lerp;

    if (this.pourTimer > 0) {
      this.pourTimer = Math.max(0, this.pourTimer - dt);
      if (this.pourTimer <= 0) this.isPouring = false;
      // Continuous sparkling stream while pouring
      if (Math.random() < 0.85) {
        const spoutX = this.handX - 48;
        const spoutY = this.handY + 6;
        for (let i = 0; i < 2; i++) {
          this.waterDrops.push({
            x: spoutX + (Math.random() - 0.5) * 10,
            y: spoutY + (Math.random() - 0.5) * 6,
            vx: -46 - Math.random() * 32,
            vy: 26 + Math.random() * 34,
            gravity: 340,
            life: 0.45,
            maxLife: 0.45,
            size: 2.2 + Math.random() * 1.9,
            targetY: this.pointerY + 14 + (Math.random() - 0.5) * 18,
          });
        }
      }
    }

    const desiredTilt = this.isPouring ? -0.62 : this.hoveredBedId !== null ? -0.22 : -0.1;
    this.canTiltAngle += (desiredTilt - this.canTiltAngle) * Math.min(1, dt * 12);

    if (this.toolSwingTimer > 0) this.toolSwingTimer = Math.max(0, this.toolSwingTimer - dt);
    if (this.wellRippleTimer > 0) this.wellRippleTimer = Math.max(0, this.wellRippleTimer - dt);

    // Update water droplets
    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const d = this.waterDrops[i];
      d.vy += d.gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.y >= d.targetY || d.life <= 0) {
        if (this.splashRings.length < 28) {
          this.splashRings.push({
            x: d.x,
            y: Math.min(d.y, d.targetY),
            radius: 2,
            maxRadius: 12 + Math.random() * 8,
            life: 0.34,
            maxLife: 0.34,
          });
        }
        this.waterDrops.splice(i, 1);
      }
    }

    // Update splash rings
    for (let i = this.splashRings.length - 1; i >= 0; i--) {
      const r = this.splashRings[i];
      r.life -= dt;
      r.radius = r.maxRadius * (1 - Math.max(0, r.life / r.maxLife));
      if (r.life <= 0) this.splashRings.splice(i, 1);
    }

    // Update general soil/leaf/compost particles
    for (let i = this.gardenParticles.length - 1; i >= 0; i--) {
      const p = this.gardenParticles[i];
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.gardenParticles.splice(i, 1);
    }

    // Update floating text popups
    for (let i = this.floatingPopups.length - 1; i >= 0; i--) {
      const pop = this.floatingPopups[i];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.floatingPopups.splice(i, 1);
    }

    // Update flying harvest arcs
    for (let i = this.harvestArcs.length - 1; i >= 0; i--) {
      const a = this.harvestArcs[i];
      a.t += dt / a.duration;
      if (a.t >= 1) this.harvestArcs.splice(i, 1);
    }
  }
}
