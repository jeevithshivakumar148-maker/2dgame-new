const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const intro = document.getElementById("intro");
const complete = document.getElementById("complete");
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

const world = {
  width: 960,
  height: 540,
  floorY: 430,
  ceilingY: 68,
  gapStart: 390,
  gapEnd: 650,
  firstColorChangeX: 300,
  secondColorChangeX: 560,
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
};

const portal = {
  x: 835,
  y: 318,
  width: 64,
  height: 112,
};

const orbSpawns = [
  { x: 340, y: world.floorY - player.height / 2, radius: 14, color: "amber" },
  { x: 610, y: world.ceilingY + player.height / 2, radius: 14, color: "cyan" },
];

const keys = new Set();
let orbs = [];
let activeColor = "cyan";
let started = false;
let finished = false;
let hasVisitedCeiling = false;
let hasReturnedToFloor = false;
let lastTime = performance.now();

function resetPlayer() {
  player.x = 110;
  player.y = world.floorY - player.height;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.facing = 1;
  player.gravity = 1;
  player.color = "cyan";
  orbs = orbSpawns.map((orb) => ({ ...orb, collected: false }));
  activeColor = getActiveColor(player.x + player.width / 2);
  hasVisitedCeiling = false;
  hasReturnedToFloor = false;
  updateHud();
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
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyD", "KeyW", "KeyG", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (!started && (event.code === "Enter" || event.code === "Space")) {
    startGame();
  }
  if (event.repeat || !started || finished) return;
  updateActiveColor();
  if (event.code === "KeyG") {
    switchGravity();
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
  }
}

function updateHud() {
  const matches = player.color === activeColor;
  const collectedOrbs = orbs.filter((orb) => orb.collected).length;
  playerSwatch.className = `color-swatch ${player.color}`;
  playerColorText.textContent = player.color === "cyan" ? "Cyan" : "Amber";
  activeSwatch.className = `color-swatch ${activeColor}`;
  activeColorText.textContent = activeColor === "cyan" ? "Cyan" : "Amber";
  matchText.textContent = matches ? "Colors match" : "Colors don't match";
  matchText.classList.toggle("mismatch", !matches);
  gravityStatus.textContent = `Gravity: ${player.gravity < 0 ? "Ceiling" : "Floor"} (G)`;
  orbStatus.textContent = `Orbs: ${collectedOrbs}/${orbSpawns.length}`;

  if (!matches) {
    if (hasVisitedCeiling) {
      objectiveText.textContent = `Collect the ${activeColor} orb to match`;
    } else if (activeColor === "amber") {
      objectiveText.textContent = "Collect the Amber orb to match";
    } else {
      objectiveText.textContent = "Continue into the Amber zone";
    }
  } else if (hasReturnedToFloor) {
    objectiveText.textContent = "Reach the portal";
  } else if (hasVisitedCeiling) {
    objectiveText.textContent = "Cross the ceiling, then return to the floor";
  } else if (orbs.some((orb) => !orb.collected && orb.color === "amber")) {
    objectiveText.textContent = "Collect the Amber orb, then cross the gap";
  } else {
    objectiveText.textContent = "Cross the gap using the ceiling";
  }
}

function getActiveColor(x) {
  if (x < world.firstColorChangeX || x >= world.secondColorChangeX) return "cyan";
  return "amber";
}

function updateActiveColor() {
  const nextColor = getActiveColor(player.x + player.width / 2);
  if (nextColor !== activeColor) {
    activeColor = nextColor;
    updateHud();
  }
}

function switchGravity() {
  if (player.color !== activeColor) return;
  player.gravity *= -1;
  player.grounded = false;
  updateHud();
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
    updateHud();
  }
}

