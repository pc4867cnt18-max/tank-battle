// 坦克大战游戏
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 游戏状态
let gameRunning = false;
let score = 0;
let level = 1;
let playerHealth = 3;

// 玩家坦克
const player = {
    x: canvas.width / 2 - 20,
    y: canvas.height - 80,
    width: 40,
    height: 50,
    speed: 5,
    color: '#00ff88',
    direction: 'up',
    bullets: []
};

// 敌人坦克
let enemies = [];
let enemyBullets = [];
let enemySpawnRate = 2000;
let lastEnemySpawn = 0;

// 障碍物
let walls = [];

// 键盘状态
const keys = {};

// 初始化障碍物
function initWalls() {
    walls = [];
    const wallCount = 10 + level * 2;
    for (let i = 0; i < wallCount; i++) {
        walls.push({
            x: Math.random() * (canvas.width - 60) + 30,
            y: Math.random() * (canvas.height - 200) + 50,
            width: 40 + Math.random() * 60,
            height: 30 + Math.random() * 40,
            color: '#4444aa'
        });
    }
}

// 生成敌人
function spawnEnemy() {
    const side = Math.floor(Math.random() * 3); // 0: 上, 1: 左, 2: 右
    let x, y, direction;

    switch(side) {
        case 0: // 从上方
            x = Math.random() * (canvas.width - 40);
            y = -50;
            direction = 'down';
            break;
        case 1: // 从左侧
            x = -50;
            y = Math.random() * (canvas.height / 2);
            direction = 'right';
            break;
        case 2: // 从右侧
            x = canvas.width + 10;
            y = Math.random() * (canvas.height / 2);
            direction = 'left';
            break;
    }

    enemies.push({
        x: x,
        y: y,
        width: 35,
        height: 40,
        speed: 1.5 + level * 0.3,
        color: '#ff4444',
        direction: direction,
        shootRate: 1500 + Math.random() * 1000,
        lastShot: Date.now(),
        changeDirTime: Date.now()
    });
}

