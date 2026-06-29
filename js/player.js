// Player.js - Player controls and rendering

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 24;
        this.height = 24;
        this.radius = 12;
        this.vx = 0;
        this.vy = 0;
        this.speed = 4;
        this.maxHealth = 100;
        this.health = 100;
        this.maxSpeed = 4;
        this.acceleration = 0.5;
        this.friction = 0.85;
        
        // Weapons
        this.weapons = [];
        this.currentWeaponIndex = 0;
        this.weapon = null;
        
        // Input
        this.keys = {};
        this.mouseX = 0;
        this.mouseY = 0;
        this.mouseDown = false;
        this.aimAngle = 0;
        
        // Stats
        this.coins = 0;
        this.score = 0;
        this.level = 1;
        this.kills = 0;
        this.invincible = 0;
        this.hitFlash = 0;
        
        // Animation
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.facingRight = true;
        
        this.initWeapons();
    }

    initWeapons() {
        this.weapons = [
            new Weapon('Pistol'),
            new Weapon('DualPistol'),
            new Weapon('Shotgun'),
            new Weapon('SMG'),
            new Weapon('Laser'),
            new Weapon('Rocket'),
            new Weapon('MagicStaff'),
            new Weapon('Turret')
        ];
        this.currentWeaponIndex = 0;
        this.weapon = this.weapons[this.currentWeaponIndex];
    }

    setWeapon(index) {
        if (index >= 0 && index < this.weapons.length) {
            this.currentWeaponIndex = index;
            this.weapon = this.weapons[index];
        }
    }

    nextWeapon() {
        this.currentWeaponIndex = (this.currentWeaponIndex + 1) % this.weapons.length;
        this.weapon = this.weapons[this.currentWeaponIndex];
    }

    prevWeapon() {
        this.currentWeaponIndex = (this.currentWeaponIndex - 1 + this.weapons.length) % this.weapons.length;
        this.weapon = this.weapons[this.currentWeaponIndex];
    }

    update(map, camera) {
        // Input handling
        let inputX = 0;
        let inputY = 0;
        
        if (this.keys['KeyW'] || this.keys['ArrowUp']) inputY -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) inputY += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX += 1;
        
        // Normalize diagonal movement
        if (inputX !== 0 && inputY !== 0) {
            inputX *= 0.707;
            inputY *= 0.707;
        }
        
        // Apply acceleration
        this.vx += inputX * this.acceleration;
        this.vy += inputY * this.acceleration;
        
        // Apply friction
        this.vx *= this.friction;
        this.vy *= this.friction;
        
        // Clamp speed
        const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (currentSpeed > this.maxSpeed) {
            this.vx = (this.vx / currentSpeed) * this.maxSpeed;
            this.vy = (this.vy / currentSpeed) * this.maxSpeed;
        }
        
        // Update facing direction
        if (this.vx > 0.5) this.facingRight = true;
        else if (this.vx < -0.5) this.facingRight = false;
        
        // Move with collision
        const nextX = this.x + this.vx;
        const nextY = this.y + this.vy;
        
        // Check X movement
        this.x = nextX;
        let collision = Collision.entityVsMap(this, map, 4);
        if (collision.left || collision.right) {
            this.x -= this.vx;
            this.vx = 0;
        }
        
        // Check Y movement
        this.y = nextY;
        collision = Collision.entityVsMap(this, map, 4);
        if (collision.top || collision.bottom) {
            this.y -= this.vy;
            this.vy = 0;
        }
        
        // Keep in bounds
        const margin = this.radius;
        this.x = Utils.clamp(this.x, margin, map.width * map.tileSize - margin);
        this.y = Utils.clamp(this.y, margin, map.height * map.tileSize - margin);
        
        // Update aim angle
        this.aimAngle = Utils.angle(this.x, this.y, this.mouseX + camera.x, this.mouseY + camera.y);
        
        // Update weapon
        if (this.weapon) {
            this.weapon.update();
        }
        
        // Update invincibility
        if (this.invincible > 0) this.invincible--;
        if (this.hitFlash > 0) this.hitFlash--;
        
        // Animation
        this.animationTimer++;
        if (this.animationTimer >= 8) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
    }

    fire(bulletPool) {
        if (!this.weapon || !this.weapon.canFire()) return [];
        
        const gunOffset = 20;
        const bulletX = this.x + Math.cos(this.aimAngle) * gunOffset;
        const bulletY = this.y + Math.sin(this.aimAngle) * gunOffset;
        
        const bullets = this.weapon.fire(bulletX, bulletY, this.aimAngle, bulletPool, this.vx, this.vy);
        
        if (bullets.length > 0) {
            Audio.play(this.weapon.config.sound);
            
            // Muzzle flash particles
            Particles.burst(bulletX, bulletY, 5, 3, 10, 4, Colors.ACCENT);
        }
        
        return bullets;
    }

    takeDamage(damage, knockbackX = 0, knockbackY = 0) {
        if (this.invincible > 0) return;
        
        this.health -= damage;
        this.invincible = 30;
        this.hitFlash = 10;
        
        // Knockback
        this.vx += knockbackX;
        this.vy += knockbackY;
        
        Particles.blood(this.x, this.y, 10);
        Particles.screenShake(5, 10);
        Audio.play('playerHit');
        
        if (this.health <= 0) {
            this.health = 0;
        }
    }

    heal(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
        Particles.heal(this.x, this.y, 15);
        Audio.play('powerup');
    }

    addCoins(amount) {
        this.coins += amount;
        this.score += amount * 10;
        Audio.play('coin');
    }

    addScore(amount) {
        this.score += amount;
    }

    draw(ctx, camera) {
        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;
        
        ctx.save();
        
        // Invincibility flicker
        if (this.invincible > 0 && Math.floor(this.invincible / 3) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        // Hit flash
        const bodyColor = this.hitFlash > 0 ? '#FFFFFF' : Colors.PLAYER;
        
        // Body wobble
        const wobble = Math.sin(this.animationTimer * 0.2) * 2;
        
        // Draw body
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.arc(screenX, screenY + wobble, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner detail
        ctx.fillStyle = this.hitFlash > 0 ? '#FFFFFF' : this.darkenColor(Colors.PLAYER, 40);
        ctx.beginPath();
        ctx.arc(screenX, screenY + wobble, this.radius * 0.6, 0, Math.PI * 2);
        ctx.fill();
        
        // Eyes
        ctx.fillStyle = '#000000';
        const eyeOffset = this.radius * 0.35;
        const eyeY = screenY - eyeOffset * 0.3 + wobble;
        
        if (this.facingRight) {
            ctx.beginPath();
            ctx.arc(screenX - eyeOffset * 0.3, eyeY, 3, 0, Math.PI * 2);
            ctx.arc(screenX + eyeOffset * 0.7, eyeY, 3, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(screenX - eyeOffset * 0.7, eyeY, 3, 0, Math.PI * 2);
            ctx.arc(screenX + eyeOffset * 0.3, eyeY, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Draw weapon
        this.drawWeapon(ctx, screenX, screenY, wobble);
        
        ctx.restore();
    }

    drawWeapon(ctx, screenX, screenY, wobble) {
        const gunLength = 20;
        const gunWidth = 6;
        const gunX = screenX + Math.cos(this.aimAngle) * (this.radius + 2);
        const gunY = screenY + Math.sin(this.aimAngle) * (this.radius + 2);
        
        ctx.save();
        ctx.translate(gunX, gunY + wobble);
        ctx.rotate(this.aimAngle);
        
        // Weapon body
        ctx.fillStyle = '#666666';
        ctx.fillRect(0, -gunWidth / 2, gunLength, gunWidth);
        
        // Weapon highlight
        ctx.fillStyle = '#888888';
        ctx.fillRect(2, -gunWidth / 2 + 1, gunLength - 4, 2);
        
        // Muzzle
        ctx.fillStyle = '#444444';
        ctx.fillRect(gunLength - 4, -gunWidth / 2 - 1, 4, gunWidth + 2);
        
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

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.health = this.maxHealth;
        this.invincible = 60;
        this.hitFlash = 0;
        this.coins = 0;
        this.score = 0;
        this.level = 1;
        this.kills = 0;
        this.initWeapons();
    }
}

window.Player = Player;
