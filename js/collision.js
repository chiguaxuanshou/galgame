// Collision.js - AABB collision detection system

const Collision = {
    // Check if two rectangles collide
    rectRect: (r1, r2) => {
        return r1.x < r2.x + r2.width &&
               r1.x + r1.width > r2.x &&
               r1.y < r2.y + r2.height &&
               r1.y + r1.height > r2.y;
    },
    
    // Check if point is inside rectangle
    pointRect: (px, py, rect) => {
        return px >= rect.x && px <= rect.x + rect.width &&
               py >= rect.y && py <= rect.y + rect.height;
    },
    
    // Check if two circles collide
    circleCircle: (c1, c2) => {
        const dx = c1.x - c2.x;
        const dy = c1.y - c2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist < c1.radius + c2.radius;
    },
    
    // Check if point is inside circle
    pointCircle: (px, py, cx, cy, radius) => {
        const dx = px - cx;
        const dy = py - cy;
        return Math.sqrt(dx * dx + dy * dy) < radius;
    },
    
    // Get rectangle from entity with position and size
    getEntityRect: (entity) => {
        return {
            x: entity.x - (entity.width || entity.radius || 16) / 2,
            y: entity.y - (entity.height || entity.radius || 16) / 2,
            width: entity.width || entity.radius * 2 || 32,
            height: entity.height || entity.radius * 2 || 32
        };
    },
    
    // Check entity against tilemap walls
    entityVsMap: (entity, map, padding = 0) => {
        const rect = Collision.getEntityRect(entity);
        const collision = { top: false, bottom: false, left: false, right: false };
        
        // Check corners and edges
        const left = Math.floor((rect.x + padding) / map.tileSize);
        const right = Math.floor((rect.x + rect.width - padding) / map.tileSize);
        const top = Math.floor((rect.y + padding) / map.tileSize);
        const bottom = Math.floor((rect.y + rect.height - padding) / map.tileSize);
        
        for (let ty = top; ty <= bottom; ty++) {
            for (let tx = left; tx <= right; tx++) {
                if (map.isWall(tx, ty)) {
                    const tileRect = {
                        x: tx * map.tileSize,
                        y: ty * map.tileSize,
                        width: map.tileSize,
                        height: map.tileSize
                    };
                    
                    if (Collision.rectRect(rect, tileRect)) {
                        // Determine collision side
                        const overlapLeft = (rect.x + rect.width) - tileRect.x;
                        const overlapRight = (tileRect.x + tileRect.width) - rect.x;
                        const overlapTop = (rect.y + rect.height) - tileRect.y;
                        const overlapBottom = (tileRect.y + tileRect.height) - rect.y;
                        
                        const minOverlapX = Math.min(overlapLeft, overlapRight);
                        const minOverlapY = Math.min(overlapTop, overlapBottom);
                        
                        if (minOverlapX < minOverlapY) {
                            if (overlapLeft < overlapRight) {
                                collision.left = true;
                            } else {
                                collision.right = true;
                            }
                        } else {
                            if (overlapTop < overlapBottom) {
                                collision.top = true;
                            } else {
                                collision.bottom = true;
                            }
                        }
                    }
                }
            }
        }
        
        return collision;
    },
    
    // Raycast for line of sight
    raycast: (x1, y1, x2, y2, map, maxDist = 500) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > maxDist) {
            return { hit: false, dist: maxDist };
        }
        
        const steps = Math.ceil(dist / (map.tileSize / 4));
        const stepX = dx / steps;
        const stepY = dy / steps;
        
        for (let i = 0; i <= steps; i++) {
            const tx = Math.floor((x1 + stepX * i) / map.tileSize);
            const ty = Math.floor((y1 + stepY * i) / map.tileSize);
            
            if (map.isWall(tx, ty)) {
                return { hit: true, dist: i * (map.tileSize / 4), x: x1 + stepX * i, y: y1 + stepY * i };
            }
        }
        
        return { hit: false, dist };
    },
    
    // Check circle against tilemap
    circleVsMap: (x, y, radius, map) => {
        const collision = { collides: false, pushX: 0, pushY: 0 };
        let totalPushX = 0;
        let totalPushY = 0;
        
        const left = Math.floor((x - radius) / map.tileSize);
        const right = Math.floor((x + radius) / map.tileSize);
        const top = Math.floor((y - radius) / map.tileSize);
        const bottom = Math.floor((y + radius) / map.tileSize);
        
        for (let ty = top; ty <= bottom; ty++) {
            for (let tx = left; tx <= right; tx++) {
                if (map.isWall(tx, ty)) {
                    const tileRect = {
                        x: tx * map.tileSize,
                        y: ty * map.tileSize,
                        width: map.tileSize,
                        height: map.tileSize
                    };
                    
                    const closestX = Math.max(tileRect.x, Math.min(x, tileRect.x + tileRect.width));
                    const closestY = Math.max(tileRect.y, Math.min(y, tileRect.y + tileRect.height));
                    
                    const dx = x - closestX;
                    const dy = y - closestY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    if (dist < radius) {
                        collision.collides = true;
                        const overlap = radius - dist;
                        if (dist > 0) {
                            totalPushX += (dx / dist) * overlap;
                            totalPushY += (dy / dist) * overlap;
                        } else {
                            // Circle center inside tile
                            const centerX = tileRect.x + tileRect.width / 2;
                            const centerY = tileRect.y + tileRect.height / 2;
                            const pushDist = map.tileSize / 2 + radius;
                            totalPushX = (x < centerX ? -pushDist : pushDist);
                            totalPushY = (y < centerY ? -pushDist : pushDist);
                        }
                    }
                }
            }
        }
        
        collision.pushX = totalPushX;
        collision.pushY = totalPushY;
        return collision;
    },
    
    // Sweep test for fast moving objects
    sweepRectRect: (r1, vx, vy, r2) => {
        const sweepRect = {
            x: Math.min(r1.x, r1.x + vx),
            y: Math.min(r1.y, r1.y + vy),
            width: r1.width + Math.abs(vx),
            height: r1.height + Math.abs(vy)
        };
        
        if (Collision.rectRect(sweepRect, r2)) {
            // Further check needed
            const steps = Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) / 4);
            const stepX = vx / steps;
            const stepY = vy / steps;
            
            for (let i = 0; i <= steps; i++) {
                const testRect = {
                    x: r1.x + stepX * i,
                    y: r1.y + stepY * i,
                    width: r1.width,
                    height: r1.height
                };
                if (Collision.rectRect(testRect, r2)) {
                    return { hit: true, t: i / steps, x: testRect.x, y: testRect.y };
                }
            }
        }
        return { hit: false };
    }
};

window.Collision = Collision;