function update(dt) {
  if (!started || finished) return;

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

  player.vy += player.gravity * 1500 * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  player.x = Math.max(24, Math.min(world.width - player.width - 24, player.x));

  updateActiveColor();
  const playerCenterX = player.x + player.width / 2;
  const onFloor = playerCenterX < world.gapStart || playerCenterX > world.gapEnd;
  player.grounded = false;
  if (player.gravity > 0 && onFloor && player.y + player.height >= world.floorY && player.vy >= 0) {
    player.y = world.floorY - player.height;
    player.vy = 0;
    player.grounded = true;
    if (hasVisitedCeiling) hasReturnedToFloor = true;
  } else if (player.gravity < 0 && player.y <= world.ceilingY && player.vy <= 0) {
    player.y = world.ceilingY;
    player.vy = 0;
    player.grounded = true;
    hasVisitedCeiling = true;
  }

  if (player.y > world.height + player.height) {
    resetPlayer();
  }

  collectOrbs();
  const playerBottom = player.y + player.height;
  if (
    hasVisitedCeiling &&
    hasReturnedToFloor &&
    player.gravity > 0 &&
    playerCenterX > portal.x &&
    playerCenterX < portal.x + portal.width &&
    playerBottom > portal.y &&
    player.y < portal.y + portal.height
  ) {
    finished = true;
    complete.hidden = false;
    objectiveText.textContent = "Portal reached";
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
  ctx.fillRect(0, world.floorY, world.gapStart, world.height - world.floorY);
  ctx.fillRect(world.gapEnd, world.floorY, world.width - world.gapEnd, world.height - world.floorY);

  ctx.fillStyle = "#31596a";
  ctx.fillRect(0, world.floorY, world.gapStart, 5);
  ctx.fillRect(world.gapEnd, world.floorY, world.width - world.gapEnd, 5);

  ctx.fillStyle = "#132b42";
  ctx.fillRect(0, 0, world.width, world.ceilingY);
  drawColorZones();
  ctx.fillStyle = "#547a8d";
  ctx.fillRect(0, world.ceilingY, world.width, 5);
  ctx.fillStyle = "rgba(117, 217, 197, 0.12)";
  ctx.fillRect(world.gapStart, world.ceilingY + 5, world.gapEnd - world.gapStart, 5);

  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let x = 35; x < world.width; x += 70) {
    if (x < world.gapStart || x > world.gapEnd) {
      ctx.fillRect(x, world.floorY + 5, 1, world.height - world.floorY);
    }
    ctx.fillRect(x, 0, 1, world.ceilingY);
  }

  drawPit();
  drawPortal(time);
  drawOrbs(time);
  drawPlayer(time);
}

function drawOrbs(time) {
  for (const orb of orbs) {
    if (orb.collected) continue;

    const color = orb.color === "cyan" ? "#75d9c5" : "#f0b968";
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
  const zones = [
    { start: 0, end: world.firstColorChangeX, color: "rgba(117, 217, 197, 0.035)" },
    { start: world.firstColorChangeX, end: world.secondColorChangeX, color: "rgba(240, 185, 104, 0.055)" },
    { start: world.secondColorChangeX, end: world.width, color: "rgba(117, 217, 197, 0.035)" },
  ];

  for (const zone of zones) {
    ctx.fillStyle = zone.color;
    ctx.fillRect(zone.start, world.ceilingY, zone.end - zone.start, world.floorY - world.ceilingY);
  }

  ctx.save();
  ctx.setLineDash([6, 12]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(240, 185, 104, 0.42)";
  ctx.beginPath();
  ctx.moveTo(world.firstColorChangeX, world.ceilingY + 10);
  ctx.lineTo(world.firstColorChangeX, world.floorY - 8);
  ctx.stroke();
  ctx.strokeStyle = "rgba(117, 217, 197, 0.42)";
  ctx.beginPath();
  ctx.moveTo(world.secondColorChangeX, world.ceilingY + 10);
  ctx.lineTo(world.secondColorChangeX, world.floorY - 8);
  ctx.stroke();
  ctx.restore();
}

function drawPit() {
  const gradient = ctx.createLinearGradient(0, world.floorY, 0, world.height);
  gradient.addColorStop(0, "rgba(5, 12, 23, 0.18)");
  gradient.addColorStop(1, "rgba(5, 12, 23, 0.82)");
  ctx.fillStyle = gradient;
  ctx.fillRect(world.gapStart, world.floorY, world.gapEnd - world.gapStart, world.height - world.floorY);
  ctx.strokeStyle = "rgba(117, 217, 197, 0.38)";
  ctx.setLineDash([5, 8]);
  ctx.beginPath();
  ctx.moveTo(world.gapStart, world.floorY + 18);
  ctx.lineTo(world.gapStart, world.height);
  ctx.moveTo(world.gapEnd, world.floorY + 18);
  ctx.lineTo(world.gapEnd, world.height);
  ctx.stroke();
  ctx.setLineDash([]);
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

  ctx.fillStyle = player.color === "cyan" ? "#75d9c5" : "#f0b968";
  ctx.beginPath();
  ctx.arc(23, 11, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#b4d0dc";
  roundedRect(8, 24, 22, 19, 8);
  ctx.fill();
  ctx.fillStyle = player.color === "cyan" ? "#75d9c5" : "#f0b968";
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
