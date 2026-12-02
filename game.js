const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const intro = document.getElementById("intro");
const complete = document.getElementById("complete");
const completionEyebrow = complete.querySelector(".eyebrow");
const completionTitle = complete.querySelector("h2");
const completionMessage = complete.querySelector("p");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const objectiveText = document.getElementById("objectiveText");
const gravityStatus = document.getElementById("gravityStatus");
const playerSwatch = document.getElementById("playerSwatch");
const playerColorText = document.getElementById("playerColorText");
const activeSwatch = document.getElementById("activeSwatch");
const activeColorText = document.getElementById("activeColorText");
const matchText = document.getElementById("matchText");
const orbStatus = document.getElementById("orbStatus");
const platformStatus = document.getElementById("platformStatus");
const timerStatus = document.getElementById("timerStatus");
const rotationStatus = document.getElementById("rotationStatus");
const colorShiftStatus = document.getElementById("colorShiftStatus");
const guardianStatus = document.getElementById("guardianStatus");
const achievementStatus = document.getElementById("achievementStatus");

const levelDuration = 45;
const colorShiftInterval = 8;
const activeColorOrder = ["cyan", "amber", "violet"];
const gravityMasterAchievementKey = "gravity-master-achievement-unlocked";

let gravityMasterUnlocked = false;
let achievementStorageAvailable = true;
try {
  gravityMasterUnlocked = localStorage.getItem(gravityMasterAchievementKey) === "true";
} catch (error) {
  achievementStorageAvailable = false;
  console.error("Unable to load the Gravity Master achievement.", error);
}

const world = {
  width: 960,
  height: 540,
  floorY: 430,
  ceilingY: 68,
};

const colorPalette = {
  cyan: { label: "Cyan", hex: "#75d9c5" },
  amber: { label: "Amber", hex: "#f0b968" },
  violet: { label: "Violet", hex: "#b89cff" },
};

const player = {
  x: 110,
  y: 0,
  width: 38,
  height: 52,
  vx: 0,
  vy: 0,
  speed: 275,
  jumpSpeed: 620,
  grounded: false,
  facing: 1,
  gravity: 1,
  color: "cyan",
  platformId: null,
  platformOffset: null,
};

const floorSurfaces = [
  { x: 0, y: world.floorY, width: 300 },
  { x: 340, y: world.floorY, width: 130 },
  { x: 520, y: world.floorY, width: 180 },
  { x: 745, y: world.floorY, width: world.width - 745 },
];

const ceilingSurfaces = [{ x: 0, y: world.ceilingY, width: world.width }];

const mazeWalls = [
  { x: 210, y: 135, width: 24, height: world.floorY - 135, passageGravity: -1 },
  { x: 390, y: world.ceilingY, width: 24, height: 365 - world.ceilingY, passageGravity: 1 },
  { x: 500, y: 135, width: 24, height: world.floorY - 135, passageGravity: -1 },
  { x: 575, y: world.ceilingY, width: 24, height: 365 - world.ceilingY, passageGravity: 1 },
  { x: 650, y: world.ceilingY, width: 24, height: 365 - world.ceilingY, passageGravity: 1 },
  { x: 715, y: 135, width: 24, height: world.floorY - 135, passageGravity: -1 },
  { x: 780, y: 135, width: 24, height: world.floorY - 135, passageGravity: -1 },
];

const mazePlatforms = [
  { x: 292, y: 355, width: 58, height: 14, attachment: "floor" },
  { x: 462, y: 350, width: 60, height: 14, attachment: "floor" },
  { x: 690, y: 355, width: 60, height: 14, attachment: "floor" },
  { x: 250, y: 135, width: 65, height: 14, attachment: "ceiling" },
  { x: 535, y: 145, width: 65, height: 14, attachment: "ceiling" },
  { x: 680, y: 135, width: 35, height: 14, attachment: "ceiling" },
];

const rotatingPlatforms = [
  {
    id: "rotator-west",
    centerX: 300,
    centerY: 270,
    length: 100,
    thickness: 14,
    amplitude: 0.55,
    period: 5.2,
    phase: 0,
    angle: 0,
    previousAngle: 0,
  },
  {
    id: "rotator-east",
    centerX: 570,
    centerY: 260,
    length: 100,
    thickness: 14,
    amplitude: 0.55,
    period: 5.8,
    phase: Math.PI / 2,
    angle: 0.55,
    previousAngle: 0.55,
  },
];

const movingPlatforms = [
  {
    id: "bridge",
    axis: "horizontal",
    x: 110,
    y: 350,
    previousX: 110,
    previousY: 350,
    width: 40,
    height: 16,
    minX: 110,
    maxX: 130,
    period: 5,
    temporary: true,
    duration: 3.4,
    timeLeft: 3.4,
    activated: false,
    disappeared: false,
  },
  {
    id: "lift",
    axis: "vertical",
    x: 680,
    y: 350,
    previousX: 680,
    previousY: 350,
    width: 60,
    height: 16,
    minY: 250,
    maxY: 350,
    period: 4.5,
    temporary: true,
    duration: 3.4,
    timeLeft: 3.4,
    activated: false,
    disappeared: false,
  },
];

