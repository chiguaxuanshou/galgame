// Game.js - Main game loop and state management

const Game = {
    // Canvas and context
    canvas: null,
    ctx: null,
    canvasWidth: 800,
    canvasHeight: 600,
    
    // Game state
    state: 'title', // title, playing, gameover, victory
    level: 1,
    maxLevel: 3,
    
    // Map
    map: null,
    mapWidth: 50,
    mapHeight: 40,
    tileSize: 32,
    
    // Camera
    camera: {
        x: 0,
        y: 0,
        width: 800,
        height: 600,
        followSmoothness: 0.1
    },
    
    // Player
    player: null,
    
    // Enemies
    enemyPool: null,
    
    // Bullets
    bulletPool: null,
    
    // Items
    items: [],
    itemPool: [],
    
    // Game state
    currentRoom: 0,
    totalRooms: 0,
    enemiesInRoom: 0,
    enemiesDefeated: 0,
    roomCleared: false,
    bossSpawned: false,
    boss: null,
    
    // Input
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    buttonHover: false,
    titleButton: null,
    endButton: null,
    
    // Timing
    lastTime: 0,
    deltaTime: 0,
    fps: 0,
    fpsCounter: 0,
    fpsTime: 0,
    
    // Powerups
    powerups: [],

    // Spatial grid for collision optimization
    spatialGrid: null,
    gridCellSize: 100,
    
    init(canvas) {
        this.canvas = canvas;
        // Use webgl context for better performance if available
        this.ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
        this.canvasWidth = canvas.width;
        this.canvasHeight = canvas.height;
        
        this.camera.width = this.canvasWidth;
        this.camera.height = this.canvasHeight;
        
        UI.init(canvas);
        
        // Initialize game objects
        this.reset();
        
        // Setup input
        this.setupInput();
    },
    
    reset() {
        // Create map
        this.map = new GameMap(this.mapWidth, this.mapHeight, this.tileSize);
        this.map.generate();
        this.totalRooms = this.map.rooms.length;

        // Initialize spatial grid
        this.initSpatialGrid();

        // Create player at first room
        const startPos = this.map.getRoomCenter(0);
        this.player = new Player(startPos.x, startPos.y);
        
        // Initialize enemy pool
        this.enemyPool = new EnemyPool(50);
        
        // Initialize bullet pool
        this.bulletPool = new BulletPool(200);
        
        // Reset game state
        this.currentRoom = 0;
        this.enemiesInRoom = 0;
        this.enemiesDefeated = 0;
        this.roomCleared = false;
        this.bossSpawned = false;
        this.boss = null;
        this.items = [];
        this.powerups = [];
        
        // Spawn enemies in first room
        this.spawnRoomEnemies();
    },

    initSpatialGrid() {
        const mapPixelWidth = this.mapWidth * this.tileSize;
        const mapPixelHeight = this.mapHeight * this.tileSize;
        const cellSize = this.gridCellSize;
        const cols = Math.ceil(mapPixelWidth / cellSize);
        const rows = Math.ceil(mapPixelHeight / cellSize);
        this.spatialGrid = {
            cellSize,
            cols,
            rows,
            cells: []
        };
        for (let i = 0; i < rows * cols; i++) {
            this.spatialGrid.cells.push({ enemies: [], bullets: [] });
        }
    },

    clearSpatialGrid() {
        for (let i = 0; i < this.spatialGrid.cells.length; i++) {
            this.spatialGrid.cells[i].enemies.length = 0;
            this.spatialGrid.cells[i].bullets.length = 0;
        }
    },

    getCellIndex(x, y) {
        const col = Math.floor(x / this.spatialGrid.cellSize);
        const row = Math.floor(y / this.spatialGrid.cellSize);
        if (col < 0 || col >= this.spatialGrid.cols || row < 0 || row >= this.spatialGrid.rows) return -1;
        return row * this.spatialGrid.cols + col;
    },

    updateSpatialGrid() {
        this.clearSpatialGrid();

        // Add enemies to grid
        for (const enemy of this.enemyPool.pool) {
            if (!enemy.active) continue;
            const idx = this.getCellIndex(enemy.x, enemy.y);
            if (idx >= 0) {
                this.spatialGrid.cells[idx].enemies.push(enemy);
            }
        }

        // Add boss to grid
        if (this.boss && this.boss.active) {
            const idx = this.getCellIndex(this.boss.x, this.boss.y);
            if (idx >= 0) {
                this.spatialGrid.cells[idx].enemies.push(this.boss);
            }
        }

        // Add player bullets to grid
        for (const bullet of this.bulletPool.pool) {
            if (!bullet.active || bullet.owner !== 'player') continue;
            const idx = this.getCellIndex(bullet.x, bullet.y);
            if (idx >= 0) {
                this.spatialGrid.cells[idx].bullets.push(bullet);
            }
        }
    },

    getNearbyEnemies(x, y, radius) {
        const nearby = [];
        const cellSize = this.spatialGrid.cellSize;
        const minCol = Math.floor((x - radius) / cellSize);
        const maxCol = Math.floor((x + radius) / cellSize);
        const minRow = Math.floor((y - radius) / cellSize);
        const maxRow = Math.floor((y + radius) / cellSize);

        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                if (col < 0 || col >= this.spatialGrid.cols || row < 0 || row >= this.spatialGrid.rows) continue;
                const idx = row * this.spatialGrid.cols + col;
                nearby.push(...this.spatialGrid.cells[idx].enemies);
            }
        }
        return nearby;
    },

    getNearbyBullets(x, y, radius) {
        const nearby = [];
        const cellSize = this.spatialGrid.cellSize;
        const minCol = Math.floor((x - radius) / cellSize);
        const maxCol = Math.floor((x + radius) / cellSize);
        const minRow = Math.floor((y - radius) / cellSize);
        const maxRow = Math.floor((y + radius) / cellSize);

        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                if (col < 0 || col >= this.spatialGrid.cols || row < 0 || row >= this.spatialGrid.rows) continue;
                const idx = row * this.spatialGrid.cols + col;
                nearby.push(...this.spatialGrid.cells[idx].bullets);
            }
        }
        return nearby;
    },
    
    resetForLevel() {
        // Generate new map
        this.map = new GameMap(this.mapWidth, this.mapHeight, this.tileSize);
        this.map.generate();
        this.totalRooms = this.map.rooms.length;
        
        // Reset player position but keep stats
        const startPos = this.map.getRoomCenter(0);
        this.player.x = startPos.x;
        this.player.y = startPos.y;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.invincible = 60;
        
        // Clear pools
        this.enemyPool.clear();
        this.bulletPool.clear();
        Particles.clear();
        
        // Reset state
        this.currentRoom = 0;
        this.enemiesInRoom = 0;
        this.enemiesDefeated = 0;
        this.roomCleared = false;
        this.bossSpawned = false;
        this.boss = null;
        this.items = [];
        this.powerups = [];
        
        // Spawn enemies
        this.spawnRoomEnemies();
    },
    
    spawnRoomEnemies() {
        const roomIndex = this.currentRoom;
        
        if (roomIndex === this.map.bossRoom) {
            // Spawn boss
            const bossType = this.getBossType();
            const pos = this.map.getRandomRoomTile(roomIndex);
            if (pos) {
                this.boss = this.enemyPool.spawn(pos.x, pos.y, bossType);
                this.bossSpawned = true;
                UI.showMessage(`${bossType.toUpperCase()} BOSS!`, Colors.DANGER);
                Audio.play('bossDeath');
            }
        } else {
            // Spawn regular enemies
            const numEnemies = Utils.random(3, 6) + this.level;
            
            for (let i = 0; i < numEnemies; i++) {
                const pos = this.map.getRandomRoomTile(roomIndex);
                if (pos) {
                    const enemyType = this.getEnemyType();
                    this.enemyPool.spawn(pos.x, pos.y, enemyType);
                }
            }
            
            this.enemiesInRoom = numEnemies;
            this.enemiesDefeated = 0;
        }
    },
    
    getEnemyType() {
        const types = ['basic', 'basic', 'shooter', 'fast'];
        
        if (this.level >= 2) {
            types.push('tank');
        }
        if (this.level >= 3) {
            types.push('shooter', 'fast');
        }
        
        return Utils.randomElement(types);
    },
    
    getBossType() {
        if (this.level === 1) return 'boss1';
        if (this.level === 2) return 'boss2';
        return 'boss3';
    },
    
    setupInput() {
        // Keyboard
        window.addEventListener('keydown', (e) => {
            if (this.player) {
                this.player.keys[e.code] = true;
            }
            
            // Weapon switching
            if (e.code === 'KeyQ') {
                this.player.prevWeapon();
            }
            if (e.code === 'KeyE') {
                this.player.nextWeapon();
            }
            
            // Number keys for weapon selection
            if (e.code >= 'Digit1' && e.code <= 'Digit8') {
                const index = parseInt(e.code.charAt(5)) - 1;
                this.player.setWeapon(index);
            }
        });
        
        window.addEventListener('keyup', (e) => {
            if (this.player) {
                this.player.keys[e.code] = false;
            }
        });
        
        // Mouse
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            
            if (this.player) {
                this.player.mouseX = this.mouseX;
                this.player.mouseY = this.mouseY;
            }
            
            // Check button hover
            this.updateButtonHover();
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            this.mouseDown = true;
            
            // Handle clicks based on game state
            if (this.state === 'title' && this.titleButton) {
                const btn = this.titleButton;
                if (this.pointInRect(this.mouseX, this.mouseY, btn.x, btn.y, btn.width, btn.height)) {
                    this.startGame();
                }
            } else if (this.state === 'gameover' && this.endButton) {
                const btn = this.endButton;
                if (this.pointInRect(this.mouseX, this.mouseY, btn.x, btn.y, btn.width, btn.height)) {
                    this.level = 1;
                    this.reset();
                    this.state = 'playing';
                }
            } else if (this.state === 'victory' && this.endButton) {
                const btn = this.endButton;
                if (this.pointInRect(this.mouseX, this.mouseY, btn.x, btn.y, btn.width, btn.height)) {
                    if (this.level < this.maxLevel) {
                        this.level++;
                        this.player.level = this.level;
                        this.resetForLevel();
                        this.state = 'playing';
                    } else {
                        // Game complete - restart
                        this.level = 1;
                        this.reset();
                        this.state = 'title';
                    }
                }
            }
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.mouseDown = false;
        });
    },
    
    updateButtonHover() {
        this.buttonHover = false;
        
        if (this.state === 'title' && this.titleButton) {
            const btn = this.titleButton;
            this.buttonHover = this.pointInRect(this.mouseX, this.mouseY, btn.x, btn.y, btn.width, btn.height);
        } else if ((this.state === 'gameover' || this.state === 'victory') && this.endButton) {
            const btn = this.endButton;
            this.buttonHover = this.pointInRect(this.mouseX, this.mouseY, btn.x, btn.y, btn.width, btn.height);
        }
    },
    
    pointInRect(px, py, rx, ry, rw, rh) {
        return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
    },
    
    startGame() {
        Audio.init();
        Audio.play('levelUp');
        this.reset();
        this.state = 'playing';
    },
    
    update() {
        if (this.state !== 'playing') return;
        
        // Update player
        this.player.update(this.map, this.camera);
        
        // Player shooting - limit fire rate
        if (this.mouseDown) {
            this.player.fire(this.bulletPool);
        }
        
        // Update enemies
        this.enemyPool.update(this.player, this.map, this.bulletPool);
        
        // Update boss
        if (this.boss && this.boss.active) {
            this.boss.update(this.player, this.map, this.bulletPool);
        }
        
        // Update bullets
        this.bulletPool.update();
        
        // Update particles
        Particles.update();
        
        // Update UI
        UI.updateShake();
        UI.updateMessages();
        
        // Update spatial grid and check collisions
        this.updateSpatialGrid();
        this.checkCollisions();
        
        // Check room progression
        this.checkRoomProgression();
        
        // Update camera
        this.updateCamera();
        
        // Check player death
        if (this.player.health <= 0) {
            this.state = 'gameover';
            this.endButton = UI.drawGameOver(this.ctx, this.canvasWidth, this.canvasHeight, this.player.score, this.player.kills, false);
        }
        
        // FPS counter
        this.fpsCounter++;
        const now = performance.now();
        if (now - this.fpsTime >= 1000) {
            this.fps = this.fpsCounter;
            this.fpsCounter = 0;
            this.fpsTime = now;
        }
    },
    
    checkCollisions() {
        const playerRadius = this.player.radius;

        // Player bullets vs enemies - use spatial grid
        for (const bullet of this.bulletPool.pool) {
            if (!bullet.active || bullet.owner !== 'player') continue;

            // Get nearby enemies using spatial grid
            const nearbyEnemies = this.getNearbyEnemies(bullet.x, bullet.y, bullet.radius + 50);

            for (const enemy of nearbyEnemies) {
                if (!enemy.active) continue;

                const dx = bullet.x - enemy.x;
                const dy = bullet.y - enemy.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < bullet.radius + enemy.radius) {
                    const angle = Math.atan2(dy, dx);
                    enemy.takeDamage(bullet.damage, Math.cos(angle) * 5, Math.sin(angle) * 5);
                    this.player.addScore(5);

                    // Reduced particles for performance
                    if (Math.random() < 0.3) Particles.spark(bullet.x, bullet.y, 3);

                    if (bullet.pierce > 0) {
                        bullet.pierce--;
                    } else {
                        bullet.active = false;
                    }

                    if (!enemy.active) {
                        this.player.kills++;
                        this.enemiesDefeated++;
                        this.spawnDrop(enemy.x, enemy.y);
                    }
                }
            }

            // Check against boss
            if (this.boss && this.boss.active) {
                const dx = bullet.x - this.boss.x;
                const dy = bullet.y - this.boss.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < bullet.radius + this.boss.radius) {
                    const angle = Math.atan2(dy, dx);
                    this.boss.takeDamage(bullet.damage, Math.cos(angle) * 3, Math.sin(angle) * 3);
                    this.player.addScore(10);

                    if (Math.random() < 0.3) Particles.spark(bullet.x, bullet.y, 4);

                    if (bullet.pierce > 0) {
                        bullet.pierce--;
                    } else {
                        bullet.active = false;
                    }

                    if (!this.boss.active) {
                        this.player.kills++;
                        this.player.addScore(1000);
                        UI.showMessage('BOSS DEFEATED!', Colors.ACCENT);

                        for (let i = 0; i < 10; i++) {
                            this.spawnDrop(this.boss.x + Utils.random(-30, 30), this.boss.y + Utils.random(-30, 30));
                        }

                        this.boss = null;
                        this.roomCleared = true;
                    }
                }
            }

            // Rocket explosion
            if (bullet.type === 'rocket' && bullet.life <= 0) {
                this.createExplosion(bullet.x, bullet.y, bullet.damage * 2, 60, 'player');
                bullet.active = false;
            }
        }

        // Enemy bullets vs player - use spatial grid
        const playerBullets = this.getNearbyBullets(this.player.x, this.player.y, playerRadius + 50);
        for (const bullet of playerBullets) {
            if (!bullet.active || bullet.owner !== 'enemy') continue;

            const dx = bullet.x - this.player.x;
            const dy = bullet.y - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < bullet.radius + playerRadius) {
                const angle = Math.atan2(dy, dx);
                this.player.takeDamage(bullet.damage, Math.cos(angle) * 8, Math.sin(angle) * 8);
                bullet.active = false;
            }
        }

        // Enemy collision with player - use spatial grid
        const nearbyEnemiesForPlayer = this.getNearbyEnemies(this.player.x, this.player.y, playerRadius + 50);
        for (const enemy of nearbyEnemiesForPlayer) {
            if (!enemy.active) continue;

            const dx = enemy.x - this.player.x;
            const dy = enemy.y - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < enemy.radius + playerRadius) {
                this.player.takeDamage(enemy.damage,
                    (this.player.x - enemy.x) * 0.5,
                    (this.player.y - enemy.y) * 0.5
                );
            }
        }

        // Boss collision with player
        if (this.boss && this.boss.active) {
            const dx = this.boss.x - this.player.x;
            const dy = this.boss.y - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < this.boss.radius + playerRadius) {
                this.player.takeDamage(this.boss.damage * 0.1,
                    (this.player.x - this.boss.x) * 0.3,
                    (this.player.y - this.boss.y) * 0.3
                );
            }
        }

        // Items vs player
        for (let i = this.items.length - 1; i >= 0; i--) {
            const item = this.items[i];
            if (!item.active) continue;

            const dx = item.x - this.player.x;
            const dy = item.y - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < item.radius + playerRadius) {
                this.collectItem(item);
                item.active = false;
                this.items.splice(i, 1);
            }
        }
    },
    
    createExplosion(x, y, damage, radius, owner) {
        Particles.explosion(x, y, 30, 10);
        Audio.play('explosion');
        
        // Damage enemies in radius
        if (owner === 'player') {
            for (const enemy of this.enemyPool.pool) {
                if (!enemy.active) continue;
                
                const dist = Utils.distance(x, y, enemy.x, enemy.y);
                if (dist < radius) {
                    const angle = Math.atan2(enemy.y - y, enemy.x - x);
                    enemy.takeDamage(damage * (1 - dist / radius), Math.cos(angle) * 10, Math.sin(angle) * 10);
                    
                    if (!enemy.active) {
                        this.player.kills++;
                        this.enemiesDefeated++;
                        this.spawnDrop(enemy.x, enemy.y);
                    }
                }
            }
            
            if (this.boss && this.boss.active) {
                const dist = Utils.distance(x, y, this.boss.x, this.boss.y);
                if (dist < radius) {
                    const angle = Math.atan2(this.boss.y - y, this.boss.x - x);
                    this.boss.takeDamage(damage * 0.5 * (1 - dist / radius), Math.cos(angle) * 5, Math.sin(angle) * 5);
                    
                    if (!this.boss.active) {
                        this.player.kills++;
                        this.player.addScore(1000);
                        UI.showMessage('BOSS DEFEATED!', Colors.ACCENT);
                        this.boss = null;
                        this.roomCleared = true;
                    }
                }
            }
        }
    },
    
    spawnDrop(x, y) {
        const dropType = Utils.randomElement(['coin', 'coin', 'coin', 'health', 'powerup']);
        
        this.items.push({
            x: x,
            y: y,
            radius: 10,
            type: dropType,
            active: true,
            bobOffset: Math.random() * Math.PI * 2
        });
    },
    
    collectItem(item) {
        switch (item.type) {
            case 'coin':
                this.player.addCoins(Utils.random(1, 5));
                break;
            case 'health':
                this.player.heal(20);
                break;
            case 'powerup':
                // Random weapon upgrade
                UI.showMessage('POWER UP!', Colors.ACCENT);
                this.player.nextWeapon();
                Audio.play('powerup');
                break;
        }
    },
    
    checkRoomProgression() {
        if (this.roomCleared) return;
        
        // Check if current room is cleared
        const activeEnemies = this.enemyPool.getActive().filter(e => !this.map.isInBossRoom(e.x, e.y));
        
        if (this.currentRoom !== this.map.bossRoom) {
            if (activeEnemies.length === 0 && !this.roomCleared) {
                this.roomCleared = true;
                UI.showMessage('ROOM CLEARED!', Colors.ACCENT);
                Audio.play('levelUp');
                
                // Spawn next room enemies after delay
                setTimeout(() => {
                    if (this.state !== 'playing') return;
                    this.nextRoom();
                }, 1500);
            }
        }
    },
    
    nextRoom() {
        this.currentRoom++;
        
        if (this.currentRoom >= this.totalRooms) {
            // Level complete!
            this.state = 'victory';
            this.endButton = UI.drawVictory(this.ctx, this.canvasWidth, this.canvasHeight, this.player.score, this.player.kills, this.level, false);
            return;
        }
        
        // Teleport player to next room
        const center = this.map.getRoomCenter(this.currentRoom);
        if (center) {
            this.player.x = center.x;
            this.player.y = center.y;
            this.player.vx = 0;
            this.player.vy = 0;
            this.player.invincible = 30;
        }
        
        // Spawn enemies in new room
        this.roomCleared = false;
        this.bossSpawned = false;
        this.boss = null;
        this.spawnRoomEnemies();
        
        Particles.burst(this.player.x, this.player.y, 20, 5, 30, 8, Colors.ACCENT);
        Audio.play('doorOpen');
    },
    
    updateCamera() {
        // Smooth camera follow
        const targetX = this.player.x - this.camera.width / 2;
        const targetY = this.player.y - this.camera.height / 2;
        
        this.camera.x += (targetX - this.camera.x) * this.camera.followSmoothness;
        this.camera.y += (targetY - this.camera.y) * this.camera.followSmoothness;
        
        // Apply shake
        this.camera.x += UI.shakeX;
        this.camera.y += UI.shakeY;
        
        // Clamp to map bounds
        this.camera.x = Utils.clamp(this.camera.x, 0, this.map.width * this.map.tileSize - this.camera.width);
        this.camera.y = Utils.clamp(this.camera.y, 0, this.map.height * this.map.tileSize - this.camera.height);
    },
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = Colors.BG_DARK;
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        if (this.state === 'title') {
            this.drawTitle();
            return;
        }
        
        // Draw game world
        this.ctx.save();
        
        // Draw map
        this.map.draw(this.ctx, this.camera);
        
        // Draw items
        this.drawItems();
        
        // Draw enemies
        this.enemyPool.draw(this.ctx, this.camera);
        
        // Draw boss health bar if boss is active
        if (this.boss && this.boss.active) {
            // Boss is drawn with enemies, just draw health bar
        }
        
        // Draw player
        this.player.draw(this.ctx, this.camera);
        
        // Draw bullets
        this.bulletPool.draw(this.ctx, this.camera);
        
        // Draw particles
        Particles.draw(this.ctx, this.camera);
        
        this.ctx.restore();
        
        // Draw UI (not affected by camera)
        this.drawUI();
        
        if (this.state === 'gameover') {
            this.endButton = UI.drawGameOver(this.ctx, this.canvasWidth, this.canvasHeight, this.player.score, this.player.kills, this.buttonHover);
        } else if (this.state === 'victory') {
            this.endButton = UI.drawVictory(this.ctx, this.canvasWidth, this.canvasHeight, this.player.score, this.player.kills, this.level, this.buttonHover);
        }
    },
    
    drawTitle() {
        this.titleButton = UI.drawTitle(
            this.ctx, 
            this.canvasWidth, 
            this.canvasHeight, 
            'DUNGEON CRAWLER',
            'A Pixel Roguelike Adventure',
            'START GAME',
            this.buttonHover
        );
    },
    
    drawItems() {
        const time = performance.now() * 0.003;
        
        for (const item of this.items) {
            if (!item.active) continue;
            
            const screenX = item.x - this.camera.x;
            const screenY = item.y - this.camera.y + Math.sin(time + item.bobOffset) * 3;
            
            this.ctx.save();
            
            // Glow effect
            this.ctx.shadowBlur = 15;
            
            if (item.type === 'coin') {
                this.ctx.shadowColor = Colors.GOLD;
                this.ctx.fillStyle = Colors.GOLD;
                this.ctx.beginPath();
                this.ctx.arc(screenX, screenY, item.radius, 0, Math.PI * 2);
                this.ctx.fill();
                
                this.ctx.fillStyle = '#AA8800';
                this.ctx.beginPath();
                this.ctx.arc(screenX, screenY, item.radius * 0.6, 0, Math.PI * 2);
                this.ctx.fill();
            } else if (item.type === 'health') {
                this.ctx.shadowColor = '#00FF00';
                this.ctx.fillStyle = '#00FF00';
                this.ctx.beginPath();
                this.ctx.arc(screenX, screenY, item.radius, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Cross
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.fillRect(screenX - 2, screenY - 6, 4, 12);
                this.ctx.fillRect(screenX - 6, screenY - 2, 12, 4);
            } else if (item.type === 'powerup') {
                this.ctx.shadowColor = '#FF00FF';
                this.ctx.fillStyle = '#FF00FF';
                this.ctx.beginPath();
                this.ctx.arc(screenX, screenY, item.radius, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Star
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    const angle = (Math.PI * 2 / 5) * i - Math.PI / 2;
                    const r = i % 2 === 0 ? item.radius * 0.6 : item.radius * 0.3;
                    const px = screenX + Math.cos(angle) * r;
                    const py = screenY + Math.sin(angle) * r;
                    if (i === 0) this.ctx.moveTo(px, py);
                    else this.ctx.lineTo(px, py);
                }
                this.ctx.closePath();
                this.ctx.fill();
            }
            
            this.ctx.restore();
        }
    },
    
    drawUI() {
        // Health bar
        UI.drawHealthBar(this.ctx, this.player);
        
        // Minimap
        UI.drawMinimap(this.ctx, this.map, this.player.x, this.player.y);
        
        // Weapon display
        UI.drawWeaponDisplay(this.ctx, this.player, this.canvasWidth, this.canvasHeight);
        
        // Score
        UI.drawScore(this.ctx, this.player);
        
        // Coins
        UI.drawCoins(this.ctx, this.player);
        
        // Level and room
        UI.drawLevel(this.ctx, this.player, this.currentRoom, this.totalRooms);
        
        // Boss health bar
        if (this.boss && this.boss.active) {
            UI.drawBossHealth(this.ctx, this.boss);
        }
        
        // Messages
        UI.drawMessages(this.ctx, this.canvasWidth, this.canvasHeight);
        
        // Controls
        UI.drawControls(this.ctx, this.canvasHeight);
    },
    
    // Main game loop
    loop(timestamp) {
        // Calculate delta time
        this.deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        // Update
        this.update();
        
        // Draw
        this.draw();
        
        // Continue loop
        requestAnimationFrame((t) => this.loop(t));
    },
    
    start() {
        this.lastTime = performance.now();
        this.fpsTime = this.lastTime;
        requestAnimationFrame((t) => this.loop(t));
    }
};

window.Game = Game;
