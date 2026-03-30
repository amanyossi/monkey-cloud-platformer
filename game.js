const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800;
canvas.height = 400;
// Game constants
const monkeySize = 40;
const gravity = 0.6;
let monkeyX = 100;
let monkeyY = 200;
let monkeyVY = 0;
const jumpStrength = -14;
const moveSpeed = 5;

const levels = {
  1: {
    targetScore: 40,
    platforms: [
      { x: 0, y: 380, width: 600, height: 20 },
      { x: 700, y: 380, width: 500, height: 20 },
      { x: 1300, y: 380, width: 800, height: 20 },
      { x: 200, y: 280, width: 150, height: 20 },
      { x: 450, y: 200, width: 150, height: 20 },
      { x: 800, y: 250, width: 200, height: 20 }
    ],
    bananas: [
      { x: 300, y: 240, collected: false },
      { x: 500, y: 160, collected: false },
      { x: 850, y: 210, collected: false },
      { x: 1200, y: 340, collected: false },
      { x: 1400, y: 140, collected: false }
    ],
    enemies: [
      { x: 650, y: 340, width: 40, height: 40, vx: 1.2, minX: 600, maxX: 900 },
      { x: 1050, y: 220, width: 40, height: 40, vx: 0.9, minX: 1000, maxX: 1300 },
      { x: 1550, y: 340, width: 40, height: 40, vx: 1.1, minX: 1500, maxX: 1800 }
    ]
  },
  2: {
    targetScore: 100,
    platforms: [
      { x: 0, y: 380, width: 800, height: 20 },
      { x: 900, y: 330, width: 200, height: 20 },
      { x: 1200, y: 280, width: 200, height: 20 },
      { x: 1600, y: 220, width: 300, height: 20 }
    ],
    bananas: [
      { x: 250, y: 240, collected: false },
      { x: 950, y: 290, collected: false },
      { x: 1250, y: 230, collected: false },
      { x: 1700, y: 180, collected: false }
    ],
    enemies: [
      { x: 700, y: 340, width: 40, height: 40, vx: 1.5, minX: 650, maxX: 950 },
      { x: 1350, y: 260, width: 40, height: 40, vx: 1.0, minX: 1300, maxX: 1500 }
    ]
  }
};

let currentLevel = 1;

function loadLevel(levelNumber) {
  const level = levels[levelNumber];
  if (!level) {
    alert('No more levels! You win!');
    resetGame();
    return;
  }

  currentLevel = levelNumber;

  // Load level-specific world objects
  platforms = level.platforms.map(p => ({ ...p }));
  bananas = level.bananas.map(b => ({ ...b }));
  enemies = level.enemies.map(e => ({ ...e }));

  // Reset player & camera
  monkeyX = 100;
  monkeyY = 200;
  monkeyVY = 0;
  scrollOffset = 0;

  // Reset timing to avoid large delta on level load
  lastTime = 0;

  // Reset invincibility state
  isInvincible = false;
  invincibleTimer = 0;
}

// ניקוד ומצלמה
let score = 0;
let scrollOffset = 0;
let gameOver = false;

// מצב פגיעות
let isInvincible = false;
let invincibleTimer = 0;

// מקשים
const keys = { left: false, right: false, space: false };
let lastTime = 0;

// פלטפורמות
let platforms = [];

// בננות
let bananas = [];

// אויבים נעים
let enemies = [];

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft') keys.left = true;
  if (e.code === 'ArrowRight') keys.right = true;
  if (e.code === 'Space') { keys.space = true; e.preventDefault(); }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft') keys.left = false;
  if (e.code === 'ArrowRight') keys.right = false;
  if (e.code === 'Space') keys.space = false;
});

function resetGame() {
  monkeyX = 100;
  monkeyY = 200;
  monkeyVY = 0;
  scrollOffset = 0;

  // Reset global score
  score = 0;

  bananas.forEach(b => b.collected = false);

  // Stop movement input
  keys.left = keys.right = keys.space = false;

  // Reset timing so delta doesn't spike after a reset
  lastTime = 0;

  // Prevent immediate re-trigger of collision after reset
  isInvincible = true;
  invincibleTimer = 1000;
}

function checkPlatformCollision(px, py, plat) {
  const worldX = px + scrollOffset;
  return (worldX < plat.x + plat.width && worldX + monkeySize > plat.x &&
          py + monkeySize > plat.y && py + monkeySize < plat.y + plat.height + 10 &&
          monkeyVY >= 0);
}

function updateEnemies(delta) {
  enemies.forEach(e => {
    e.x += e.vx * (delta / 16);
    if (e.x < e.minX || e.x > e.maxX) {
      e.vx *= -1;
      e.x = Math.max(e.minX, Math.min(e.maxX, e.x));
    }
  });
}

function checkEnemyCollision(worldX, worldY) {
  if (isInvincible) return false;

  for (let e of enemies) {
    if (worldX < e.x + e.width && worldX + monkeySize > e.x &&
        worldY < e.y + e.height && worldY + monkeySize > e.y) {

      // Level 2 failure condition: reset to level 1 with zero score
      if (currentLevel === 2 && score < 80) {
        score = 0;
        loadLevel(1);
        return true;
      }

      score = Math.max(0, score - 10);
      if (score === 0) {
        resetGame();
      } else {
        isInvincible = true;
        invincibleTimer = 1000;
      }

      return true;
    }
  }

  return false;
}