const movingHazards = [
  {
    x: 258,
    y: 88,
    width: 22,
    height: 24,
    axis: "horizontal",
    min: 252,
    max: 322,
    period: 2.8,
    phase: 0,
  },
  {
    x: 420,
    y: 386,
    width: 24,
    height: 24,
    axis: "horizontal",
    min: 420,
    max: 465,
    period: 3.4,
    phase: Math.PI,
  },
  {
    x: 608,
    y: 175,
    width: 24,
    height: 24,
    axis: "vertical",
    min: 175,
    max: 330,
    period: 4.2,
    phase: Math.PI / 2,
  },
];

const dangerZones = [
  { x: 552, y: 410, width: 50, height: 20, period: 3.4, activeDuration: 2.2, phase: 0 },
  { x: 710, y: 68, width: 44, height: 20, period: 4.2, activeDuration: 2.7, phase: 1.4 },
];

const lasers = [
  { x: 234, y: 112, width: 150, height: 8, period: 3.8, activeDuration: 2.5, phase: 0.5 },
  { x: 350, y: 365, width: 8, height: 65, period: 4.4, activeDuration: 2.8, phase: 1.1 },
];

const colorGates = [
  {
    x: 320,
    y: world.ceilingY,
    width: 14,
    height: world.height - world.ceilingY,
    color: "amber",
    keyCollected: false,
    unlocked: false,
  },
  {
    x: 760,
    y: world.ceilingY,
    width: 14,
    height: world.height - world.ceilingY,
    color: "violet",
    keyCollected: false,
    unlocked: false,
  },
];

const guardianStages = [
  { color: "amber", gravity: -1 },
  { color: "violet", gravity: 1 },
  { color: "cyan", gravity: -1 },
];

const guardian = {
  x: 820,
  y: world.ceilingY,
  width: 14,
  height: world.height - world.ceilingY,
  stageIndex: 0,
};

const portal = {
  x: 846,
  y: 318,
  width: 64,
  height: 112,
};

const orbSpawns = [
  { x: 278, y: 128, radius: 14, color: "amber" },
  { x: 540, y: 128, radius: 14, color: "violet" },
];

const keys = new Set();
let orbs = [];
let levelTime = 0;
let activeColor = "cyan";
let colorShiftTime = 0;
let timeRemaining = levelDuration;
let started = false;
let finished = false;
let hasVisitedCeiling = false;
let hasReturnedToFloor = false;
let lastTime = performance.now();

function resetPlayer(resetTimer = true) {
  if (resetTimer) {
    timeRemaining = levelDuration;
    colorShiftTime = 0;
  }
  player.x = 110;
  player.y = world.floorY - player.height;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.facing = 1;
  player.gravity = 1;
  player.color = "cyan";
  player.platformId = null;
  player.platformOffset = null;
  resetMovingPlatforms();
  orbs = orbSpawns.map((orb) => ({ ...orb, collected: false }));
  activeColor = getActiveColor();
  hasVisitedCeiling = false;
  hasReturnedToFloor = false;
  for (const gate of colorGates) {
    gate.keyCollected = false;
    gate.unlocked = false;
  }
  guardian.stageIndex = 0;
  updateHud();
}

function resetMovingPlatforms() {
  levelTime = 0;
  for (const platform of movingPlatforms) {
    platform.x = platform.previousX = platform.axis === "horizontal" ? platform.minX : platform.x;
    platform.y = platform.previousY = platform.axis === "vertical" ? platform.maxY : platform.y;
    platform.timeLeft = platform.duration;
    platform.activated = false;
    platform.disappeared = false;
  }
  for (const platform of rotatingPlatforms) {
    platform.angle = platform.previousAngle = platform.amplitude * Math.sin(platform.phase);
  }
  updateMovingHazards();
}

resetPlayer();

function startGame() {
  started = true;
  intro.hidden = true;
  canvas.focus();
  lastTime = performance.now();
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", () => {
  finished = false;
  complete.hidden = true;
  resetPlayer();
  started = true;
  lastTime = performance.now();
});

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyC", "KeyD", "KeyE", "KeyG", "KeyW", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (!started && (event.code === "Enter" || event.code === "Space")) {
    startGame();
  }
  if (event.repeat || !started || finished) return;
  updateActiveColor();
  if (event.code === "KeyG") {
    switchGravity();
  } else if (event.code === "KeyC") {
    cyclePlayerColor();
  } else if (event.code === "KeyE") {
    attemptGuardianChallenge();
  }
  keys.add(event.code);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

function jump() {
  if (player.grounded) {
    player.vy = -player.gravity * player.jumpSpeed;
    player.grounded = false;
    player.platformId = null;
    player.platformOffset = null;
  }
}