// 绘制坦克
function drawTank(tank, isPlayer = false) {
    ctx.save();
    ctx.translate(tank.x + tank.width / 2, tank.y + tank.height / 2);

    // 根据方向旋转
    let rotation = 0;
    switch(tank.direction) {
        case 'up': rotation = 0; break;
        case 'down': rotation = Math.PI; break;
        case 'left': rotation = -Math.PI / 2; break;
        case 'right': rotation = Math.PI / 2; break;
    }
    ctx.rotate(rotation);

    // 坦克身体
    ctx.fillStyle = tank.color;
    ctx.fillRect(-tank.width / 2, -tank.height / 2, tank.width, tank.height);

    // 履带
    ctx.fillStyle = isPlayer ? '#00aa55' : '#aa2222';
    ctx.fillRect(-tank.width / 2 - 4, -tank.height / 2, 8, tank.height);
    ctx.fillRect(tank.width / 2 - 4, -tank.height / 2, 8, tank.height);

    // 炮管
    ctx.fillStyle = '#333';
    ctx.fillRect(-3, -tank.height / 2 - 15, 6, 20);

    // 炮塔
    ctx.fillStyle = isPlayer ? '#00cc66' : '#cc3333';
    ctx.beginPath();
    ctx.arc(0, -5, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// 绘制子弹
function drawBullet(bullet) {
    ctx.fillStyle = bullet.isPlayer ? '#ffff00' : '#ff6600';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
    ctx.fill();

    // 发光效果
    ctx.shadowColor = bullet.isPlayer ? '#ffff00' : '#ff6600';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
}

// 绘制墙壁
function drawWalls() {
    walls.forEach(wall => {
        ctx.fillStyle = wall.color;
        ctx.fillRect(wall.x, wall.y, wall.width, wall.height);

        // 墙壁纹理
        ctx.strokeStyle = '#5555cc';
        ctx.lineWidth = 2;
        for (let i = 0; i < wall.width; i += 20) {
            ctx.beginPath();
            ctx.moveTo(wall.x + i, wall.y);
            ctx.lineTo(wall.x + i, wall.y + wall.height);
            ctx.stroke();
        }
    });
}

// 移动玩家
function movePlayer() {
    let newX = player.x;
    let newY = player.y;

    if (keys['w'] || keys['ArrowUp']) {
        newY -= player.speed;
        player.direction = 'up';
    }
    if (keys['s'] || keys['ArrowDown']) {
        newY += player.speed;
        player.direction = 'down';
    }
    if (keys['a'] || keys['ArrowLeft']) {
        newX -= player.speed;
        player.direction = 'left';
    }
    if (keys['d'] || keys['ArrowRight']) {
        newX += player.speed;
        player.direction = 'right';
    }

    // 边界检测
    if (newX >= 0 && newX <= canvas.width - player.width) {
        player.x = newX;
    }
    if (newY >= 0 && newY <= canvas.height - player.height) {
        player.y = newY;
    }
}

// 玩家射击
function playerShoot() {
    player.bullets.push({
        x: player.x + player.width / 2,
        y: player.y + player.height / 2,
        speed: 10,
        direction: player.direction,
        isPlayer: true
    });
}

// 移动敌人
function moveEnemies() {
    enemies.forEach(enemy => {
        let dx = 0, dy = 0;

        // 简单AI：追踪玩家
        const centerX = enemy.x + enemy.width / 2;
        const centerY = enemy.y + enemy.height / 2;
        const playerCenterX = player.x + player.width / 2;
        const playerCenterY = player.y + player.height / 2;

        // 更改方向
        if (Date.now() - enemy.changeDirTime > 2000) {
            enemy.changeDirTime = Date.now();
            if (Math.abs(playerCenterX - centerX) > Math.abs(playerCenterY - centerY)) {
                enemy.direction = playerCenterX > centerX ? 'right' : 'left';
            } else {
                enemy.direction = playerCenterY > centerY ? 'down' : 'up';
            }
        }

        switch(enemy.direction) {
            case 'up': dy = -enemy.speed; break;
            case 'down': dy = enemy.speed; break;
            case 'left': dx = -enemy.speed; break;
            case 'right': dx = enemy.speed; break;
        }

        // 检测墙壁碰撞
        let canMove = true;
        walls.forEach(wall => {
            if (checkCollision({ x: enemy.x + dx, y: enemy.y + dy, width: enemy.width, height: enemy.height }, wall)) {
                canMove = false;
            }
        });

        if (canMove) {
            enemy.x += dx;
            enemy.y += dy;
        } else {
            // 撞墙后随机改变方向
            const dirs = ['up', 'down', 'left', 'right'];
            enemy.direction = dirs[Math.floor(Math.random() * dirs.length)];
        }

        // 边界检测
        if (enemy.x < -100 || enemy.x > canvas.width + 50) {
            enemy.x = canvas.width / 2;
        }
        if (enemy.y < -100 || enemy.y > canvas.height + 50) {
            enemy.y = canvas.height / 2;
        }

        // 敌人射击
        if (Date.now() - enemy.lastShot > enemy.shootRate) {
            enemy.lastShot = Date.now();
            enemyBullets.push({
                x: centerX,
                y: centerY,
                speed: 5 + level * 0.5,
                direction: enemy.direction,
                isPlayer: false
            });
        }
    });
}

// 移动子弹
function moveBullets() {
    // 玩家子弹
    player.bullets = player.bullets.filter(bullet => {
        switch(bullet.direction) {
            case 'up': bullet.y -= bullet.speed; break;
            case 'down': bullet.y += bullet.speed; break;
            case 'left': bullet.x -= bullet.speed; break;
            case 'right': bullet.x += bullet.speed; break;
        }
        return bullet.x > 0 && bullet.x < canvas.width && bullet.y > 0 && bullet.y < canvas.height;
    });

    // 敌人子弹
    enemyBullets = enemyBullets.filter(bullet => {
        switch(bullet.direction) {
            case 'up': bullet.y -= bullet.speed; break;
            case 'down': bullet.y += bullet.speed; break;
            case 'left': bullet.x -= bullet.speed; break;
            case 'right': bullet.x += bullet.speed; break;
        }
        return bullet.x > 0 && bullet.x < canvas.width && bullet.y > 0 && bullet.y < canvas.height;
    });
}

// 碰撞检测
function checkCollision(a, b) {
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
}

// 检测子弹碰撞
function checkBulletCollisions() {
    // 玩家子弹击中敌人
    player.bullets = player.bullets.filter(bullet => {
        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i];
            if (bullet.x > enemy.x && bullet.x < enemy.x + enemy.width &&
                bullet.y > enemy.y && bullet.y < enemy.y + enemy.height) {
                enemies.splice(i, 1);
                score += 100;
                updateUI();
                return false;
            }
        }
        // 检测墙壁碰撞
        for (let wall of walls) {
            if (bullet.x > wall.x && bullet.x < wall.x + wall.width &&
                bullet.y > wall.y && bullet.y < wall.y + wall.height) {
                return false;
            }
        }
        return true;
    });

    // 敌人子弹击中玩家
    enemyBullets = enemyBullets.filter(bullet => {
        if (bullet.x > player.x && bullet.x < player.x + player.width &&
            bullet.y > player.y && bullet.y < player.y + player.height) {
            playerHealth--;
            updateUI();
            if (playerHealth <= 0) {
                gameOver();
            }
            return false;
        }
        // 检测墙壁碰撞
        for (let wall of walls) {
            if (bullet.x > wall.x && bullet.x < wall.x + wall.width &&
                bullet.y > wall.y && bullet.y < wall.y + wall.height) {
                return false;
            }
        }
        return true;
    });

    // 敌人撞击玩家
    enemies.forEach(enemy => {
        if (checkCollision(enemy, player)) {
            playerHealth--;
            updateUI();
            if (playerHealth <= 0) {
                gameOver();
            }
        }
    });
}

