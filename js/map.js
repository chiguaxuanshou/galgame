// Map.js - Procedural dungeon generation

class GameMap {
    constructor(width, height, tileSize = 32) {
        this.width = width;
        this.height = height;
        this.tileSize = tileSize;
        this.tiles = [];
        this.rooms = [];
        this.doors = [];
        this.currentRoom = 0;
        this.bossRoom = -1;
        this.init();
    }

    init() {
        // 0 = wall, 1 = floor, 2 = door, 3 = boss floor
        this.tiles = Utils.create2DArray(this.height, this.width, 0);
        this.rooms = [];
        this.doors = [];
        this.currentRoom = 0;
        this.bossRoom = -1;
    }

    generate() {
        this.init();
        this.generateRooms();
        this.connectRooms();
        this.placeDoors();
        this.createWalls();
    }

    generateRooms() {
        const numRooms = Utils.random(6, 10);
        const attempts = 100;
        
        for (let i = 0; i < attempts && this.rooms.length < numRooms; i++) {
            const roomWidth = Utils.random(6, 12);
            const roomHeight = Utils.random(6, 10);
            const x = Utils.random(2, this.width - roomWidth - 2);
            const y = Utils.random(2, this.height - roomHeight - 2);
            
            const newRoom = { x, y, width: roomWidth, height: roomHeight, index: this.rooms.length };
            
            let overlaps = false;
            for (const room of this.rooms) {
                if (this.roomsOverlap(newRoom, room)) {
                    overlaps = true;
                    break;
                }
            }
            
            if (!overlaps) {
                this.carveRoom(newRoom);
                this.rooms.push(newRoom);
            }
        }
        
        // Ensure at least 4 rooms
        if (this.rooms.length < 4) {
            this.generateRooms();
        }
    }

    roomsOverlap(r1, r2) {
        return r1.x <= r2.x + r2.width + 1 &&
               r1.x + r1.width + 1 >= r2.x &&
               r1.y <= r2.y + r2.height + 1 &&
               r1.y + r1.height + 1 >= r2.y;
    }

    carveRoom(room) {
        for (let y = room.y; y < room.y + room.height; y++) {
            for (let x = room.x; x < room.x + room.width; x++) {
                this.tiles[y][x] = 1;
            }
        }
    }

    connectRooms() {
        // Sort rooms by position for more natural layout
        const sortedRooms = [...this.rooms].sort((a, b) => {
            return (a.x + a.y * 2) - (b.x + b.y * 2);
        });
        
        for (let i = 1; i < sortedRooms.length; i++) {
            const roomA = sortedRooms[i - 1];
            const roomB = sortedRooms[i];
            
            const ax = Math.floor(roomA.x + roomA.width / 2);
            const ay = Math.floor(roomA.y + roomA.height / 2);
            const bx = Math.floor(roomB.x + roomB.width / 2);
            const by = Math.floor(roomB.y + roomB.height / 2);
            
            // Randomly choose horizontal-first or vertical-first
            if (Utils.randomBool()) {
                this.carveHCorridor(ax, bx, ay);
                this.carveVCorridor(ay, by, bx);
            } else {
                this.carveVCorridor(ay, by, ax);
                this.carveHCorridor(ax, bx, by);
            }
        }
    }

    carveHCorridor(x1, x2, y) {
        const startX = Math.min(x1, x2);
        const endX = Math.max(x1, x2);
        for (let x = startX; x <= endX; x++) {
            if (y > 0 && y < this.height - 1 && x > 0 && x < this.width - 1) {
                this.tiles[y][x] = 1;
            }
        }
    }

    carveVCorridor(y1, y2, x) {
        const startY = Math.min(y1, y2);
        const endY = Math.max(y1, y2);
        for (let y = startY; y <= endY; y++) {
            if (y > 0 && y < this.height - 1 && x > 0 && x < this.width - 1) {
                this.tiles[y][x] = 1;
            }
        }
    }