function updateHud() {
  const matches = player.color === activeColor;
  const collectedOrbs = orbs.filter((orb) => orb.collected).length;
  const activePlatform = movingPlatforms.find((platform) => platform.id === player.platformId);
  const playerCenterX = player.x + player.width / 2;
  const nextWall = mazeWalls.find((wall) => wall.x + wall.width > playerCenterX);
  const nextGate = colorGates.find((gate) => !gate.unlocked && gate.x + gate.width > playerCenterX);
  const guardianStage = guardianStages[guardian.stageIndex];
  playerSwatch.className = `color-swatch ${player.color}`;
  playerColorText.textContent = colorPalette[player.color].label;
  activeSwatch.className = `color-swatch ${activeColor}`;
  activeColorText.textContent = colorPalette[activeColor].label;
  matchText.textContent = matches ? "Colors match" : "Colors don't match";
  matchText.classList.toggle("mismatch", !matches);
  gravityStatus.textContent = `Gravity: ${player.gravity < 0 ? "Ceiling" : "Floor"} (G)`;
  orbStatus.textContent = `Orbs: ${collectedOrbs}/${orbSpawns.length}`;
  platformStatus.textContent = activePlatform?.temporary && activePlatform.activated
    ? `${activePlatform.id === "bridge" ? "Bridge" : "Lift"} vanishes in ${activePlatform.timeLeft.toFixed(1)}s`
    : "Platforms vanish after boarding";
  rotationStatus.textContent = `Rotors: ${rotatingPlatforms
    .map((platform) => `${Math.round((platform.angle * 180) / Math.PI)}°`)
    .join(" / ")}`;
  timerStatus.textContent = `Time: ${Math.ceil(timeRemaining)}s`;
  timerStatus.classList.toggle("urgent", timeRemaining <= 10);
  const shiftTimeRemaining = colorShiftInterval - (colorShiftTime % colorShiftInterval);
  colorShiftStatus.textContent = `Color shifts in: ${shiftTimeRemaining.toFixed(1)}s`;
  colorShiftStatus.classList.toggle("urgent", shiftTimeRemaining <= 2);
  guardianStatus.textContent = guardianStage
    ? `Guardian ${guardian.stageIndex + 1}/${guardianStages.length}: ${colorPalette[guardianStage.color].label} + ${guardianStage.gravity < 0 ? "ceiling" : "floor"} (E)`
    : "Guardian defeated — exit open";
  achievementStatus.textContent = gravityMasterUnlocked
    ? achievementStorageAvailable
      ? "Achievement unlocked: Gravity Master"
      : "Gravity Master unlocked this session (storage unavailable)"
    : achievementStorageAvailable
      ? "Achievement: Gravity Master locked"
      : "Achievement storage unavailable";

  if (nextGate && nextGate.x - playerCenterX < 140) {
    const gateColor = colorPalette[nextGate.color].label;
    if (!nextGate.keyCollected) {
      objectiveText.textContent = `Collect the ${gateColor} orb to unlock the gate`;
    } else if (player.color !== nextGate.color) {
      objectiveText.textContent = `Match ${gateColor} to unlock the gate`;
    } else {
      objectiveText.textContent = `${gateColor} gate open — move through`;
    }
  } else if (!matches) {
    objectiveText.textContent = `Match the ${colorPalette[activeColor].label} color before switching gravity`;
  } else if (nextWall) {
    const passage = nextWall.passageGravity < 0 ? "ceiling" : "floor";
    objectiveText.textContent = player.gravity === nextWall.passageGravity
      ? `Use the ${passage} passage through the barrier`
      : `Switch to ${passage} gravity for the next barrier`;
  } else if (player.gravity < 0) {
    objectiveText.textContent = "Return to the floor, then reach the portal";
  } else {
    objectiveText.textContent = "Reach the portal";
  }
}

function finishGame(won) {
  finished = true;
  keys.clear();
  complete.hidden = false;
  if (won) unlockGravityMasterAchievement();
  completionEyebrow.textContent = won ? "Achievement unlocked" : "Time expired";
  completionTitle.textContent = won ? "Gravity Master!" : "Out of time!";
  completionMessage.textContent = won
    ? `You mastered every mechanic and reached the final portal with ${Math.ceil(timeRemaining)} seconds remaining.`
    : "The 45-second clock ran out. Restart and find a faster route to the guardian.";
  updateHud();
  objectiveText.textContent = won ? "Portal reached" : "Time expired";
}

function unlockGravityMasterAchievement() {
  if (gravityMasterUnlocked) return;
  gravityMasterUnlocked = true;
  try {
    localStorage.setItem(gravityMasterAchievementKey, "true");
  } catch (error) {
    achievementStorageAvailable = false;
    console.error("Unable to save the Gravity Master achievement.", error);
  }
}

function getActiveColor() {
  const colorIndex = Math.floor(colorShiftTime / colorShiftInterval) % activeColorOrder.length;
  return activeColorOrder[colorIndex];
}

function updateActiveColor() {
  const nextColor = getActiveColor();
  if (nextColor !== activeColor) {
    activeColor = nextColor;
    updateHud();
  }
}

function cyclePlayerColor() {
  const currentIndex = activeColorOrder.indexOf(player.color);
  player.color = activeColorOrder[(currentIndex + 1) % activeColorOrder.length];
  updateHud();
}

function switchGravity() {
  if (player.color !== activeColor) return;
  player.gravity *= -1;
  player.grounded = false;
  player.platformId = null;
  player.platformOffset = null;
  updateHud();
}

function updateMovingPlatforms(dt) {
  levelTime += dt;
  for (const platform of movingPlatforms) {
    if (platform.disappeared) continue;
    platform.previousX = platform.x;
    platform.previousY = platform.y;
    if (platform.activated) {
      platform.timeLeft -= dt;
      if (platform.timeLeft <= 0) {
        platform.timeLeft = 0;
        platform.disappeared = true;
        if (player.platformId === platform.id) {
          player.platformId = null;
          player.grounded = false;
        }
        continue;
      }
    }

    const progress = (1 - Math.cos((2 * Math.PI * levelTime) / platform.period)) / 2;
    if (platform.axis === "horizontal") {
      platform.x = platform.minX + (platform.maxX - platform.minX) * progress;
    } else {
      platform.y = platform.minY + (platform.maxY - platform.minY) * (1 - progress);
    }
  }
}