// 更新UI
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('playerHealth').textContent = playerHealth;
}

// 升级
function checkLevelUp() {
    if (score >= level * 500) {
        level++;
        enemySpawnRate = Math.max(500, 2000 - level * 200);
        initWalls();
        updateUI();
    }
}

// 游戏结束
function gameOver() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'block';
    document.getElementById('restartBtn').style.display = 'inline-block';
}

// 开始游戏
function startGame() {
    gameRunning = true;
    score = 0;
    level = 1;
    playerHealth = 3;
    player.x = canvas.width / 2 - 20;
    player.y = canvas.height - 80;
    player.bullets = [];
    enemies = [];
    enemyBullets = [];
    initWalls();
    updateUI();
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('startBtn').style.display = 'none';
    gameLoop();
}

// 游戏主循环
function gameLoop() {
    if (!gameRunning) return;

    // 清空画布
    ctx.fillStyle = '#0a0a15';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制网格背景
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 40) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }

    // 更新游戏状态
    movePlayer();
    moveEnemies();
    moveBullets();
    checkBulletCollisions();

    // 生成敌人
    if (Date.now() - lastEnemySpawn > enemySpawnRate) {
        spawnEnemy();
        lastEnemySpawn = Date.now();
    }

    // 检查升级
    checkLevelUp();

    // 绘制
    drawWalls();
    drawTank(player, true);
    enemies.forEach(enemy => drawTank(enemy, false));
    player.bullets.forEach(bullet => drawBullet(bullet));
    enemyBullets.forEach(bullet => drawBullet(bullet));

    requestAnimationFrame(gameLoop);
}

// 键盘事件
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' && gameRunning) {
        playerShoot();
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// 按钮事件
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', () => {
    document.getElementById('restartBtn').style.display = 'none';
    document.getElementById('startBtn').style.display = 'inline-block';
    startGame();
});