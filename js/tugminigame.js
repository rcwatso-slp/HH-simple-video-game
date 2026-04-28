// The tug minigame is a second, separate fishing interaction.
// It handles snags and The Rock by making Joe alternate pulls to lower strain
// before the line snaps.

const STRAIN_MAX = 200;
const STRAIN_SNAP_TIME = 0.5;

const NORMAL_PROFILE = {
  name: 'Hook Free',
  instruction: 'Alternate Left / Right or E / C to tug the hook free.',
  helpText: 'Keep the rhythm. Pull too hard and the line will snap.',
  startStrain: 128,
  pullStrength: 22,
  rhythmBonus: 7,
  badPull: 16,
  passiveRise: 3.5,
  minGap: 0.12,
  rhythmWindow: 0.34,
  energyPerGoodPull: 1,
  energyPerBadPull: 2,
  snapEnergyCost: 8,
};

const ROCK_PROFILE = {
  name: 'The Rock',
  instruction: 'Alternate Left / Right or E / C to wrestle The Rock free.',
  helpText: 'The Rock resists every tug. Joe needs rhythm, not panic.',
  startStrain: 184,
  pullStrength: 12,
  rhythmBonus: 4,
  badPull: 22,
  passiveRise: 6.4,
  minGap: 0.18,
  rhythmWindow: 0.24,
  energyPerGoodPull: 2,
  energyPerBadPull: 3,
  snapEnergyCost: 14,
};

const ROCK_RIGHT_ROCKS_PROFILE = {
  name: 'The Rock',
  instruction: 'Alternate Left / Right or E / C to wrestle The Rock free.',
  helpText: 'Right Rocks gives Joe a tiny bit of leverage. Tiny.',
  startStrain: 160,
  pullStrength: 16,
  rhythmBonus: 6,
  badPull: 18,
  passiveRise: 4.6,
  minGap: 0.14,
  rhythmWindow: 0.32,
  energyPerGoodPull: 1,
  energyPerBadPull: 2,
  snapEnergyCost: 10,
};