function updateMovingHazards() {
  for (const hazard of movingHazards) {
    const progress = (1 - Math.cos((2 * Math.PI * levelTime) / hazard.period + hazard.phase)) / 2;
    if (hazard.axis === "horizontal") {
      hazard.x = hazard.min + (hazard.max - hazard.min) * progress;
    } else {
      hazard.y = hazard.min + (hazard.max - hazard.min) * progress;
    }
  }
}

function isPulsingHazardActive(hazard) {
  return ((levelTime + hazard.phase) % hazard.period) < hazard.activeDuration;
}

function overlapsRect(first, second) {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  );
}

function collidesWithHazard() {
  if (movingHazards.some((hazard) => overlapsRect(player, hazard))) return true;
  if (dangerZones.some((zone) => isPulsingHazardActive(zone) && overlapsRect(player, zone))) return true;
  return lasers.some((laser) => isPulsingHazardActive(laser) && overlapsRect(player, laser));
}

function updateRotatingPlatforms() {
  for (const platform of rotatingPlatforms) {
    platform.previousAngle = platform.angle;
    platform.angle =
      platform.amplitude * Math.sin((2 * Math.PI * levelTime) / platform.period + platform.phase);
  }
}

function getRotatingSupportPoint(platform, offset, gravity, angle) {
  const halfThickness = platform.thickness / 2;
  const topSide = gravity > 0 ? 1 : -1;
  return {
    x: platform.centerX + offset * Math.cos(angle) + topSide * halfThickness * Math.sin(angle),
    y: platform.centerY + offset * Math.sin(angle) - topSide * halfThickness * Math.cos(angle),
  };
}

function carryRotatingPlatform(platform) {
  if (player.platformOffset === null) return;
  const previous = getRotatingSupportPoint(
    platform,
    player.platformOffset,
    player.gravity,
    platform.previousAngle
  );
  const current = getRotatingSupportPoint(
    platform,
    player.platformOffset,
    player.gravity,
    platform.angle
  );
  player.x += current.x - previous.x;
  player.y += current.y - previous.y;
}

function resolveRotatingPlatforms(previousY, supportedPlatformId, playerCenterX) {
  const previousBottom = previousY + player.height;
  const playerBottom = player.y + player.height;

  for (const platform of rotatingPlatforms) {
    const cosine = Math.cos(platform.angle);
    const horizontalReach =
      (platform.length / 2) * cosine + (platform.thickness / 2) * Math.abs(Math.sin(platform.angle));
    if (playerCenterX < platform.centerX - horizontalReach || playerCenterX > platform.centerX + horizontalReach) {
      continue;
    }

    const surfaceY =
      platform.centerY +
      (playerCenterX - platform.centerX) * Math.tan(platform.angle) +
      (player.gravity > 0 ? -1 : 1) * (platform.thickness / (2 * cosine));
    const wasRiding = supportedPlatformId === platform.id;
    const crossedSurface = player.gravity > 0
      ? previousBottom <= surfaceY && playerBottom >= surfaceY
      : previousY >= surfaceY && player.y <= surfaceY;
    if (!wasRiding && !crossedSurface) continue;

    const contactY = player.gravity > 0 ? playerBottom : player.y;
    const offset = Math.max(
      -platform.length / 2,
      Math.min(
        platform.length / 2,
        (playerCenterX - platform.centerX) * cosine + (contactY - platform.centerY) * Math.sin(platform.angle)
      )
    );
    const supportPoint = getRotatingSupportPoint(platform, offset, player.gravity, platform.angle);
    player.y = player.gravity > 0 ? supportPoint.y - player.height : supportPoint.y;
    player.vy = 0;
    player.grounded = true;
    player.platformId = platform.id;
    player.platformOffset = offset;
    return;
  }
}

function activatePlatform(platform) {
  if (!platform.temporary || platform.activated) return;
  platform.activated = true;
  platform.timeLeft = platform.duration;
}