    placeDoors() {
        // Mark the last room as boss room
        if (this.rooms.length > 0) {
            const lastRoom = this.rooms[this.rooms.length - 1];
            this.bossRoom = lastRoom.index;
            for (let y = lastRoom.y; y < lastRoom.y + lastRoom.height; y++) {
                for (let x = lastRoom.x; x < lastRoom.x + lastRoom.width; x++) {
                    this.tiles[y][x] = 3; // Boss floor
                }
            }
        }
        
        // Place doors at room connections
        for (let y = 1; y < this.height - 1; y++) {
            for (let x = 1; x < this.width - 1; x++) {
                if (this.tiles[y][x] === 1) {
                    // Check if this is a corridor (narrow passage)
                    const isHorizontalCorridor = this.tiles[y - 1][x] === 0 && this.tiles[y + 1][x] === 0;
                    const isVerticalCorridor = this.tiles[y][x - 1] === 0 && this.tiles[y][x + 1] === 0;
                    
                    // Check if adjacent to floor (room entrance)
                    const nextToWall = 
                        this.tiles[y - 1][x] === 0 || 
                        this.tiles[y + 1][x] === 0 || 
                        this.tiles[y][x - 1] === 0 || 
                        this.tiles[y][x + 1] === 0;
                    
                    if ((isHorizontalCorridor || isVerticalCorridor) && nextToWall) {
                        this.tiles[y][x] = 2; // Door
                        this.doors.push({ x, y });
                    }
                }
            }
        }
    }

    createWalls() {
        // Add wall decorations around floor tiles
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.tiles[y][x] !== 0) continue;
                
