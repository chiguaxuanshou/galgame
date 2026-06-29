// Weapons.js - All 8 weapons with different behaviors

class Bullet {
    constructor() {
        this.reset();
    }

    reset() {
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.radius = 4;
        this.damage = 10;
        this.owner = 'player';
        this.pierce = 0;
        this.type = 'normal';
        this.life = 60;
    }

    init(x, y, vx, vy, options = {}) {
        this.active = true;
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.radius = options.radius || 4;
        this.damage = options.damage || 10;
        this.owner = options.owner || 'player';
        this.pierce = options.pierce || 0;
        this.type = options.type || 'normal';
        this.life = options.life || 60;
        this.color = options.color || (this.owner === 'player' ? Colors.BULLET_PLAYER : Colors.BULLET_ENEMY);
    }

    update() {
        if (!this.active) return;
        
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        
        if (this.life <= 0) {
            this.active = false;
        }
    }

    draw(ctx, camera) {
        if (!this.active) return;
        
        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;
        
        ctx.save();
        
        if (this.type === 'laser') {
            // Laser beam effect
            ctx.shadowBlur = 10;
            ctx.shadowColor = this.color;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Trail
            ctx.globalAlpha = 0.5;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(screenX - this.vx * 0.5, screenY - this.vy * 0.5, this.radius * 0.5, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'rocket') {
            // Rocket with trail
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#FF8800';
            ctx.fillStyle = '#FF4400';
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Flame trail
            ctx.globalAlpha = 0.7;
            ctx.fillStyle = '#FFAA00';
            ctx.beginPath();
            ctx.arc(screenX - this.vx * 0.8, screenY - this.vy * 0.8, this.radius * 0.7, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'magic') {
            // Magic orb with glow
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#FF00FF';
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Inner glow
            ctx.globalAlpha = 0.8;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.radius * 0.4, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Normal bullet
            ctx.shadowBlur = 5;
            ctx.shadowColor = this.color;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}

class BulletPool {
    constructor(size = 200) {
        this.pool = [];
        this.size = size;
        this.init();
    }

    init() {
        for (let i = 0; i < this.size; i++) {
            this.pool.push(new Bullet());
        }
    }

    getBullet() {
        for (const b of this.pool) {
            if (!b.active) return b;
        }
        return null;
    }

    update() {
        for (const b of this.pool) {
            b.update();
        }
    }

    draw(ctx, camera) {
        const margin = 50;
        for (const b of this.pool) {
            if (!b.active) continue;
            const screenX = b.x - camera.x;
            const screenY = b.y - camera.y;
            // Skip off-screen bullets
            if (screenX < -margin || screenX > camera.width + margin ||
                screenY < -margin || screenY > camera.height + margin) continue;
            b.draw(ctx, camera);
        }
    },

    clear() {
        for (const b of this.pool) {
            b.reset();
        }
    }
}

const WeaponTypes = {
    Pistol: {
        name: 'Pistol',
        damage: 15,
        fireRate: 20,
        bulletSpeed: 12,
        bulletRadius: 5,
        spread: 0.05,
        pierce: 0,
        type: 'normal',
        sound: 'pistol'
    },
    DualPistol: {
        name: 'Dual Pistol',
        damage: 12,
        fireRate: 15,
        bulletSpeed: 14,
        bulletRadius: 4,
        spread: 0.1,
        pierce: 0,
        type: 'normal',
        sound: 'dualPistol'
    },
    Shotgun: {
        name: 'Shotgun',
        damage: 8,
        fireRate: 40,
        bulletSpeed: 10,
        bulletRadius: 4,
        spread: 0.3,
        pierce: 0,
        pellets: 6,
        type: 'normal',
        sound: 'shotgun'
    },
    SMG: {
        name: 'SMG',
        damage: 8,
        fireRate: 6,
        bulletSpeed: 14,
        bulletRadius: 3,
        spread: 0.15,
        pierce: 0,
        type: 'normal',
        sound: 'smg'
    },
    Laser: {
        name: 'Laser',
        damage: 25,
        fireRate: 30,
        bulletSpeed: 20,
        bulletRadius: 6,
        spread: 0,
        pierce: 3,
        type: 'laser',
        sound: 'laser'
    },
    Rocket: {
        name: 'Rocket',
        damage: 50,
        fireRate: 60,
        bulletSpeed: 7,
        bulletRadius: 8,
        spread: 0,
        pierce: 0,
        type: 'rocket',
        explosionRadius: 60,
        sound: 'rocket'
    },
    MagicStaff: {
        name: 'Magic Staff',
        damage: 30,
        fireRate: 25,
        bulletSpeed: 10,
        bulletRadius: 8,
        spread: 0.1,
        pierce: 1,
        type: 'magic',
        sound: 'magicStaff'
    },
    Turret: {
        name: 'Turret',
        damage: 20,
        fireRate: 45,
        bulletSpeed: 8,
        bulletRadius: 10,
        spread: 0,
        pierce: 5,
        type: 'normal',
        sound: 'turret'
    }
};

class Weapon {
    constructor(type) {
        this.type = type;
        this.config = WeaponTypes[type];
        this.cooldown = 0;
        this.ammo = Infinity;
        this.maxAmmo = Infinity;
        this.reloading = false;
        this.reloadTime = 0;
    }

    update() {
        if (this.cooldown > 0) this.cooldown--;
        if (this.reloadTime > 0) {
            this.reloadTime--;
            if (this.reloadTime <= 0) {
                this.ammo = this.maxAmmo;
                this.reloading = false;
            }
        }
    }

    canFire() {
        return this.cooldown <= 0 && !this.reloading && this.ammo > 0;
    }

    fire(x, y, angle, bulletPool, playerVx = 0, playerVy = 0) {
        if (!this.canFire()) return [];
        
        const bullets = [];
        const config = this.config;
        const pellets = config.pellets || 1;
        
        for (let i = 0; i < pellets; i++) {
            const bullet = bulletPool.getBullet();
            if (!bullet) break;
            
            const spreadAngle = angle + Utils.randomFloat(-config.spread, config.spread);
            const vx = Math.cos(spreadAngle) * config.bulletSpeed + playerVx * 0.3;
            const vy = Math.sin(spreadAngle) * config.bulletSpeed + playerVy * 0.3;
            
            bullet.init(x, y, vx, vy, {
                damage: config.damage,
                radius: config.bulletRadius,
                owner: 'player',
                pierce: config.pierce,
                type: config.type
            });
            
            bullets.push(bullet);
        }
        
        this.cooldown = config.fireRate;
        this.ammo--;
        
        return bullets;
    }

    reload(time = 60) {
        this.reloading = true;
        this.reloadTime = time;
    }
}

class TurretWeapon extends Weapon {
    constructor() {
        super('Turret');
        this.targetX = 0;
        this.targetY = 0;
        this.autoFire = true;
        this.autoFireRate = 30;
        this.autoCooldown = 0;
    }

    update() {
        super.update();
        if (this.autoCooldown > 0) this.autoCooldown--;
    }

    autoFireAt(targetX, targetY, x, y, bulletPool) {
        if (!this.autoFire || !this.canFire() || this.autoCooldown > 0) return [];
        
        const angle = Utils.angle(x, y, targetX, targetY);
        const bullets = this.fire(x, y, angle, bulletPool);
        this.autoCooldown = this.autoFireRate;
        
        return bullets;
    }
}

window.WeaponTypes = WeaponTypes;
window.Bullet = Bullet;
window.BulletPool = BulletPool;
window.Weapon = Weapon;
window.TurretWeapon = TurretWeapon;