function resolveSurfaces(previousY, supportedPlatformId, playerCenterX) {
  const previousBottom = previousY + player.height;
  const playerBottom = player.y + player.height;

  if (player.gravity > 0 && player.vy >= 0) {
    for (const surface of floorSurfaces) {
      const onSurface = playerCenterX >= surface.x && playerCenterX <= surface.x + surface.width;
      if (onSurface && previousBottom <= surface.y && playerBottom >= surface.y) {
        player.y = surface.y - player.height;
        player.vy = 0;
        player.grounded = true;
        if (hasVisitedCeiling && surface.y === world.floorY) {
          hasReturnedToFloor = true;
        }
        return;
      }
    }

    for (const platform of mazePlatforms) {
      if (platform.attachment === "ceiling") continue;
      const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
      const crossedTop = previousBottom <= platform.y && playerBottom >= platform.y;
      if (!overlapsX || !crossedTop) continue;

      player.y = platform.y - player.height;
      player.vy = 0;
      player.grounded = true;
      return;
    }

    resolveRotatingPlatforms(previousY, supportedPlatformId, playerCenterX);
    if (player.grounded) return;

    for (const platform of movingPlatforms) {
      if (platform.disappeared) continue;
      const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
      const wasRiding = supportedPlatformId === platform.id;
      const crossedTop = previousBottom <= platform.previousY && playerBottom >= platform.y;
      if (!overlapsX || (!wasRiding && !crossedTop)) continue;

      player.y = platform.y - player.height;
      player.vy = 0;
      player.grounded = true;
      player.platformId = platform.id;
      activatePlatform(platform);
      return;
    }
  } else if (player.gravity < 0 && player.vy <= 0) {
    for (const surface of ceilingSurfaces) {
      const onSurface = playerCenterX >= surface.x && playerCenterX <= surface.x + surface.width;
      if (onSurface && previousY >= surface.y && player.y <= surface.y) {
        player.y = surface.y;
        player.vy = 0;
        player.grounded = true;
        hasVisitedCeiling = true;
        return;
      }
    }

    for (const platform of mazePlatforms) {
      if (platform.attachment === "floor") continue;
      const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
      const crossedUnderside =
        previousY >= platform.y + platform.height &&
        player.y <= platform.y + platform.height;
      if (!overlapsX || !crossedUnderside) continue;

      player.y = platform.y + platform.height;
      player.vy = 0;
      player.grounded = true;
      return;
    }

    resolveRotatingPlatforms(previousY, supportedPlatformId, playerCenterX);
    if (player.grounded) return;

    for (const platform of movingPlatforms) {
      if (platform.disappeared) continue;
      const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
      const wasRiding = supportedPlatformId === platform.id;
      const crossedUnderside =
        previousY >= platform.previousY + platform.height &&
        player.y <= platform.y + platform.height;
      if (!overlapsX || (!wasRiding && !crossedUnderside)) continue;

      player.y = platform.y + platform.height;
      player.vy = 0;
      player.grounded = true;
      player.platformId = platform.id;
      activatePlatform(platform);
      hasVisitedCeiling = true;
      return;
    }
  }
}

function resolveMazeWalls(previousX) {
  const barriers = [
    ...mazeWalls,
    ...colorGates.filter((gate) => !gate.unlocked),
    ...(guardian.stageIndex < guardianStages.length ? [guardian] : []),
  ];
  for (const barrier of barriers) {
    const overlaps = overlapsRect(player, barrier);
    if (overlaps) {
      if (previousX + player.width <= barrier.x) {
        player.x = barrier.x - player.width;
      } else if (previousX >= barrier.x + barrier.width) {
        player.x = barrier.x + barrier.width;
      } else if (previousX + player.width / 2 < barrier.x + barrier.width / 2) {
        player.x = barrier.x - player.width;
      } else {
        player.x = barrier.x + barrier.width;
      }
      player.vx = 0;
    }
  }
}

function collectOrbs() {
  for (const orb of orbs) {
    if (orb.collected) continue;

    const nearestX = Math.max(player.x, Math.min(orb.x, player.x + player.width));
    const nearestY = Math.max(player.y, Math.min(orb.y, player.y + player.height));
    const dx = orb.x - nearestX;
    const dy = orb.y - nearestY;
    if (dx * dx + dy * dy > orb.radius * orb.radius) continue;

    orb.collected = true;
    player.color = orb.color;
    for (const gate of colorGates) {
      if (gate.color === orb.color) gate.keyCollected = true;
    }
    updateHud();
  }
}

function updateColorGates() {
  for (const gate of colorGates) {
    if (
      !gate.unlocked &&
      gate.keyCollected &&
      player.color === gate.color &&
      overlapsRect(player, gate)
    ) {
      gate.unlocked = true;
      updateHud();
    }
  }
}

function attemptGuardianChallenge() {
  const stage = guardianStages[guardian.stageIndex];
  if (!stage) return;

  const closeToGuardian =
    player.x + player.width >= guardian.x - 48 &&
    player.x <= guardian.x + guardian.width + 48;
  if (!closeToGuardian || player.color !== stage.color || player.gravity !== stage.gravity) return;

  guardian.stageIndex += 1;
  updateHud();
}

function update(dt) {
  if (!started || finished) return;

  timeRemaining = Math.max(0, timeRemaining - dt);
  if (timeRemaining === 0) {
    finishGame(false);
    return;
  }
  colorShiftTime += dt;
  updateActiveColor();

  const carriedPlatformId = player.platformId;
  updateMovingPlatforms(dt);
  updateMovingHazards();
  updateRotatingPlatforms();
  if (carriedPlatformId) {
    const platform = movingPlatforms.find((item) => item.id === carriedPlatformId);
    if (platform) {
      player.x += platform.x - platform.previousX;
      player.y += platform.y - platform.previousY;
    } else {
      const rotatingPlatform = rotatingPlatforms.find((item) => item.id === carriedPlatformId);
      if (rotatingPlatform) carryRotatingPlatform(rotatingPlatform);
    }
  }
  const previousY = player.y;
  const previousX = player.x;

  const left = keys.has("KeyA") || keys.has("ArrowLeft");
  const right = keys.has("KeyD") || keys.has("ArrowRight");
  const jumpPressed = keys.has("KeyW") || keys.has("ArrowUp") || keys.has("Space");

  if (left) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (right) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx = 0;
  }

  if (jumpPressed) jump();
  const supportedPlatformId = player.platformId;

  player.vy += player.gravity * 1500 * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  player.x = Math.max(24, Math.min(world.width - player.width - 24, player.x));
  updateColorGates();
  resolveMazeWalls(previousX);

  updateActiveColor();
  const playerCenterX = player.x + player.width / 2;
  player.grounded = false;
  player.platformId = null;
  player.platformOffset = null;
  resolveSurfaces(previousY, supportedPlatformId, playerCenterX);

  if (collidesWithHazard()) {
    resetPlayer(false);
    return;
  }

  if (player.y < -player.height || player.y > world.height + player.height) {
    resetPlayer(false);
  }

  collectOrbs();
  const playerBottom = player.y + player.height;
  if (
    guardian.stageIndex === guardianStages.length &&
    colorGates.every((gate) => gate.unlocked) &&
    hasVisitedCeiling &&
    hasReturnedToFloor &&
    player.gravity > 0 &&
    playerCenterX > portal.x &&
    playerCenterX < portal.x + portal.width &&
    playerBottom > portal.y &&
    player.y < portal.y + portal.height
  ) {
    finishGame(true);
  }

  updateHud();
}

function roundedRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawBackground(time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, world.height);
  gradient.addColorStop(0, "#152943");
  gradient.addColorStop(0.62, "#1b3a55");
  gradient.addColorStop(1, "#23475b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, world.width, world.height);

  ctx.fillStyle = "rgba(167, 205, 229, 0.035)";
  for (let x = -80; x < world.width + 80; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, world.floorY);
    ctx.lineTo(x + 180, 0);
    ctx.lineTo(x + 260, 0);
    ctx.lineTo(x + 80, world.floorY);
    ctx.fill();
  }

  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "#a9cce0";
  ctx.beginPath();
  ctx.arc(790, 112, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#112638";
  for (const surface of floorSurfaces) {
    ctx.fillRect(surface.x, surface.y, surface.width, world.height - surface.y);
    ctx.fillStyle = "#31596a";
    ctx.fillRect(surface.x, surface.y, surface.width, 5);
    ctx.fillStyle = "#112638";
  }
  drawFloorGaps();

  ctx.fillStyle = "#132b42";
  ctx.fillRect(0, 0, world.width, world.ceilingY);
  drawColorZones();
  ctx.fillStyle = "#547a8d";
  ctx.fillRect(0, world.ceilingY, world.width, 5);

  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let x = 35; x < world.width; x += 70) {
    for (const surface of floorSurfaces) {
      if (x >= surface.x && x < surface.x + surface.width) {
        ctx.fillRect(x, surface.y + 5, 1, world.height - surface.y);
      }
    }
    ctx.fillRect(x, 0, 1, world.ceilingY);
  }

  drawMazeWalls();
  drawColorGates();
  drawGuardian(time);
  drawMazePlatforms();
  drawRotatingPlatforms();
  drawMovingPlatforms(time);
  drawDangerZones(time);
  drawLasers(time);
  drawMovingHazards(time);
  drawPortal(time);
  drawOrbs(time);
  drawPlayer(time);
}

function drawMazeWalls() {
  for (const wall of mazeWalls) {
    ctx.fillStyle = "#10283b";
    ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
    ctx.fillStyle = "#426779";
    ctx.fillRect(wall.x, wall.y, 3, wall.height);
    ctx.fillStyle = "rgba(117, 217, 197, 0.5)";
    ctx.fillRect(
      wall.x,
      wall.passageGravity < 0 ? wall.y - 3 : wall.y + wall.height,
      wall.width,
      3
    );
    ctx.fillStyle = "rgba(186, 212, 229, 0.12)";
    for (let y = wall.y + 14; y < wall.y + wall.height; y += 24) {
      ctx.fillRect(wall.x + 7, y, wall.width - 11, 2);
    }
  }
}

