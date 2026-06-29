// Particles.js - Visual effects system with object pooling

class Particle {
    constructor() {
        this.reset();
    }

    reset() {
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.life = 0;
        this.maxLife = 0;
        this.size = 0;
        this.color = '#ffffff';
        this.alpha = 1;
        this.decay = 0.02;
        this.gravity = 0;
        this.friction = 1;
        this.shrink = true;
        this.type = 'circle';
    }

    init(x, y, vx, vy, life, size, color, options = {}) {
        this.active = true;
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.life = life;
        this.maxLife = life;
        this.size = size;
        this.color = color;
        this.alpha = options.alpha || 1;
        this.decay = options.decay || 0.02;
        this.gravity = options.gravity || 0;
        this.friction = options.friction || 1;
        this.shrink = options.shrink !== undefined ? options.shrink : true;
        this.type = options.type || 'circle';
        this.rotation = options.rotation || 0;
        this.rotationSpeed = options.rotationSpeed || 0;
    }

    update() {
        if (!this.active) return;
        
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.life--;
        this.alpha = this.life / this.maxLife;
        
        if (this.shrink) {
            this.size = (this.life / this.maxLife) * this.size;
        }
        
        if (this.rotationSpeed) {
            this.rotation += this.rotationSpeed;
        }
        
        if (this.life <= 0) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active || this.alpha <= 0) return;
        
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        
        if (this.type === 'circle') {
            ctx.beginPath();
            ctx.arc(this.x, this.y, Math.max(0.5, this.size), 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'square') {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        } else if (this.type === 'star') {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            this.drawStar(ctx, 0, 0, 5, this.size, this.size / 2);
        } else if (this.type === 'spark') {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            ctx.beginPath();
            ctx.moveTo(-this.size, 0);
            ctx.lineTo(this.size, 0);
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        ctx.restore();
    }

    drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.fill();
    }
}

class ParticleSystem {
    constructor(poolSize = 300) { // Reduced pool size
        this.pool = [];
        this.poolSize = poolSize;
        this.initPool();
        this.lastCameraX = 0;
        this.lastCameraY = 0;
    }

    initPool() {
        for (let i = 0; i < this.poolSize; i++) {
            this.pool.push(new Particle());
        }
    }

    getParticle() {
        for (const p of this.pool) {
            if (!p.active) return p;
        }
        return null;
    }

    emit(x, y, vx, vy, life, size, color, options = {}) {
        const p = this.getParticle();
        if (p) {
            p.init(x, y, vx, vy, life, size, color, options);
        }
        return p;
    }

    burst(x, y, count, speed, life, size, color, options = {}) {
        count = Math.min(count, 15); // Limit particles
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i + Utils.randomFloat(-0.2, 0.2);
            const spd = speed * Utils.randomFloat(0.5, 1.5);
            const vx = Math.cos(angle) * spd;
            const vy = Math.sin(angle) * spd;
            const particleSize = size * Utils.randomFloat(0.5, 1.5);
            this.emit(x, y, vx, vy, life + Utils.random(-10, 10), particleSize, color, options);
        }
    }

    explosion(x, y, count = 12, size = 8) {
        const colors = [Colors.DANGER, Colors.GOLD, '#FF8800', '#FFFF00'];
        count = Math.min(count, 12);
        for (let i = 0; i < count; i++) {
            const angle = Utils.randomFloat(0, Math.PI * 2);
            const speed = Utils.randomFloat(2, 6);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const particleSize = size * Utils.randomFloat(0.3, 1.5);
            const color = Utils.randomElement(colors);
            this.emit(x, y, vx, vy, 20 + Utils.random(0, 10), particleSize, color, {
                gravity: 0.15,
                friction: 0.98,
                shrink: true
            });
        }
    }

    smoke(x, y, count = 3) {
        count = Math.min(count, 3);
        for (let i = 0; i < count; i++) {
            const vx = Utils.randomFloat(-0.5, 0.5);
            const vy = Utils.randomFloat(-1, -0.5);
            this.emit(x + Utils.randomFloat(-5, 5), y + Utils.randomFloat(-5, 5), vx, vy, 40 + Utils.random(0, 20), 10 + Utils.random(0, 10), '#555555', {
                alpha: 0.5,
                gravity: -0.02,
                shrink: false,
                friction: 0.99
            });
        }
    }

    spark(x, y, count = 5) {
        count = Math.min(count, 5);
        for (let i = 0; i < count; i++) {
            const angle = Utils.randomFloat(0, Math.PI * 2);
            const speed = Utils.randomFloat(3, 10);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            this.emit(x, y, vx, vy, 10 + Utils.random(0, 10), 3, Colors.ACCENT, {
                type: 'spark',
                friction: 0.95,
                rotation: angle,
                rotationSpeed: 0.1
            });
        }
    }

    blood(x, y, count = 5) {
        count = Math.min(count, 5);
        for (let i = 0; i < count; i++) {
            const angle = Utils.randomFloat(0, Math.PI * 2);
            const speed = Utils.randomFloat(1, 4);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            this.emit(x, y, vx, vy, 15 + Utils.random(0, 10), 3 + Utils.random(0, 3), '#880000', {
                gravity: 0.2,
                friction: 0.98
            });
        }
    }

    heal(x, y, count = 8) {
        count = Math.min(count, 8);
        for (let i = 0; i < count; i++) {
            const angle = Utils.randomFloat(0, Math.PI * 2);
            const speed = Utils.randomFloat(1, 3);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed - 2;
            this.emit(x, y, vx, vy, 25 + Utils.random(0, 15), 4 + Utils.random(0, 4), '#00FF00', {
                friction: 0.96,
                rotationSpeed: 0.1
            });
        }
    }

    magic(x, y, count = 10) {
        count = Math.min(count, 10);
        const colors = ['#FF00FF', '#00FFFF', '#FF88FF', '#88FFFF'];
        for (let i = 0; i < count; i++) {
            const angle = Utils.randomFloat(0, Math.PI * 2);
            const speed = Utils.randomFloat(2, 6);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const color = Utils.randomElement(colors);
            this.emit(x, y, vx, vy, 30 + Utils.random(0, 15), 3 + Utils.random(0, 4), color, {
                friction: 0.97,
                rotationSpeed: 0.15,
                type: 'star'
            });
        }
    }

    update() {
        for (const p of this.pool) {
            p.update();
        }
    }

    draw(ctx, camera = { x: 0, y: 0 }) {
        const viewX = camera.x;
        const viewY = camera.y;
        const viewW = 800;
        const viewH = 600;
        const margin = 50;

        for (const p of this.pool) {
            if (!p.active) continue;
            // Skip off-screen particles
            if (p.x < viewX - margin || p.x > viewX + viewW + margin ||
                p.y < viewY - margin || p.y > viewY + viewH + margin) continue;
            p.draw(ctx);
        }
    }

    clear() {
        for (const p of this.pool) {
            p.reset();
        }
    }
}

const Particles = new ParticleSystem();
window.Particles = Particles;
