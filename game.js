const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const intro = document.getElementById("intro");
const complete = document.getElementById("complete");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const objectiveText = document.getElementById("objectiveText");

const world = {
  width: 960,
  height: 540,
  floorY: 430,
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
};

const portal = {
  x: 835,
  y: 318,
  width: 64,
  height: 112,
};

const keys = new Set();
let started = false;
let finished = false;
let lastTime = performance.now();

function resetPlayer() {
  player.x = 110;
  player.y = world.floorY - player.height;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.facing = 1;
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
  objectiveText.textContent = "Reach the portal";
  resetPlayer();
  started = true;
  lastTime = performance.now();
});

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyD", "KeyW", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (!started && (event.code === "Enter" || event.code === "Space")) {
    startGame();
  }
  keys.add(event.code);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

function jump() {
  if (player.grounded) {
    player.vy = -player.jumpSpeed;
    player.grounded = false;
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

  player.vy += 1500 * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  player.x = Math.max(24, Math.min(world.width - player.width - 24, player.x));

  if (player.y + player.height >= world.floorY) {
    player.y = world.floorY - player.height;
    player.vy = 0;
    player.grounded = true;
  }

  const playerCenterX = player.x + player.width / 2;
  const playerBottom = player.y + player.height;
  if (
    playerCenterX > portal.x &&
    playerCenterX < portal.x + portal.width &&
    playerBottom > portal.y &&
    player.y < portal.y + portal.height
  ) {
    finished = true;
    complete.hidden = false;
    objectiveText.textContent = "Portal reached";
  }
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
  ctx.fillRect(0, world.floorY, world.width, world.height - world.floorY);

  ctx.fillStyle = "#31596a";
  ctx.fillRect(0, world.floorY, world.width, 5);

  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let x = 35; x < world.width; x += 70) {
    ctx.fillRect(x, world.floorY + 5, 1, world.height - world.floorY);
  }

  drawPortal(time);
  drawPlayer(time);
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

  ctx.fillStyle = "#75b9bd";
  ctx.beginPath();
  ctx.arc(23, 11, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#b4d0dc";
  roundedRect(8, 24, 22, 19, 8);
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