                // Check if adjacent to floor
                let nearFloor = false;
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        const ny = y + dy;
                        const nx = x + dx;
                        if (ny >= 0 && ny < this.height && nx >= 0 && nx < this.width) {
                            if (this.tiles[ny][nx] !== 0) {
                                nearFloor = true;
                                break;
                            }
                        }
                    }
                    if (nearFloor) break;
                }
            }
        }
    }

    isWall(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return true;
        return this.tiles[y][x] === 0;
    }

    isFloor(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
        return this.tiles[y][x] === 1 || this.tiles[y][x] === 3;
    }

    isDoor(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
        return this.tiles[y][x] === 2;
    }

    isBossFloor(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
        return this.tiles[y][x] === 3;
    }

    getRandomFloorTile() {
        const floorTiles = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.isFloor(x, y)) {
                    floorTiles.push({ x: x * this.tileSize + this.tileSize / 2, y: y * this.tileSize + this.tileSize / 2 });
                }
            }
        }
        return Utils.randomElement(floorTiles);
    }

    getRoomCenter(roomIndex) {
        if (roomIndex < 0 || roomIndex >= this.rooms.length) return null;
        const room = this.rooms[roomIndex];
        return {
            x: (room.x + room.width / 2) * this.tileSize,
            y: (room.y + room.height / 2) * this.tileSize
        };
    }

    getRandomRoomTile(roomIndex) {
        if (roomIndex < 0 || roomIndex >= this.rooms.length) return null;
        const room = this.rooms[roomIndex];
        return {
            x: Utils.random(room.x + 1, room.x + room.width - 2) * this.tileSize + this.tileSize / 2,
            y: Utils.random(room.y + 1, room.y + room.height - 2) * this.tileSize + this.tileSize / 2
        };
    }

    getTilePos(pixelX, pixelY) {
        return {
            x: Math.floor(pixelX / this.tileSize),
            y: Math.floor(pixelY / this.tileSize)
        };
    }

    getPixelPos(tileX, tileY) {
        return {
            x: tileX * this.tileSize,
            y: tileY * this.tileSize
        };
    }

    getCurrentRoom(pixelX, pixelY) {
        for (let i = 0; i < this.rooms.length; i++) {
            const room = this.rooms[i];
            const px = pixelX / this.tileSize;
            const py = pixelY / this.tileSize;
            
            if (px >= room.x && px < room.x + room.width &&
                py >= room.y && py < room.y + room.height) {
                return i;
            }
        }
        return -1;
    }

    isInBossRoom(pixelX, pixelY) {
        return this.getCurrentRoom(pixelX, pixelY) === this.bossRoom;
    }

    draw(ctx, camera) {
        const startX = Math.max(0, Math.floor(camera.x / this.tileSize) - 1);
        const startY = Math.max(0, Math.floor(camera.y / this.tileSize) - 1);
        const endX = Math.min(this.width, startX + Math.ceil(camera.width / this.tileSize) + 2);
        const endY = Math.min(this.height, startY + Math.ceil(camera.height / this.tileSize) + 2);
        
        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const screenX = x * this.tileSize - camera.x;
                const screenY = y * this.tileSize - camera.y;
                const tile = this.tiles[y][x];
                
                if (tile === 0) {
                    // Wall
                    ctx.fillStyle = Colors.WALL;
                    ctx.fillRect(screenX, screenY, this.tileSize, this.tileSize);
                    
                    // Wall top highlight
                    ctx.fillStyle = '#4D3B6E';
                    ctx.fillRect(screenX, screenY, this.tileSize, 4);
                    
                    // Wall texture
                    ctx.fillStyle = '#2D1B4E';
                    ctx.fillRect(screenX + 4, screenY + 8, 8, 8);
                    ctx.fillRect(screenX + 20, screenY + 16, 6, 6);
                } else if (tile === 1) {
                    // Normal floor
                    ctx.fillStyle = Colors.FLOOR;
                    ctx.fillRect(screenX, screenY, this.tileSize, this.tileSize);
                    
                    // Floor pattern
                    ctx.fillStyle = '#251845';
                    ctx.fillRect(screenX + 2, screenY + 2, 4, 4);
                    ctx.fillRect(screenX + 16, screenY + 20, 4, 4);
                } else if (tile === 2) {
                    // Door
                    ctx.fillStyle = Colors.DOOR;
                    ctx.fillRect(screenX, screenY, this.tileSize, this.tileSize);
                    
                    // Door frame
                    ctx.fillStyle = '#7D6B9E';
                    ctx.fillRect(screenX, screenY, this.tileSize, 4);
                    ctx.fillRect(screenX, screenY + this.tileSize - 4, this.tileSize, 4);
                    
                    // Door center
                    ctx.fillStyle = '#4D3B6E';
                    ctx.fillRect(screenX + 8, screenY + 4, this.tileSize - 16, this.tileSize - 8);
                } else if (tile === 3) {
                    // Boss floor
                    ctx.fillStyle = '#3D1B5E';
                    ctx.fillRect(screenX, screenY, this.tileSize, this.tileSize);
                    
                    // Boss floor pattern
                    ctx.fillStyle = '#5D2B8E';
                    ctx.fillRect(screenX + 2, screenY + 2, 4, 4);
                    ctx.fillRect(screenX + 16, screenY + 12, 6, 6);
                    ctx.fillRect(screenX + 8, screenY + 22, 4, 4);
                }
            }
        }
    }

    drawMinimap(ctx, x, y, width, height, playerX, playerY) {
        const scaleX = width / (this.width * this.tileSize);
        const scaleY = height / (this.height * this.tileSize);
        const scale = Math.min(scaleX, scaleY);
        
        ctx.save();
        ctx.globalAlpha = 0.8;
        
        // Background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x, y, this.width * this.tileSize * scale + 4, this.height * this.tileSize * scale + 4);
        
        // Draw tiles
        for (let ty = 0; ty < this.height; ty++) {
            for (let tx = 0; tx < this.width; tx++) {
                const tile = this.tiles[ty][tx];
                if (tile !== 0) {
                    if (tile === 3) {
                        ctx.fillStyle = '#FF00FF';
                    } else if (tile === 2) {
                        ctx.fillStyle = '#7FFF00';
                    } else {
                        ctx.fillStyle = '#2D1B4E';
                    }
                    ctx.fillRect(
                        x + 2 + tx * this.tileSize * scale,
                        y + 2 + ty * this.tileSize * scale,
                        this.tileSize * scale,
                        this.tileSize * scale
                    );
                }
            }
        }
        
        // Draw player position
        ctx.fillStyle = Colors.ACCENT;
        ctx.beginPath();
        ctx.arc(x + 2 + playerX * scale, y + 2 + playerY * scale, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

window.GameMap = GameMap;
