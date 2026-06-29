// UI.js - Health bar, minimap, weapon display

const UI = {
    // Screen shake
    shakeX: 0,
    shakeY: 0,
    shakeDuration: 0,
    shakeIntensity: 0,
    
    // Health bar
    healthBarWidth: 200,
    healthBarHeight: 20,
    healthBarX: 20,
    healthBarY: 20,
    
    // Minimap
    minimapWidth: 150,
    minimapHeight: 150,
    minimapX: 0,
    minimapY: 20,
    
    // Weapon display
    weaponBoxSize: 50,
    weaponSpacing: 10,
    
    // Score display
    scoreX: 20,
    scoreY: 60,
    
    // Coin display
    coinX: 20,
    coinY: 85,
    
    // Level display
    levelX: 20,
    levelY: 110,
    
    // Room info
    roomInfoX: 20,
    roomInfoY: 140,
    
    // Message display
    messages: [],
    messageDuration: 180,
    
    // Boss health bar
    bossBarWidth: 400,
    bossBarHeight: 25,
    bossBarX: 0,
    bossBarY: 60,
    bossName: '',
    bossMaxHealth: 100,
    bossHealth: 100,
    bossActive: false,
    
    init(canvas) {
        this.minimapX = canvas.width - this.minimapWidth - 20;
        this.bossBarX = (canvas.width - this.bossBarWidth) / 2;
    },
    
    shake(intensity, duration) {
        this.shakeIntensity = intensity;
        this.shakeDuration = duration;
    },
    
    updateShake() {
        if (this.shakeDuration > 0) {
            this.shakeX = Utils.randomFloat(-this.shakeIntensity, this.shakeIntensity);
            this.shakeY = Utils.randomFloat(-this.shakeIntensity, this.shakeIntensity);
            this.shakeDuration--;
        } else {
            this.shakeX = 0;
            this.shakeY = 0;
        }
    },
    
    showMessage(text, color = '#FFFFFF') {
        this.messages.push({ text, color, timer: this.messageDuration });
    },
    
    updateMessages() {
        for (let i = this.messages.length - 1; i >= 0; i--) {
            this.messages[i].timer--;
            if (this.messages[i].timer <= 0) {
                this.messages.splice(i, 1);
            }
        }
    },
    
    drawHealthBar(ctx, player) {
        const x = this.healthBarX;
        const y = this.healthBarY;
        const width = this.healthBarWidth;
        const height = this.healthBarHeight;
        
        // Background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
        
        // Border
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 2, y - 2, width + 4, height + 4);
        
        // Health background
        ctx.fillStyle = '#333333';
        ctx.fillRect(x, y, width, height);
        
        // Health fill
        const healthPercent = player.health / player.maxHealth;
        const healthColor = healthPercent > 0.5 ? Colors.ACCENT : (healthPercent > 0.25 ? Colors.GOLD : Colors.DANGER);
        ctx.fillStyle = healthColor;
        ctx.fillRect(x, y, width * healthPercent, height);
        
        // Health shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(x, y, width * healthPercent, height / 3);
        
        // Health text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${player.health} / ${player.maxHealth}`, x + width / 2, y + height - 5);
        
        // Label
        ctx.textAlign = 'left';
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '10px monospace';
        ctx.fillText('HP', x, y - 5);
    },
    
    drawMinimap(ctx, map, playerX, playerY) {
        const x = this.minimapX;
        const y = this.minimapY;
        const width = this.minimapWidth;
        const height = this.minimapHeight;
        
        // Draw minimap from GameMap
        map.drawMinimap(ctx, x, y, width, height, playerX, playerY);
    },
    
    drawWeaponDisplay(ctx, player, canvasWidth, canvasHeight) {
        const startX = canvasWidth - (this.weaponBoxSize + this.weaponSpacing) * 3 - 20;
        const y = canvasHeight - this.weaponBoxSize - 20;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(startX - 10, y - 10, (this.weaponBoxSize + this.weaponSpacing) * 3 + 20, this.weaponBoxSize + 30);
        
        for (let i = 0; i < player.weapons.length; i++) {
            const weapon = player.weapons[i];
            const boxX = startX + i * (this.weaponBoxSize + this.weaponSpacing);
            
            // Box background
            if (i === player.currentWeaponIndex) {
                ctx.fillStyle = Colors.ACCENT;
                ctx.fillRect(boxX, y, this.weaponBoxSize, this.weaponBoxSize);
                ctx.fillStyle = '#1a1a2e';
                ctx.fillRect(boxX + 2, y + 2, this.weaponBoxSize - 4, this.weaponBoxSize - 4);
            } else {
                ctx.fillStyle = '#333333';
                ctx.fillRect(boxX, y, this.weaponBoxSize, this.weaponBoxSize);
            }
            
            // Weapon icon
            ctx.fillStyle = i === player.currentWeaponIndex ? Colors.ACCENT : '#888888';
            ctx.font = '10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(weapon.config.name.split(' ')[0], boxX + this.weaponBoxSize / 2, y + 20);
            
            // Cooldown indicator
            if (weapon.cooldown > 0) {
                const cooldownPercent = weapon.cooldown / weapon.config.fireRate;
                ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                ctx.fillRect(boxX, y, this.weaponBoxSize, this.weaponBoxSize * cooldownPercent);
            }
        }
        
        // Weapon name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '12px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(player.weapon.config.name, canvasWidth - 20, y - 5);
    },
    
    drawScore(ctx, player) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`SCORE: ${player.score}`, this.scoreX, this.scoreY);
    },
    
    drawCoins(ctx, player) {
        // Coin icon
        ctx.fillStyle = Colors.GOLD;
        ctx.beginPath();
        ctx.arc(this.coinX, this.coinY - 4, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#AA8800';
        ctx.beginPath();
        ctx.arc(this.coinX, this.coinY - 4, 5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = Colors.GOLD;
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`x ${player.coins}`, this.coinX + 15, this.coinY);
    },
    
    drawLevel(ctx, player, currentRoom, totalRooms) {
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`LVL ${player.level}`, this.levelX, this.levelY);
        
        ctx.fillStyle = '#666666';
        ctx.fillText(`Room: ${currentRoom + 1}/${totalRooms}`, this.roomInfoX, this.roomInfoY);
    },
    
    drawBossHealth(ctx, boss) {
        if (!boss || !boss.active || boss.health <= 0) {
            this.bossActive = false;
            return;
        }
        
        this.bossActive = true;
        this.bossMaxHealth = boss.maxHealth;
        this.bossHealth = boss.health;
        this.bossName = boss.type.toUpperCase();
        
        const x = this.bossBarX;
        const y = this.bossBarY;
        const width = this.bossBarWidth;
        const height = this.bossBarHeight;
        
        // Background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(x - 5, y - 5, width + 10, height + 10);
        
        // Border with glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = Colors.DANGER;
        ctx.strokeStyle = Colors.DANGER;
        ctx.lineWidth = 3;
        ctx.strokeRect(x - 5, y - 5, width + 10, height + 10);
        ctx.shadowBlur = 0;
        
        // Health background
        ctx.fillStyle = '#220000';
        ctx.fillRect(x, y, width, height);
        
        // Health fill
        const healthPercent = this.bossHealth / this.bossMaxHealth;
        const gradient = ctx.createLinearGradient(x, y, x + width * healthPercent, y);
        gradient.addColorStop(0, '#FF0066');
        gradient.addColorStop(1, '#FF0000');
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width * healthPercent, height);
        
        // Shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(x, y, width * healthPercent, height / 3);
        
        // Boss name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(this.bossName, x + width / 2, y - 10);
    },
    
    drawMessages(ctx, canvasWidth, canvasHeight) {
        let y = canvasHeight - 50;
        for (const msg of this.messages) {
            const alpha = Math.min(1, msg.timer / 30);
            ctx.fillStyle = msg.color;
            ctx.globalAlpha = alpha;
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(msg.text, canvasWidth / 2, y);
            y -= 25;
        }
        ctx.globalAlpha = 1;
    },
    
    drawControls(ctx, canvasHeight) {
        ctx.fillStyle = '#666666';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('WASD: Move | Mouse: Aim | Click: Shoot | Q/E: Switch Weapon', 20, canvasHeight - 20);
    },
    
    drawTitle(ctx, canvasWidth, canvasHeight, title, subtitle, buttonText, buttonHover) {
        // Dark overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        // Title
        ctx.fillStyle = Colors.ACCENT;
        ctx.font = 'bold 48px monospace';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 20;
        ctx.shadowColor = Colors.ACCENT;
        ctx.fillText(title, canvasWidth / 2, canvasHeight / 2 - 60);
        ctx.shadowBlur = 0;
        
        // Subtitle
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '18px monospace';
        ctx.fillText(subtitle, canvasWidth / 2, canvasHeight / 2 - 20);
        
        // Start button
        const btnX = canvasWidth / 2 - 80;
        const btnY = canvasHeight / 2 + 20;
        const btnW = 160;
        const btnH = 50;
        
        ctx.fillStyle = buttonHover ? Colors.ACCENT : '#333333';
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.strokeStyle = buttonHover ? '#AAFF00' : Colors.ACCENT;
        ctx.lineWidth = 2;
        ctx.strokeRect(btnX, btnY, btnW, btnH);
        
        ctx.fillStyle = buttonHover ? '#000000' : '#FFFFFF';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(buttonText, canvasWidth / 2, btnY + 32);
        
        // Controls hint
        ctx.fillStyle = '#666666';
        ctx.font = '12px monospace';
        ctx.fillText('WASD: Move | Mouse: Aim & Shoot | Q/E: Switch Weapon', canvasWidth / 2, canvasHeight - 40);
        
        return { x: btnX, y: btnY, width: btnW, height: btnH };
    },
    
    drawGameOver(ctx, canvasWidth, canvasHeight, score, kills, buttonHover) {
        // Dark overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        // Game Over text
        ctx.fillStyle = Colors.DANGER;
        ctx.font = 'bold 56px monospace';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 30;
        ctx.shadowColor = Colors.DANGER;
        ctx.fillText('GAME OVER', canvasWidth / 2, canvasHeight / 2 - 80);
        ctx.shadowBlur = 0;
        
        // Stats
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '24px monospace';
        ctx.fillText(`Final Score: ${score}`, canvasWidth / 2, canvasHeight / 2 - 20);
        ctx.fillText(`Enemies Killed: ${kills}`, canvasWidth / 2, canvasHeight / 2 + 15);
        
        // Restart button
        const btnX = canvasWidth / 2 - 80;
        const btnY = canvasHeight / 2 + 50;
        const btnW = 160;
        const btnH = 50;
        
        ctx.fillStyle = buttonHover ? Colors.ACCENT : '#333333';
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.strokeStyle = buttonHover ? '#AAFF00' : Colors.ACCENT;
        ctx.lineWidth = 2;
        ctx.strokeRect(btnX, btnY, btnW, btnH);
        
        ctx.fillStyle = buttonHover ? '#000000' : '#FFFFFF';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('RESTART', canvasWidth / 2, btnY + 32);
        
        return { x: btnX, y: btnY, width: btnW, height: btnH };
    },
    
    drawVictory(ctx, canvasWidth, canvasHeight, score, kills, level, buttonHover) {
        // Dark overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        // Victory text
        ctx.fillStyle = Colors.ACCENT;
        ctx.font = 'bold 56px monospace';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 30;
        ctx.shadowColor = Colors.ACCENT;
        ctx.fillText('VICTORY!', canvasWidth / 2, canvasHeight / 2 - 80);
        ctx.shadowBlur = 0;
        
        // Stats
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '24px monospace';
        ctx.fillText(`Level ${level} Complete!`, canvasWidth / 2, canvasHeight / 2 - 20);
        ctx.fillText(`Final Score: ${score}`, canvasWidth / 2, canvasHeight / 2 + 15);
        ctx.fillText(`Enemies Killed: ${kills}`, canvasWidth / 2, canvasHeight / 2 + 50);
        
        // Continue button
        const btnX = canvasWidth / 2 - 80;
        const btnY = canvasHeight / 2 + 80;
        const btnW = 160;
        const btnH = 50;
        
        ctx.fillStyle = buttonHover ? Colors.ACCENT : '#333333';
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.strokeStyle = buttonHover ? '#AAFF00' : Colors.ACCENT;
        ctx.lineWidth = 2;
        ctx.strokeRect(btnX, btnY, btnW, btnH);
        
        ctx.fillStyle = buttonHover ? '#000000' : '#FFFFFF';
        ctx.font = 'bold 20px monospace';
        ctx.fillText('NEXT LEVEL', canvasWidth / 2, btnY + 32);
        
        return { x: btnX, y: btnY, width: btnW, height: btnH };
    }
};

// Make UI globally accessible
window.UI = UI;
