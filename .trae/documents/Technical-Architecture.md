# 地牢肉鸽 - 技术架构文档

## 1. 架构设计

```mermaid
graph TB
    subgraph 前端层
        A[HTML5 Canvas 渲染]
        B[游戏状态管理]
        C[用户输入处理]
    end

    subgraph 游戏引擎层
        D[物理引擎]
        E[碰撞检测系统]
        F[对象池管理]
    end

    subgraph 游戏逻辑层
        G[角色控制器]
        H[武器系统]
        I[敌人AI]
        J[地图生成器]
        K[BOSS控制器]
    end

    subgraph 资源管理层
        L[精灵图管理]
        M[音效管理]
        N[动画系统]
    end

    A --> D
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    F --> H
    F --> I
    G --> J
    H --> J
    I --> J
    J --> K
    L --> A
    M --> L
    N --> L
```

## 2. 技术选型

| 类别 | 技术 | 说明 |
|------|------|------|
| 渲染 | HTML5 Canvas 2D | 轻量级，适合2D游戏 |
| 语言 | JavaScript (ES6+) | 原生支持，无需构建 |
| 样式 | CSS3 | UI界面美化 |
| 音频 | Web Audio API | 游戏音效播放 |
| 动画 | requestAnimationFrame | 60FPS游戏循环 |

## 3. 核心模块设计

### 3.1 游戏循环

```
┌─────────────────────────────────────┐
│           Game Loop (60 FPS)        │
├─────────────────────────────────────┤
│  1. 处理输入 (Input)                 │
│  2. 更新游戏逻辑 (Update)            │
│     - 移动、动画、碰撞、武器、AI     │
│  3. 渲染画面 (Render)                │
│     - 背景、地图、敌人、玩家、子弹   │
│     - UI层（血条、武器栏、小地图）   │
│  4. 清理对象 (Cleanup)               │
└─────────────────────────────────────┘
```

### 3.2 碰撞检测系统

- 使用 AABB (Axis-Aligned Bounding Box) 矩形碰撞检测
- 分层检测：玩家-敌人、玩家-敌人子弹、玩家-环境、敌人-玩家子弹
- 对象池复用，减少GC压力

### 3.3 地图生成器

- 程序化房间生成算法
- 使用二叉树或随机连接方式
- 保证关键路径可达性
- 房间类型随机分配

### 3.4 武器系统

每种武器继承基类 `Weapon`，实现各自的行为：

| 武器类 | 射击模式 | 冷却时间 | 伤害 | 特殊 |
|--------|----------|----------|------|------|
| Pistol | 单发 | 300ms | 10 | 精准 |
| DualPistol | 双发 | 350ms | 8x2 | 散射 |
| Shotgun | 5连散射 | 800ms | 6x5 | 近距离 |
| SMG | 连发 | 100ms | 5 | 高速 |
| Laser | 穿透 | 200ms | 3 | 穿透 |
| Rocket | 爆炸 | 1200ms | 40 | AOE |
| MagicStaff | 魔法球 | 400ms | 15 | 追踪 |
| Turret | 旋转 | 持续 | 2 | 自动 |

### 3.5 敌人AI系统

- 状态机：巡逻 → 发现玩家 → 追击 → 攻击 → 死亡
- 每种敌人有独特的行为模式
- BOSS使用多阶段攻击模式

### 3.6 对象池管理

- 子弹池：预创建100个子弹对象
- 敌人池：预创建50个敌人对象
- 粒子池：预创建200个粒子对象
- 动态扩容机制

## 4. 数据结构

### 4.1 游戏状态

```javascript
GameState = {
    screen: 'title' | 'playing' | 'paused' | 'gameover' | 'victory',
    level: number,
    score: number,
    coins: number,
    player: Player,
    currentRoom: Room,
    enemies: Enemy[],
    bullets: Bullet[],
    items: Item[]
}
```

### 4.2 玩家数据

```javascript
Player = {
    x: number,
    y: number,
    width: number,
    height: number,
    health: number,
    maxHealth: number,
    speed: number,
    weapons: Weapon[],
    currentWeaponIndex: number,
    invincible: boolean,
    invincibleTimer: number
}
```

### 4.3 武器数据

```javascript
Weapon = {
    name: string,
    damage: number,
    fireRate: number,
    bulletSpeed: number,
    bulletCount: number,
    spread: number,
    range: number,
    pierce: boolean,
    explosive: boolean
}
```

## 5. 文件结构

```
/workspace/
├── index.html          # 游戏主页面
├── css/
│   └── style.css       # 样式文件
├── js/
│   ├── main.js         # 游戏入口
│   ├── game.js         # 游戏主逻辑
│   ├── player.js       # 玩家控制
│   ├── weapons.js      # 武器系统
│   ├── enemies.js      # 敌人系统
│   ├── map.js          # 地图生成
│   ├── collision.js    # 碰撞检测
│   ├── particles.js    # 粒子系统
│   ├── ui.js           # UI渲染
│   ├── audio.js        # 音效管理
│   └── utils.js        # 工具函数
└── assets/             # 资源文件夹（可选）
```

## 6. 渲染层次

| 层级 | 内容 | 说明 |
|------|------|------|
| 0 | 背景层 | 房间背景、墙壁 |
| 1 | 地板层 | 地板纹理、装饰 |
| 2 | 物品层 | 拾取物、金币 |
| 3 | 敌人层 | 敌人及其子弹 |
| 4 | 玩家层 | 玩家及其子弹 |
| 5 | 粒子层 | 特效、爆炸 |
| 6 | UI层 | 血条、小地图等 |

## 7. 输入处理

```javascript
InputState = {
    keys: {
        w: boolean,
        a: boolean,
        s: boolean,
        d: boolean,
        space: boolean,
        e: boolean,
        escape: boolean
    },
    mouse: {
        x: number,
        y: number,
        leftDown: boolean
    }
}
```

- 键盘事件：keydown/keyup 更新按键状态
- 鼠标事件：mousemove 更新位置，mousedown/mouseup 更新射击状态
- 所有输入在游戏循环中统一处理

## 8. 性能优化策略

1. **对象池**：避免频繁创建/销毁对象
2. **脏矩形渲染**：只重绘变化区域（可选）
3. **空间分区**：四叉树优化大量敌人碰撞检测
4. **离屏Canvas**：预渲染静态元素
5. **requestAnimationFrame**：保证流畅动画
6. **批量绘制**：相同类型的精灵批量渲染
