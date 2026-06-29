// Enemies.js - Enemy types and AI behaviors

class Enemy {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = 24;
        this.height = 24;
        this.radius = 12;
        this.vx = 0;
        this.vy = 0;
        this.speed = 1.5;
        this.maxHealth = 30;
        this.health = 30;
        this.damage = 10;
        this.active = true;
        this.shootCooldown = 0;
        this.shootRate = 60;
        this.behavior = 'chase';
        this.color = Colors.ENEMY_RED;
        this.state = 'idle';
        this.stateTimer = 0;
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.targetX = x;
        this.targetY = y;
        this.aggroRange = 200;
        this.attackRange = 150;
        this.knockbackX = 0;
        this.knockbackY = 0;
        this.hitFlash = 0;
        this.deathTimer = 0;
        
        this.initType();
    }

    initType() {
        switch (this.type) {
            case 'basic':
                this.maxHealth = 25;
                this.health = 25;
                this.speed = 1.5;
                this.damage = 8;
                this.color = Colors.ENEMY_RED;
                this.behavior = 'chase';
                this.aggroRange = 180;
                break;
                
            case 'shooter':
                this.maxHealth = 20;
                this.health = 20;
                this.speed = 1;
                this.damage = 5;
                this.shootRate = 45;
                this.color = Colors.ENEMY_GREEN;
                this.behavior = 'shoot';
                this.aggroRange = 250;
                this.attackRange = 200;
                break;
                
            case 'tank':
                this.maxHealth = 80;
                this.health = 80;
                this.speed = 0.8;
                this.damage = 15;
                this.width = 32;
                this.height = 32;
                this.radius = 16;
                this.color = Colors.ENEMY_PURPLE;
                this.behavior = 'chase';
                this.aggroRange = 150;
                break;
                
            case 'fast':
                this.maxHealth = 15;
                this.health = 15;
                this.speed = 3;
                this.damage = 6;
                this.color = '#FFFF00';
                this.behavior = 'chase';
                this.aggroRange = 200;
                break;
                
            case 'boss1':
                this.maxHealth = 500;
                this.health = 500;
                this.speed = 1;
                this.damage = 20;
                this.width = 48;
                this.height = 48;
                this.radius = 24;
                this.color = '#FF0066';
                this.behavior = 'boss1';
                this.aggroRange = 300;
                break;
                
            case 'boss2':
                this.maxHealth = 750;
                this.health = 750;
                this.speed = 1.2;
                this.damage = 25;
                this.width = 56;
                this.height = 56;
                this.radius = 28;
                this.color = '#00FFAA';
                this.behavior = 'boss2';
                this.aggroRange = 350;
                break;
                
            case 'boss3':
                this.maxHealth = 1000;
                this.health = 1000;
                this.speed = 0.8;
                this.damage = 30;
                this.width = 64;
                this.height = 64;
                this.radius = 32;
                this.color = '#AA00FF';
                this.behavior = 'boss3';
                this.aggroRange = 400;
                break;
        }
        this.health = this.maxHealth;
    }

    update(player, map, bulletPool) {
        if (!this.active) return;
        
        // Animation
        this.animationTimer++;
        if (this.animationTimer >= 10) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
        
        // Hit flash decay
        if (this.hitFlash > 0) this.hitFlash--;
        
        // Knockback decay
        this.knockbackX *= 0.8;
        this.knockbackY *= 0.8;
        
        // State machine
        const dist = Utils.distance(this.x, this.y, player.x, player.y);
        
        switch (this.behavior) {
            case 'chase':
                this.updateChase(player, map);
                break;
            case 'shoot':
                this.updateShooter(player, map, bulletPool);
                break;
            case 'boss1':
                this.updateBoss1(player, map, bulletPool);
                break;
            case 'boss2':
                this.updateBoss2(player, map, bulletPool);
                break;
            case 'boss3':
                this.updateBoss3(player, map, bulletPool);
                break;
        }
        
        // Apply knockback
        this.x += this.knockbackX;
        this.y += this.knockbackY;
        
        // Collision with map
        this.resolveMapCollision(map);
    }

    updateChase(player, map) {
        if (this.shootCooldown > 0) this.shootCooldown--;
        
        const dist = Utils.distance(this.x, this.y, player.x, player.y);
        
        if (dist < this.aggroRange) {
            const angle = Utils.angle(this.x, this.y, player.x, player.y);
            const targetVx = Math.cos(angle) * this.speed;
            const targetVy = Math.sin(angle) * this.speed;
            
            this.vx = Utils.lerp(this.vx, targetVx, 0.1);
            this.vy = Utils.lerp(this.vy, targetVy, 0.1);
            
            this.x += this.vx;
            this.y += this.vy;
            
            this.state = 'chase';
        } else {
            this.vx *= 0.9;
            this.vy *= 0.9;
            this.state = 'idle';
        }
    }

    updateShooter(player, map, bulletPool) {
        if (this.shootCooldown > 0) this.shootCooldown--;
        
        const dist = Utils.distance(this.x, this.y, player.x, player.y);
        
        if (dist > this.attackRange) {
            // Move closer
            const angle = Utils.angle(this.x, this.y, player.x, player.y);
            this.vx = Math.cos(angle) * this.speed;
            this.vy = Math.sin(angle) * this.speed;
            this.x += this.vx;
            this.y += this.vy;
            this.state = 'move';
        } else if (dist < this.attackRange * 0.7) {
            // Back away
            const angle = Utils.angle(this.x, this.y, player.x, player.y);
            this.vx = -Math.cos(angle) * this.speed;
            this.vy = -Math.sin(angle) * this.speed;
            this.x += this.vx;
            this.y += this.vy;
            this.state = 'retreat';
        } else {
            // Strafe
            this.stateTimer++;
            const strafeAngle = Utils.angle(this.x, this.y, player.x, player.y) + Math.PI / 2;
            const strafeDir = Math.sin(this.stateTimer * 0.05) > 0 ? 1 : -1;
            this.vx = Math.cos(strafeAngle) * this.speed * strafeDir;
            this.vy = Math.sin(strafeAngle) * this.speed * strafeDir;
            this.x += this.vx;
            this.y += this.vy;
            this.state = 'strafe';
        }
        
        // Shoot at player
        if (dist < this.aggroRange && this.shootCooldown <= 0) {
            this.shoot(player, bulletPool);
        }
    }

    updateBoss1(player, map, bulletPool) {
        if (this.shootCooldown > 0) this.shootCooldown--;
        this.stateTimer++;
        
        const dist = Utils.distance(this.x, this.y, player.x, player.y);
        
        // Phase 1: Chase and shoot
        if (this.health > this.maxHealth * 0.5) {
            if (dist > 100) {
                const angle = Utils.angle(this.x, this.y, player.x, player.y);
                this.vx = Math.cos(angle) * this.speed;
                this.vy = Math.sin(angle) * this.speed;
                this.x += this.vx;
                this.y += this.vy;
            }
            
            if (this.shootCooldown <= 0) {
                // Triple shot
                for (let i = -1; i <= 1; i++) {
                    const angle = Utils.angle(this.x, this.y, player.x, player.y) + i * 0.2;
                    this.createBullet(angle, bulletPool, 8);
                }
                this.shootCooldown = 30;
            }
            this.state = 'phase1';
        }
        // Phase 2: Rage when low health
        else {
            const angle = Utils.angle(this.x, this.y, player.x, player.y);
            this.vx = Math.cos(angle) * this.speed * 1.5;
            this.vy = Math.sin(angle) * this.speed * 1.5;
            this.x += this.vx;
            this.y += this.vy;
            
            if (this.shootCooldown <= 0) {
                // Spray bullets
                for (let i = 0; i < 8; i++) {
                    const bulletAngle = (Math.PI * 2 / 8) * i + this.stateTimer * 0.02;
                    this.createBullet(bulletAngle, bulletPool, 12);
                }
                this.shootCooldown = 15;
            }
            this.state = 'phase2';
        }
    }

    updateBoss2(player, map, bulletPool) {
        if (this.shootCooldown > 0) this.shootCooldown--;
        this.stateTimer++;
        
        const dist = Utils.distance(this.x, this.y, player.x, player.y);
        
        // Teleport attack
        if (this.state === 'idle') {
            if (this.shootCooldown <= 30 && this.shootCooldown > 0) {
                // Teleport
                const tpX = player.x + Utils.random(-100, 100);
                const tpY = player.y + Utils.random(-100, 100);
                const tilePos = map.getTilePos(tpX, tpY);
                if (map.isFloor(tilePos.x, tilePos.y)) {
                    this.x = tpX;
                    this.y = tpY;
                    Particles.burst(this.x, this.y, 20, 5, 20, 8, '#00FFAA');
                }
            }
            
            if (this.shootCooldown <= 0) {
                this.state = 'attack';
                this.stateTimer = 0;
            }
        }
        
        if (this.state === 'attack') {
            // Fire laser beam patterns
            if (this.stateTimer % 10 === 0) {
                for (let i = 0; i < 4; i++) {
                    const angle = (Math.PI * 2 / 4) * i + this.stateTimer * 0.01;
                    this.createBullet(angle, bulletPool, 15);
                }
            }
            
            if (this.stateTimer > 60) {
                this.state = 'idle';
                this.shootCooldown = 90;
            }
        }
        
        // Chase player slowly
        if (dist > 150) {
            const angle = Utils.angle(this.x, this.y, player.x, player.y);
            this.vx = Math.cos(angle) * this.speed;
            this.vy = Math.sin(angle) * this.speed;
            this.x += this.vx;
            this.y += this.vy;
        }
    }

    updateBoss3(player, map, bulletPool) {
        if (this.shootCooldown > 0) this.shootCooldown--;
        this.stateTimer++;
        
        const dist = Utils.distance(this.x, this.y, player.x, player.y);
        
        // Summon minions when low health
        if (this.health < this.maxHealth * 0.5 && this.stateTimer % 120 === 0) {
            this.state = 'summon';
            this.stateTimer = 0;
        }
        
        if (this.state === 'summon') {
            // Spawn 3 fast enemies
            // This is handled by game.js
            if (this.stateTimer > 30) {
                this.state = 'attack';
                this.stateTimer = 0;
            }
        }
        
        // Orbiting bullet pattern
        if (this.state !== 'summon') {
            if (this.stateTimer % 5 === 0) {
                const angle = this.stateTimer * 0.05;
                this.createBullet(angle, bulletPool, 10);
            }
            
            // Chase
            if (dist > 120) {
                const angle = Utils.angle(this.x, this.y, player.x, player.y);
                this.vx = Math.cos(angle) * this.speed;
                this.vy = Math.sin(angle) * this.speed;
                this.x += this.vx;
                this.y += this.vy;
            }
            
            if (this.shootCooldown <= 0) {
                // Heavy shot
                const angle = Utils.angle(this.x, this.y, player.x, player.y);
                this.createBullet(angle, bulletPool, 25);
                this.shootCooldown = 40;
            }
        }
    }

    shoot(player, bulletPool) {
        const angle = Utils.angle(this.x, this.y, player.x, player.y);
        this.createBullet(angle, bulletPool, this.damage);
        this.shootCooldown = this.shootRate;
    }

    createBullet(angle, bulletPool, damage) {
        const bullet = bulletPool.getBullet();
        if (!bullet) return;
        
        const speed = 6;
        bullet.init(this.x, this.y, Math.cos(angle) * speed, Math.sin(angle) * speed, {
            damage: damage,
            radius: 5,
            owner: 'enemy',
            type: 'normal'
        });
    }

    resolveMapCollision(map) {
        const collision = Collision.entityVsMap(this, map, 4);
        
        if (collision.left) {
            this.x -= 3;
            this.vx = 0;
        }
        if (collision.right) {
            this.x += 3;
            this.vx = 0;
        }
        if (collision.top) {
            this.y -= 3;
            this.vy = 0;
        }
        if (collision.bottom) {
            this.y += 3;
            this.vy = 0;
        }
    }

    takeDamage(damage, knockbackX = 0, knockbackY = 0) {
        this.health -= damage;
        this.hitFlash = 8;
        this.knockbackX += knockbackX;
        this.knockbackY += knockbackY;
        
        Particles.blood(this.x, this.y, 5);
        
        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.active = false;
        Particles.explosion(this.x, this.y, 15, 6);
        Audio.play(this.type.startsWith('boss') ? 'bossDeath' : 'enemyDeath');
    }

    draw(ctx, camera) {
        if (!this.active) return;

        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;

        // Skip off-screen enemies
        if (screenX < -this.radius * 2 || screenX > camera.width + this.radius * 2 ||
            screenY < -this.radius * 2 || screenY > camera.height + this.radius * 2) return;

        ctx.save();
        
        // Hit flash
        if (this.hitFlash > 0) {
            ctx.fillStyle = '#FFFFFF';
        } else {
            ctx.fillStyle = this.color;
        }
        
        // Draw body with animation
        const wobble = Math.sin(this.animationTimer * 0.3) * 2;
        
        ctx.beginPath();
        ctx.arc(screenX, screenY + wobble, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw details based on type
        if (this.type === 'tank' || this.type.startsWith('boss')) {
            // Inner circle
            ctx.fillStyle = this.hitFlash > 0 ? '#FFFFFF' : this.darkenColor(this.color, 30);
            ctx.beginPath();
            ctx.arc(screenX, screenY + wobble, this.radius * 0.6, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Eyes
        ctx.fillStyle = '#000000';
        const eyeOffset = this.radius * 0.4;
        ctx.beginPath();
        ctx.arc(screenX - eyeOffset, screenY - eyeOffset * 0.5 + wobble, this.radius * 0.2, 0, Math.PI * 2);
        ctx.arc(screenX + eyeOffset, screenY - eyeOffset * 0.5 + wobble, this.radius * 0.2, 0, Math.PI * 2);
        ctx.fill();
        
        // Health bar for bosses and tanks
        if (this.type.startsWith('boss') || this.type === 'tank') {
            const barWidth = this.width * 1.5;
            const barHeight = 6;
            const barX = screenX - barWidth / 2;
            const barY = screenY - this.radius - 15;
            
            ctx.fillStyle = '#333333';
            ctx.fillRect(barX, barY, barWidth, barHeight);
            
            const healthPercent = this.health / this.maxHealth;
            ctx.fillStyle = healthPercent > 0.5 ? Colors.ACCENT : Colors.DANGER;
            ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
        }
        
        ctx.restore();
    }

    darkenColor(hex, amount) {
        const rgb = Utils.hexToRgb(hex);
        return Utils.rgbToHex(
            Math.max(0, rgb.r - amount),
            Math.max(0, rgb.g - amount),
            Math.max(0, rgb.b - amount)
        );
    }
}

class EnemyPool {
    constructor(size = 50) {
        this.pool = [];
        this.size = size;
        this.init();
    }

    init() {
        for (let i = 0; i < this.size; i++) {
            this.pool.push(new Enemy(0, 0, 'basic'));
            this.pool[i].active = false;
        }
    }

    spawn(x, y, type) {
        for (const enemy of this.pool) {
            if (!enemy.active) {
                enemy.x = x;
                enemy.y = y;
                enemy.type = type;
                enemy.initType();
                enemy.active = true;
                enemy.vx = 0;
                enemy.vy = 0;
                enemy.knockbackX = 0;
                enemy.knockbackY = 0;
                return enemy;
            }
        }
        return null;
    }

    update(player, map, bulletPool) {
        for (const enemy of this.pool) {
            if (enemy.active) {
                enemy.update(player, map, bulletPool);
            }
        }
    }

    draw(ctx, camera) {
        // Skip off-screen enemies
        const margin = 50;
        for (const enemy of this.pool) {
            if (!enemy.active) continue;
            const screenX = enemy.x - camera.x;
            const screenY = enemy.y - camera.y;
            if (screenX < -margin || screenX > camera.width + margin ||
                screenY < -margin || screenY > camera.height + margin) continue;
            enemy.draw(ctx, camera);
        }
    },

    getActive() {
        return this.pool.filter(e => e.active);
    }

    clear() {
        for (const enemy of this.pool) {
            enemy.active = false;
        }
    }
}

window.Enemy = Enemy;
window.EnemyPool = EnemyPool;
