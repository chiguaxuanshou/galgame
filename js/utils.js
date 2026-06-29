// Utils.js - Helper functions for the game

const Utils = {
    // Random number between min and max (inclusive)
    random: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min,
    
    // Random float between min and max
    randomFloat: (min, max) => Math.random() * (max - min) + min,
    
    // Random boolean
    randomBool: () => Math.random() < 0.5,
    
    // Random element from array
    randomElement: (arr) => arr[Math.floor(Math.random() * arr.length)],
    
    // Clamp value between min and max
    clamp: (val, min, max) => Math.max(min, Math.min(max, val)),
    
    // Distance between two points
    distance: (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2),
    
    // Angle between two points in radians
    angle: (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1),
    
    // Linear interpolation
    lerp: (start, end, t) => start + (end - start) * t,
    
    // Check if point is inside rectangle
    pointInRect: (px, py, rx, ry, rw, rh) => 
        px >= rx && px <= rx + rw && py >= ry && py <= ry + rh,
    
    // AABB collision detection
    rectCollision: (r1, r2) => 
        r1.x < r2.x + r2.width &&
        r1.x + r1.width > r2.x &&
        r1.y < r2.y + r2.height &&
        r1.y + r1.height > r2.y,
    
    // Circle collision detection
    circleCollision: (c1, c2) => {
        const dx = c1.x - c2.x;
        const dy = c1.y - c2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist < c1.radius + c2.radius;
    },
    
    // Convert hex color to RGB
    hexToRgb: (hex) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    },
    
    // Convert RGB to hex
    rgbToHex: (r, g, b) => '#' + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join(''),
    
    // Ease functions
    easeOutQuad: (t) => t * (2 - t),
    easeInQuad: (t) => t * t,
    easeOutCubic: (t) => (--t) * t * t + 1,
    
    // Format number with leading zeros
    padNumber: (num, size) => {
        let s = num + '';
        while (s.length < size) s = '0' + s;
        return s;
    },
    
    // Deep clone object
    deepClone: (obj) => JSON.parse(JSON.stringify(obj)),
    
    // Create filled 2D array
    create2DArray: (rows, cols, defaultValue) => {
        const arr = [];
        for (let i = 0; i < rows; i++) {
            arr[i] = [];
            for (let j = 0; j < cols; j++) {
                arr[i][j] = typeof defaultValue === 'function' ? defaultValue(i, j) : defaultValue;
            }
        }
        return arr;
    },
    
    // Shuffle array (Fisher-Yates)
    shuffle: (arr) => {
        const result = [...arr];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }
};

// Color constants
const Colors = {
    PRIMARY: '#2D1B4E',
    ACCENT: '#7FFF00',
    DANGER: '#FF4444',
    GOLD: '#FFD700',
    BG_DARK: '#0f0f1a',
    BG_LIGHT: '#1a1a2e',
    WALL: '#3D2B5E',
    FLOOR: '#1F1535',
    DOOR: '#5D4B7E',
    PLAYER: '#4ECDC4',
    ENEMY_RED: '#FF6B6B',
    ENEMY_GREEN: '#95E879',
    ENEMY_PURPLE: '#B45FFF',
    BULLET_PLAYER: '#7FFF00',
    BULLET_ENEMY: '#FF4444',
    BOSS: '#FF00FF'
};

window.Utils = Utils;
window.Colors = Colors;