function drawColorGates() {
  for (const gate of colorGates) {
    const color = colorPalette[gate.color].hex;
    const centerY = gate.y + gate.height / 2;
    ctx.save();

    if (gate.unlocked) {
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = color;
      ctx.fillRect(gate.x, gate.y, gate.width, 22);
      ctx.fillRect(gate.x, gate.y + gate.height - 22, gate.width, 22);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#b9f1e4";
      ctx.font = "700 9px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("OPEN", gate.x + gate.width / 2, centerY);
    } else {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = color;
      ctx.fillRect(gate.x, gate.y, gate.width, gate.height);
      ctx.globalAlpha = 1;
      ctx.setLineDash([12, 9]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(gate.x + 1, gate.y, gate.width - 2, gate.height);
      ctx.setLineDash([]);

      ctx.fillStyle = "#132b42";
      roundedRect(gate.x - 35, centerY - 18, 84, 36, 7);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      roundedRect(gate.x - 35, centerY - 18, 84, 36, 7);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "700 9px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${colorPalette[gate.color].label.toUpperCase()} LOCK`, gate.x + 7, centerY);
    }

    ctx.restore();
  }
}

function drawGuardian(time) {
  const stage = guardianStages[guardian.stageIndex];
  const centerY = guardian.y + guardian.height / 2;
  const color = stage ? colorPalette[stage.color].hex : "#75d9c5";

  ctx.save();
  if (stage) {
    ctx.globalAlpha = 0.24 + Math.sin(time * 0.012) * 0.06;
    ctx.fillStyle = color;
    ctx.fillRect(guardian.x, guardian.y, guardian.width, guardian.height);
    ctx.globalAlpha = 1;
    ctx.setLineDash([12, 9]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(guardian.x + 1, guardian.y, guardian.width - 2, guardian.height);
    ctx.setLineDash([]);

    ctx.fillStyle = "#132b42";
    roundedRect(guardian.x - 49, 194, 112, 52, 8);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    roundedRect(guardian.x - 49, 194, 112, 52, 8);
    ctx.stroke();
    ctx.fillStyle = "#e7f2f7";
    ctx.font = "700 9px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`GUARDIAN ${guardian.stageIndex + 1}/${guardianStages.length}`, guardian.x + 7, 210);
    ctx.fillStyle = color;
    ctx.fillText(
      `${colorPalette[stage.color].label.toUpperCase()} · ${stage.gravity < 0 ? "CEILING" : "FLOOR"}`,
      guardian.x + 7,
      230
    );
  } else {
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = color;
    ctx.fillRect(guardian.x, guardian.y, guardian.width, 22);
    ctx.fillRect(guardian.x, guardian.y + guardian.height - 22, guardian.width, 22);
    ctx.fillStyle = "#b9f1e4";
    ctx.font = "700 9px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("EXIT OPEN", guardian.x + 7, centerY);
  }
  ctx.restore();
}

function drawMazePlatforms() {
  for (const platform of mazePlatforms) {
    const color = platform.attachment === "ceiling" ? "#f0b968" : "#75d9c5";
    ctx.fillStyle = "#18364a";
    roundedRect(platform.x, platform.y, platform.width, platform.height, 5);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    roundedRect(platform.x, platform.y, platform.width, platform.height, 5);
    ctx.stroke();
  }
}

function drawFloorGaps() {
  for (let index = 0; index < floorSurfaces.length - 1; index += 1) {
    const start = floorSurfaces[index].x + floorSurfaces[index].width;
    const end = floorSurfaces[index + 1].x;
    if (end <= start) continue;

    const gradient = ctx.createLinearGradient(0, world.floorY, 0, world.height);
    gradient.addColorStop(0, "rgba(5, 12, 23, 0.2)");
    gradient.addColorStop(1, "rgba(5, 12, 23, 0.88)");
    ctx.fillStyle = gradient;
    ctx.fillRect(start, world.floorY, end - start, world.height - world.floorY);
    ctx.strokeStyle = "rgba(117, 217, 197, 0.38)";
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.moveTo(start, world.floorY + 12);
    ctx.lineTo(start, world.height);
    ctx.moveTo(end, world.floorY + 12);
    ctx.lineTo(end, world.height);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawRotatingPlatforms() {
  for (const platform of rotatingPlatforms) {
    ctx.save();
    ctx.translate(platform.centerX, platform.centerY);
    ctx.rotate(platform.angle);
    ctx.shadowColor = "#b89cff";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#23314c";
    roundedRect(-platform.length / 2, -platform.thickness / 2, platform.length, platform.thickness, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#b89cff";
    ctx.lineWidth = 2;
    roundedRect(-platform.length / 2, -platform.thickness / 2, platform.length, platform.thickness, 6);
    ctx.stroke();
    ctx.fillStyle = "#d7c8ff";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawOrbs(time) {
  for (const orb of orbs) {
    if (orb.collected) continue;

    const color = colorPalette[orb.color].hex;
    const pulse = 2 + Math.sin(time * 0.006 + orb.x) * 2;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 18 + pulse;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius + pulse * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
    ctx.beginPath();
    ctx.arc(orb.x - 3, orb.y - 3, orb.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawColorZones() {
  ctx.save();
  ctx.globalAlpha = 0.045;
  ctx.fillStyle = colorPalette[activeColor].hex;
  ctx.fillRect(0, world.ceilingY, world.width, world.floorY - world.ceilingY);
  ctx.restore();
}

function drawMovingPlatforms(time) {
  for (const platform of movingPlatforms) {
    if (platform.disappeared) continue;
    const color = platform.id === "bridge" ? "#75d9c5" : "#f0b968";
    const timeRatio = platform.activated ? platform.timeLeft / platform.duration : 1;
    const warningFlash = platform.activated && platform.timeLeft < 1
      ? 0.6 + Math.sin(time * 0.035) * 0.4
      : 1;
    ctx.save();
    ctx.strokeStyle = "rgba(186, 212, 229, 0.18)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    if (platform.axis === "horizontal") {
      ctx.moveTo(platform.minX + platform.width / 2, platform.y + platform.height / 2);
      ctx.lineTo(platform.maxX + platform.width / 2, platform.y + platform.height / 2);
    } else {
      const centerX = platform.x + platform.width / 2;
      ctx.moveTo(centerX, platform.minY + platform.height / 2);
      ctx.lineTo(centerX, platform.maxY + platform.height / 2);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = Math.max(0.25, timeRatio) * warningFlash;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#18364a";
    roundedRect(platform.x, platform.y, platform.width, platform.height, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    roundedRect(platform.x, platform.y, platform.width, platform.height, 6);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(platform.x + 10, platform.y + 5, platform.width - 20, 2);
    ctx.restore();
  }
}

function drawDangerZones(time) {
  for (const zone of dangerZones) {
    const active = isPulsingHazardActive(zone);
    const pulse = active ? 0.78 + Math.sin(time * 0.014) * 0.12 : 1;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = active ? "rgba(255, 75, 91, 0.32)" : "rgba(117, 217, 197, 0.12)";
    ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
    ctx.strokeStyle = active ? "#ff5364" : "#75d9c5";
    ctx.lineWidth = 2;
    ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
    ctx.font = "700 8px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = active ? "#ffe1e4" : "#b9f1e4";
    ctx.fillText(active ? "DANGER" : "SAFE", zone.x + zone.width / 2, zone.y + zone.height / 2);
    ctx.restore();
  }
}

function drawLasers(time) {
  for (const laser of lasers) {
    const active = isPulsingHazardActive(laser);
    const horizontal = laser.width >= laser.height;
    const startX = horizontal ? laser.x : laser.x + laser.width / 2;
    const startY = horizontal ? laser.y + laser.height / 2 : laser.y;
    const endX = horizontal ? laser.x + laser.width : startX;
    const endY = horizontal ? startY : laser.y + laser.height;

    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = active ? "#ff304f" : "rgba(255, 104, 124, 0.32)";
    ctx.lineWidth = active ? 5 : 2;
    ctx.shadowColor = "#ff304f";
    ctx.shadowBlur = active ? 18 + Math.sin(time * 0.02) * 4 : 0;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    if (active) {
      ctx.strokeStyle = "#fff1f2";
      ctx.lineWidth = 1;
      ctx.shadowBlur = 0;
      ctx.stroke();
    }

    ctx.shadowBlur = active ? 12 : 0;
    ctx.fillStyle = active ? "#ff5364" : "#79515c";
    for (const point of [[startX, startY], [endX, endY]]) {
      ctx.beginPath();
      ctx.arc(point[0], point[1], 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawMovingHazards(time) {
  for (const hazard of movingHazards) {
    ctx.save();
    ctx.translate(hazard.x + hazard.width / 2, hazard.y + hazard.height / 2);
    ctx.rotate(Math.sin(time * 0.004 + hazard.phase) * 0.22);
    ctx.shadowColor = "#ff5364";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#ff5364";
    ctx.beginPath();
    ctx.moveTo(0, -hazard.height / 2);
    ctx.lineTo(hazard.width * 0.22, -hazard.height * 0.2);
    ctx.lineTo(hazard.width / 2, 0);
    ctx.lineTo(hazard.width * 0.22, hazard.height * 0.2);
    ctx.lineTo(0, hazard.height / 2);
    ctx.lineTo(-hazard.width * 0.22, hazard.height * 0.2);
    ctx.lineTo(-hazard.width / 2, 0);
    ctx.lineTo(-hazard.width * 0.22, -hazard.height * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff1f2";
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPortal(time) {
  const pulse = 3 + Math.sin(time * 0.004) * 2;

  ctx.save();
  ctx.shadowColor = "rgba(113, 224, 201, 0.72)";
  ctx.shadowBlur = 24 + pulse;
  ctx.strokeStyle = "#78dac5";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(
    portal.x + portal.width / 2,
    portal.y + portal.height / 2,
    portal.width / 2,
    portal.height / 2,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();

  ctx.shadowBlur = 10;
  ctx.fillStyle = "rgba(91, 207, 184, 0.12)";
  ctx.beginPath();
  ctx.ellipse(
    portal.x + portal.width / 2,
    portal.y + portal.height / 2,
    portal.width / 2 - 8,
    portal.height / 2 - 8,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "rgba(223, 249, 242, 0.58)";
  ctx.beginPath();
  ctx.arc(portal.x + 20, portal.y + 35, 2, 0, Math.PI * 2);
  ctx.arc(portal.x + 47, portal.y + 72, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(time) {
  const bob = player.grounded ? Math.sin(time * 0.012) * (Math.abs(player.vx) > 0 ? 1 : 0.35) : 0;
  const x = player.x;
  const y = player.y + bob;

  ctx.save();
  ctx.translate(x + player.width / 2, y);
  ctx.scale(player.facing, 1);
  ctx.translate(-player.width / 2, 0);

  ctx.fillStyle = "rgba(2, 10, 18, 0.22)";
  ctx.beginPath();
  ctx.ellipse(player.width / 2, player.height + 5 - bob, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#dceaf2";
  roundedRect(5, 1, 28, 23, 11);
  ctx.fill();

  ctx.fillStyle = "#9db5c5";
  roundedRect(9, 9, 20, 12, 5);
  ctx.fill();

  ctx.fillStyle = "#182c3d";
  ctx.beginPath();
  ctx.arc(20, 12, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colorPalette[player.color].hex;
  ctx.beginPath();
  ctx.arc(23, 11, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#b4d0dc";
  roundedRect(8, 24, 22, 19, 8);
  ctx.fill();
  ctx.fillStyle = colorPalette[player.color].hex;
  roundedRect(16, 29, 6, 6, 2);
  ctx.fill();

  ctx.fillStyle = "#6e98a6";
  roundedRect(11, 39, 6, 13, 3);
  ctx.fill();
  roundedRect(21, 39, 6, 13, 3);
  ctx.fill();

  ctx.restore();
}

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 1 / 20);
  lastTime = now;
  update(dt);
  drawBackground(now);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
