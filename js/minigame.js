// The catch meter stays small on purpose:
// a marker moves back and forth, the player presses C, and the zones decide what happens.
// Fish difficulty changes the speed, zone sizes, and how many hits are needed.

const RED_FLASH_TIME = 0.45;
const FEEDBACK_TIME = 0.85;
const CENTER = 0.5;

export function createCatchMinigame() {
  const state = createState();

  function start(fishDef, options = {}) {
    const settings = fishDef.minigame;
    const pole = options.pole?.modifiers ?? options.pole ?? {};
    const successBonus = pole.successZoneBonus ?? 0;
    const breakResistance = pole.breakResistance ?? 0;
    state.active = true;
    state.fishDef = fishDef;
    state.progress = CENTER;
    state.direction = Math.random() < 0.5 ? -1 : 1;
    state.speed = Math.max(0.25, settings.speed - successBonus * 2);
    state.wobble = settings.wobble ?? 0;
    state.greenStart = clampCenter(CENTER - (settings.greenZoneSize + successBonus) / 2);
    state.greenEnd = clampCenter(CENTER + (settings.greenZoneSize + successBonus) / 2);
    state.yellowStart = clampCenter(CENTER - (settings.yellowZoneSize + successBonus * 0.6) / 2);
    state.yellowEnd = clampCenter(CENTER + (settings.yellowZoneSize + successBonus * 0.6) / 2);
    state.dangerStart = clampEdge(Math.max(0.03, settings.dangerZoneSize - breakResistance));
    state.dangerEnd = 1 - state.dangerStart;
    state.hitsRequired = settings.hitsRequired;
    state.hitsDone = 0;
    state.feedbackText = 'Press C to lock in a hit.';
    state.lastOutcome = 'ready';
    state.feedbackTimer = 0;
    state.flashTimer = 0;
    state.bounceTimer = 0;
    state.time = 0;
    state.autoBreak = false;
  }

  function update(dt) {
    if (!state.active) {
      return null;
    }

    state.time += dt;

    if (state.flashTimer > 0) {
      state.flashTimer = Math.max(0, state.flashTimer - dt);
    }
    if (state.feedbackTimer > 0) {
      state.feedbackTimer = Math.max(0, state.feedbackTimer - dt);
    }
    if (state.bounceTimer > 0) {
      state.bounceTimer = Math.max(0, state.bounceTimer - dt);
    }

    const wobbleAmount = Math.sin(state.time * 5.5) * state.wobble;
    const movement = (state.direction * state.speed + wobbleAmount) * dt;
    state.progress += movement;

    // Reflect the marker off the ends so it bounces smoothly instead of sticking.
    while (state.progress >= 1 || state.progress <= 0) {
      if (state.progress >= 1) {
        state.progress = 2 - state.progress;
        state.direction = -1;
      } else if (state.progress <= 0) {
        state.progress = -state.progress;
        state.direction = 1;
      }
      state.bounceTimer = 0.14;
    }

    return null;
  }

  function confirm() {
    if (!state.active) {
      return null;
    }

    if (inRedZone(state.progress, state.dangerStart, state.dangerEnd)) {
      return finishBreak('The line snapped!');
    }

    const isGreen = isInside(state.progress, state.greenStart, state.greenEnd);
    const isYellow = isInside(state.progress, state.yellowStart, state.yellowEnd);

    if (!isYellow) {
      state.lastOutcome = 'miss';
      state.feedbackText = 'Miss. Joe yanks too early.';
      state.feedbackTimer = FEEDBACK_TIME;
      state.flashTimer = 0;
      return {
        status: 'miss',
        fishDef: state.fishDef,
        progress: state.progress,
        hitsDone: state.hitsDone,
        hitsRequired: state.hitsRequired,
        message: state.feedbackText,
      };
    }

    const hitStrength = isGreen ? 'green' : 'yellow';
    const hitValue = isGreen ? 1 : 0.5;
    state.hitsDone += hitValue;
    state.lastOutcome = hitStrength === 'green' ? 'success' : 'close-call';
    state.flashTimer = hitStrength === 'green' ? RED_FLASH_TIME : FEEDBACK_TIME;
    state.feedbackTimer = FEEDBACK_TIME;
    state.feedbackText =
      hitStrength === 'green' ? 'Strong hook! Keep going!' : 'Close call! That barely counted.';

    const completed = state.hitsDone >= state.hitsRequired;

    if (completed) {
      state.active = false;
      return {
        status: 'complete',
        fishDef: state.fishDef,
        hitStrength,
        hitsDone: state.hitsDone,
        hitsRequired: state.hitsRequired,
        message: hitStrength === 'green' ? 'Perfect finish!' : 'Weak finish, but the fish is caught.',
      };
    }

    // After each successful hit the fish fights back harder.
    state.speed = Math.min(state.speed + 0.08, 1.45);
    state.progress = 0.5;
    state.direction = Math.random() < 0.5 ? -1 : 1;

    return {
      status: 'continue',
      fishDef: state.fishDef,
      hitStrength,
      hitsDone: state.hitsDone,
      hitsRequired: state.hitsRequired,
      message: state.feedbackText,
    };
  }

  function draw(ctx, x, y, width, height) {
    if (!state.active) {
      return;
    }

    const meterX = x;
    const meterY = y;
    const barHeight = height;
    const markerX = meterX + state.progress * width;
    const greenX = meterX + state.greenStart * width;
    const greenW = Math.max(10, (state.greenEnd - state.greenStart) * width);
    const yellowX = meterX + state.yellowStart * width;
    const yellowW = Math.max(10, (state.yellowEnd - state.yellowStart) * width);
    const dangerW = Math.max(8, state.dangerStart * width);
    const dangerRightX = meterX + state.dangerEnd * width;
    const dangerRightW = Math.max(8, (1 - state.dangerEnd) * width);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = 'rgba(23, 48, 58, 0.95)';
    ctx.lineWidth = 3;
    roundRect(ctx, meterX, meterY, width, barHeight, 18, true, true);

    // Red danger zones.
    ctx.fillStyle = 'rgba(202, 70, 60, 0.92)';
    roundRect(ctx, meterX + 2, meterY + 6, dangerW - 2, barHeight - 12, 14, true, false);
    roundRect(ctx, dangerRightX, meterY + 6, dangerRightW - 2, barHeight - 12, 14, true, false);

    // Yellow close-call zone.
    ctx.fillStyle = 'rgba(242, 190, 61, 0.9)';
    roundRect(ctx, yellowX, meterY + 6, yellowW, barHeight - 12, 16, true, false);

    // Green perfect zone.
    ctx.fillStyle = 'rgba(71, 201, 118, 0.95)';
    roundRect(ctx, greenX, meterY + 6, greenW, barHeight - 12, 16, true, false);

    // Marker glow changes with the last outcome.
    if (state.flashTimer > 0) {
      ctx.fillStyle =
        state.lastOutcome === 'success'
          ? 'rgba(71, 201, 118, 0.18)'
          : state.lastOutcome === 'close-call'
            ? 'rgba(242, 190, 61, 0.22)'
            : 'rgba(202, 70, 60, 0.22)';
      ctx.fillRect(meterX - 10, meterY - 8, width + 20, barHeight + 16);
    }

    ctx.fillStyle = '#17303a';
    const markerScale = state.bounceTimer > 0 ? 1.18 : 1;
    ctx.save();
    ctx.translate(markerX, meterY + barHeight / 2);
    ctx.scale(markerScale, 1 / markerScale);
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#17303a';
    ctx.font = 'bold 23px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.fishDef?.minigame.label ?? 'Catch the fish', meterX + width / 2, meterY - 12);

    ctx.font = 'bold 17px Trebuchet MS, sans-serif';
    ctx.fillText(
      `Hits ${Math.min(state.hitsDone, state.hitsRequired).toFixed(1)} / ${state.hitsRequired}`,
      meterX + width / 2,
      meterY + barHeight + 24,
    );

    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    if (state.feedbackTimer > 0) {
      ctx.fillText(state.feedbackText, meterX + width / 2, meterY + barHeight + 44);
    } else {
      ctx.fillText('Green = strong, yellow = weak, red = snap!', meterX + width / 2, meterY + barHeight + 44);
    }

    ctx.restore();
  }

  function finishBreak(message) {
    state.active = false;
    state.lastOutcome = 'break';
    state.feedbackText = message;
    state.feedbackTimer = FEEDBACK_TIME;
    state.flashTimer = RED_FLASH_TIME;
    return {
      status: 'break',
      fishDef: state.fishDef,
      message,
      hitsDone: state.hitsDone,
      hitsRequired: state.hitsRequired,
    };
  }

  return {
    start,
    update,
    confirm,
    draw,
    isActive: () => state.active,
    getState: () => ({
      active: state.active,
      progress: state.progress,
      greenStart: state.greenStart,
      greenEnd: state.greenEnd,
      yellowStart: state.yellowStart,
      yellowEnd: state.yellowEnd,
      dangerStart: state.dangerStart,
      dangerEnd: state.dangerEnd,
      hitsDone: state.hitsDone,
      hitsRequired: state.hitsRequired,
      lastOutcome: state.lastOutcome,
      feedbackText: state.feedbackText,
    }),
  };
}

function createState() {
  return {
    active: false,
    fishDef: null,
    progress: 0,
    direction: 1,
    speed: 0.6,
    wobble: 0,
    greenStart: 0.4,
    greenEnd: 0.6,
    yellowStart: 0.3,
    yellowEnd: 0.7,
    dangerStart: 0.12,
    dangerEnd: 0.88,
    hitsRequired: 1,
    hitsDone: 0,
    lastOutcome: 'ready',
    feedbackText: '',
    feedbackTimer: 0,
    flashTimer: 0,
    bounceTimer: 0,
    time: 0,
    autoBreak: false,
  };
}

function clampCenter(value) {
  return Math.max(0.12, Math.min(0.88, value));
}

function clampEdge(value) {
  return Math.max(0.06, Math.min(0.22, value));
}

function isInside(value, start, end) {
  return value >= start && value <= end;
}

function inRedZone(value, dangerStart, dangerEnd) {
  return value <= dangerStart || value >= dangerEnd;
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
  if (fill) {
    ctx.fill();
  }
  if (stroke) {
    ctx.stroke();
  }
}