function gameLoop(timestamp = 0) {
  const delta = lastTime ? timestamp - lastTime : 0;
  lastTime = timestamp;

  // נקה את הקנבס בתחילת הלולאה
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // עדכון פיזיקה
  monkeyVY += gravity;
  monkeyY += monkeyVY;
  let isGrounded = false;

  // בדיקת התנגשות עם פלטפורמה
  for (let plat of platforms) {
    if (checkPlatformCollision(monkeyX, monkeyY, plat)) {
      monkeyY = plat.y - monkeySize;
      monkeyVY = 0;
      isGrounded = true;
      break;
    }
  }

  // איסוף בננות
  const worldX = monkeyX + scrollOffset;
  bananas.forEach(b => {
    if (!b.collected && worldX < b.x + 30 && worldX + monkeySize > b.x &&
        monkeyY < b.y + 30 && monkeyY + monkeySize > b.y) {
      b.collected = true;
      score += 10;

      // Victory condition (stops the game)
      if (score >= 80) {
        alert('Victory!');
        const name = prompt('Enter your name:');
        if (name) {
          saveScoreToDB(name, score, currentLevel).then(() => fetchHighScores());
        }
        gameOver = true;
        return;
      }

      // Level progression
      if (score >= (levels[currentLevel]?.targetScore ?? Infinity)) {
        loadLevel(currentLevel + 1);
      }
    }
  });

  if (gameOver) return;

  // עדכון מצב פגיעות
  if (isInvincible) {
    invincibleTimer -= delta;
    if (invincibleTimer <= 0) {
      isInvincible = false;
      invincibleTimer = 0;
    }
  }

  // עדכון אויבים
  updateEnemies(delta);

  // בדיקת התנגשות עם אויבים
  checkEnemyCollision(worldX, monkeyY);

  // תנועה ומצלמה
  if (keys.right && monkeyX < 400) monkeyX += moveSpeed;
  else if (keys.left && (monkeyX > 50 || scrollOffset > 0)) {
    if (monkeyX > 100) monkeyX -= moveSpeed;
    else if (scrollOffset > 0) scrollOffset -= moveSpeed;
  } else if (keys.right) {
    scrollOffset += moveSpeed;
  }

  if (keys.space && isGrounded) monkeyVY = jumpStrength;

  // בדיקת נפילה
  if (monkeyY > canvas.height) {
    if (currentLevel === 2 && score < 80) {
      score = 0;
      loadLevel(1);
      return;
    }

    alert('Game Over');
    const name = prompt('Enter your name to save your score:');
    if (name) {
      saveScoreToDB(name, score, currentLevel).then(() => fetchHighScores());
    }
    resetGame();
    return;
  }

  // ציור
  ctx.save();
  ctx.translate(-scrollOffset, 0);

  // פלטפורמות
  ctx.fillStyle = '#654321';
  platforms.forEach(p => ctx.fillRect(p.x, p.y, p.width, p.height));

  // בננות
  ctx.fillStyle = 'yellow';
  bananas.forEach(b => {
    if (!b.collected) {
      ctx.beginPath();
      ctx.arc(b.x + 15, b.y + 15, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // אויבים
  ctx.fillStyle = 'red';
  enemies.forEach(e => ctx.fillRect(e.x, e.y, e.width, e.height));

  // הקוף (מלבן חום)
  ctx.fillStyle = '#8B4513';
  ctx.fillRect(monkeyX + scrollOffset, monkeyY, monkeySize, monkeySize);

  ctx.restore();

  // תצוגת ניקוד (HUD)
  ctx.fillStyle = 'black';
  ctx.font = 'bold 22px Arial';
  ctx.fillText('Score: ' + score, 20, 40);

  if (!gameOver) {
    requestAnimationFrame(gameLoop);
  }
}

async function fetchHighScores() {
  try {
    const response = await fetch('http://localhost:3000/api/scores');
    const scores = await response.json();
    const uiLayer = document.getElementById('ui-layer');
    uiLayer.innerHTML = '<h2>Top Scores</h2>' + scores.map(s => `<p>${s.player_name}: ${s.score} (Level ${s.level_reached})</p>`).join('');
  } catch (err) {
    console.error('Error fetching scores:', err);
  }
}

async function saveScoreToDB(playerName, finalScore, finalLevel) {
  try {
    const response = await fetch('http://localhost:3000/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: playerName, score: finalScore, level: finalLevel })
    });
    const result = await response.json();
    console.log(result.message);
  } catch (err) {
    console.error('Error saving score:', err);
  }
}

function resetGame() {
  monkeyX = 100;
  monkeyY = 200;
  monkeyVY = 0;
  scrollOffset = 0;

  // Reset global score
  score = 0;

  bananas.forEach(b => b.collected = false);

  // Stop movement input
  keys.left = keys.right = keys.space = false;

  // Reset timing so delta doesn't spike after a reset
  lastTime = 0;

  // Prevent immediate re-trigger of collision after reset
  isInvincible = true;
  invincibleTimer = 1000;
}

score = 0;
loadLevel(1);
fetchHighScores();
gameLoop();