export function createTugMinigame() {
  const state = createState();

  function start(encounter, options = {}) {
    const isRock = encounter?.id === 'theRock';
    const pole = options.pole?.modifiers ?? options.pole ?? {};
    const snagBonus = pole.snagBonus ?? 0;
    const energyEfficiency = pole.energyEfficiency ?? 0;
    const profile =
      isRock && options.locationId === 'rightRocks'
        ? ROCK_RIGHT_ROCKS_PROFILE
        : isRock
          ? ROCK_PROFILE
          : NORMAL_PROFILE;
    const adjustedProfile = {
      ...profile,
      startStrain: Math.max(70, profile.startStrain - snagBonus * 30),
      pullStrength: profile.pullStrength + snagBonus * 6,
      rhythmBonus: profile.rhythmBonus + snagBonus * 2,
      badPull: Math.max(8, profile.badPull - snagBonus * 4),
      passiveRise: Math.max(1.5, profile.passiveRise - snagBonus * 10),
      minGap: Math.max(0.08, profile.minGap - snagBonus * 0.02),
      rhythmWindow: Math.min(0.42, profile.rhythmWindow + snagBonus * 0.05),
      energyPerGoodPull: Math.max(0, profile.energyPerGoodPull - energyEfficiency),
      energyPerBadPull: Math.max(0, profile.energyPerBadPull - energyEfficiency),
      snapEnergyCost: Math.max(2, profile.snapEnergyCost - energyEfficiency * 2),
    };

    state.active = true;
    state.encounter = encounter;
    state.profile = adjustedProfile;
    state.strain = adjustedProfile.startStrain;
    state.maxStrain = STRAIN_MAX;
    state.lastSide = null;
    state.lastPullTime = -Infinity;
    state.pullCount = 0;
    state.comboCount = 0;
    state.time = 0;
    state.snapTimer = 0;
    state.flashTimer = 0;
    state.feedbackTimer = 0;
    state.lastOutcome = 'ready';
    state.feedbackText = adjustedProfile.helpText;
  }

  function update(dt) {
    if (!state.active) {
      return null;
    }

    state.time += dt;

    if (state.snapTimer > 0) {
      state.snapTimer = Math.max(0, state.snapTimer - dt);
    }
    if (state.flashTimer > 0) {
      state.flashTimer = Math.max(0, state.flashTimer - dt);
    }
    if (state.feedbackTimer > 0) {
      state.feedbackTimer = Math.max(0, state.feedbackTimer - dt);
    }

    // The snag keeps fighting back even if Joe pauses.
    state.strain = Math.min(
      state.maxStrain,
      state.strain + state.profile.passiveRise * dt,
    );

    if (state.strain >= state.maxStrain) {
      return finishSnap('The line snaps under the strain!');
    }

    return null;
  }

  function press(key) {
    if (!state.active) {
      return null;
    }

    const side = keyToSide(key);
    if (!side) {
      return null;
    }

    const timeSincePull = state.time - state.lastPullTime;
    const isRock = state.encounter?.id === 'theRock';
    const validAlternate = state.lastSide === null || side !== state.lastSide;
    const tooSoon = timeSincePull > 0 && timeSincePull < state.profile.minGap;

    if (!validAlternate || tooSoon) {
      state.lastOutcome = 'overpull';
      state.feedbackText = isRock
        ? 'The Rock digs in harder.'
        : 'Joe yanks too fast and the hook bites back.';
      state.feedbackTimer = 0.8;
      state.flashTimer = 0.25;
      state.comboCount = 0;
      state.lastSide = side;
      state.lastPullTime = state.time;
      state.strain = Math.min(state.maxStrain, state.strain + state.profile.badPull);

      if (state.strain >= state.maxStrain) {
        return finishSnap('The line snaps under the strain!');
      }

      return {
        status: 'progress',
        fishDef: state.encounter,
        message: state.feedbackText,
        strain: state.strain,
        maxStrain: state.maxStrain,
        energyCost: state.profile.energyPerBadPull,
      };
    }

    state.pullCount += 1;
    state.comboCount += 1;
    state.lastSide = side;
    state.lastPullTime = state.time;

    const inRhythm = timeSincePull <= state.profile.rhythmWindow;
    const pullAmount = state.profile.pullStrength + (inRhythm ? state.profile.rhythmBonus : 0);

    state.strain = Math.max(0, state.strain - pullAmount);
    state.lastOutcome = inRhythm ? 'rhythmic' : 'steady';
    state.flashTimer = inRhythm ? STRAIN_SNAP_TIME : 0.2;
    state.feedbackTimer = 0.8;
    state.feedbackText = inRhythm
      ? isRock
        ? 'Good rhythm. The Rock is finally moving.'
        : 'Nice rhythm. The hook is loosening.'
      : isRock
        ? 'Joe gets leverage on The Rock.'
        : 'Good tug. Keep alternating.';

    if (state.strain <= 0) {
      state.active = false;
      return {
        status: isRock ? 'caught' : 'free',
        fishDef: state.encounter,
        message: isRock
          ? 'Joe somehow pulls The Rock in.'
          : 'Joe frees the hook from the snag.',
        strain: 0,
        maxStrain: state.maxStrain,
        energyCost: state.profile.energyPerGoodPull,
      };
    }

    return {
      status: 'progress',
      fishDef: state.encounter,
      message: state.feedbackText,
      strain: state.strain,
      maxStrain: state.maxStrain,
      energyCost: state.profile.energyPerGoodPull,
    };
  }

  function draw(ctx, x, y, width, height) {
    if (!state.active) {
      return;
    }

    const boxX = x;
    const boxY = y;
    const boxW = width;
    const boxH = height;
    const meterX = boxX + 18;
    const meterY = boxY + 34;
    const meterW = boxW - 36;
    const meterH = 22;
    const fillW = Math.max(0, (state.strain / state.maxStrain) * meterW);
    const fillX = meterX + meterW - fillW;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.strokeStyle = 'rgba(23, 48, 58, 0.95)';
    ctx.lineWidth = 3;
    roundRect(ctx, boxX, boxY, boxW, boxH, 18, true, true);

    ctx.fillStyle = '#17303a';
    ctx.font = 'bold 23px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      state.encounter?.id === 'theRock' ? 'The Rock is stuck!' : 'Hook free!',
      boxX + boxW / 2,
      boxY + 26,
    );

    ctx.fillStyle = 'rgba(202, 70, 60, 0.16)';
    roundRect(ctx, meterX, meterY, meterW, meterH, 12, true, false);

    ctx.fillStyle = '#47c976';
    ctx.fillRect(meterX, meterY, meterW, meterH);

    ctx.fillStyle = '#ca463c';
    ctx.fillRect(fillX, meterY, fillW, meterH);

    ctx.strokeStyle = 'rgba(23, 48, 58, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(meterX, meterY, meterW, meterH);

    ctx.fillStyle = '#17303a';
    ctx.font = 'bold 17px Trebuchet MS, sans-serif';
    ctx.fillText(
      `Strain ${Math.round(state.strain)} / ${state.maxStrain}`,
      boxX + boxW / 2,
      boxY + 84,
    );

    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.fillText(state.profile.instruction, boxX + boxW / 2, boxY + 106);

    if (state.feedbackTimer > 0) {
      ctx.font = 'bold 14px Trebuchet MS, sans-serif';
      ctx.fillText(state.feedbackText, boxX + boxW / 2, boxY + boxH - 14);
    }

    if (state.flashTimer > 0) {
      ctx.fillStyle =
        state.lastOutcome === 'overpull'
          ? 'rgba(202, 70, 60, 0.18)'
          : 'rgba(71, 201, 118, 0.12)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
    }

    ctx.restore();
  }

  function finishSnap(message) {
    state.active = false;
    state.lastOutcome = 'snap';
    state.feedbackText = message;
    state.feedbackTimer = 0.9;
    state.flashTimer = 0.5;
    return {
      status: 'snap',
      fishDef: state.encounter,
      message,
      strain: state.strain,
      maxStrain: state.maxStrain,
      energyCost: state.profile.snapEnergyCost,
    };
  }

  return {
    start,
    update,
    press,
    draw,
    isActive: () => state.active,
    getState: () => ({
      active: state.active,
      strain: state.strain,
      maxStrain: state.maxStrain,
      lastOutcome: state.lastOutcome,
      feedbackText: state.feedbackText,
      encounter: state.encounter,
      profileName: state.profile?.name,
    }),
  };
}

function createState() {
  return {
    active: false,
    encounter: null,
    profile: NORMAL_PROFILE,
    strain: 0,
    maxStrain: STRAIN_MAX,
    lastSide: null,
    lastPullTime: -Infinity,
    pullCount: 0,
    comboCount: 0,
    time: 0,
    snapTimer: 0,
    flashTimer: 0,
    feedbackTimer: 0,
    lastOutcome: 'ready',
    feedbackText: '',
  };
}

function keyToSide(key) {
  if (key === 'arrowleft' || key === 'e') {
    return 'left';
  }
  if (key === 'arrowright' || key === 'c') {
    return 'right';
  }
  return null;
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
