document.addEventListener('DOMContentLoaded', () => {
    const board = document.getElementById('game-board');
    const healthSpan = document.getElementById('health');
    const strengthSpan = document.getElementById('strength');
    const gameOverDiv = document.getElementById('game-over');
    const graceMovesSpan = document.getElementById('grace-moves');
    const graceMovesCountSpan = document.getElementById('grace-moves-count');

    const GRID_SIZE = 20;
    const ENEMY_COUNT = 3;
    const STAR_COUNT = 3;
    const HEART_COUNT = 3;
    const LAST_STAND_MOVES = 3;

    const EMOJIS = {
        player: ['😀', '😎', '🤓', '🥳', '🤠'],
        enemy: ['👹', '👺', '👿', '💀', '👽'],
        star: '⭐',
        heart: '❤️',
        deadEnemy: '☠️'
    };

    let gameState = {};

    function getRandomPosition() {
        return {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
    }

    function isOccupied(pos, entities) {
        return entities.some(e => e.x === pos.x && e.y === pos.y);
    }

    function getUniquePosition(allEntities) {
        let pos;
        do {
            pos = getRandomPosition();
        } while (isOccupied(pos, allEntities));
        return pos;
    }

    function init() {
        const playerEmoji = EMOJIS.player[Math.floor(Math.random() * EMOJIS.player.length)];
        const allEntities = [];

        gameState = {
            player: {
                ...getUniquePosition(allEntities),
                health: 10,
                strength: 10,
                emoji: playerEmoji,
                graceMoves: null
            },
            enemies: [],
            stars: [],
            hearts: [],
            gameOver: false,
        };
        allEntities.push(gameState.player);

        for (let i = 0; i < ENEMY_COUNT; i++) {
            const enemy = {
                ...getUniquePosition(allEntities),
                health: 3,
                strength: 3,
                emoji: EMOJIS.enemy[Math.floor(Math.random() * EMOJIS.enemy.length)]
            };
            gameState.enemies.push(enemy);
            allEntities.push(enemy);
        }

        for (let i = 0; i < STAR_COUNT; i++) {
            const star = getUniquePosition(allEntities);
            gameState.stars.push(star);
            allEntities.push(star);
        }

        for (let i = 0; i < HEART_COUNT; i++) {
            const heart = getUniquePosition(allEntities);
            gameState.hearts.push(heart);
            allEntities.push(heart);
        }

        render();
    }

    function render() {
        board.innerHTML = '';
        const entityMap = new Map();

        // Add entities to map for quick lookup
        entityMap.set(`${gameState.player.x},${gameState.player.y}`, gameState.player.emoji);
        gameState.enemies.forEach(e => entityMap.set(`${e.x},${e.y}`, e.emoji));
        gameState.stars.forEach(s => entityMap.set(`${s.x},${s.y}`, EMOJIS.star));
        gameState.hearts.forEach(h => entityMap.set(`${h.x},${h.y}`, EMOJIS.heart));

        for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.textContent = entityMap.get(`${x},${y}`) || '';
                board.appendChild(cell);
            }
        }

        healthSpan.textContent = gameState.player.health;
        strengthSpan.textContent = gameState.player.strength;

        if (gameState.player.graceMoves !== null) {
            graceMovesSpan.classList.remove('hidden');
            graceMovesCountSpan.textContent = gameState.player.graceMoves;
        } else {
            graceMovesSpan.classList.add('hidden');
        }

        if (gameState.gameOver) {
            gameOverDiv.classList.remove('hidden');
        } else {
            gameOverDiv.classList.add('hidden');
        }
    }

    function checkItemCollisions() {
        // Check for stars
        const starIndex = gameState.stars.findIndex(s => s.x === gameState.player.x && s.y === gameState.player.y);
        if (starIndex > -1) {
            gameState.player.strength++;
            gameState.stars.splice(starIndex, 1);
            const allEntities = [gameState.player, ...gameState.enemies, ...gameState.stars, ...gameState.hearts];
            gameState.stars.push(getUniquePosition(allEntities));
        }

        // Check for hearts
        const heartIndex = gameState.hearts.findIndex(h => h.x === gameState.player.x && h.y === gameState.player.y);
        if (heartIndex > -1) {
            gameState.player.health++;
            gameState.hearts.splice(heartIndex, 1);
            const allEntities = [gameState.player, ...gameState.enemies, ...gameState.stars, ...gameState.hearts];
            gameState.hearts.push(getUniquePosition(allEntities));

            // If player was in last stand, collecting a heart saves them
            if (gameState.player.graceMoves !== null) {
                gameState.player.graceMoves = null;
            }
        }
    }

    function checkEnemyItemCollision(enemy) {
        // Check for stars
        const starIndex = gameState.stars.findIndex(s => s.x === enemy.x && s.y === enemy.y);
        if (starIndex > -1) {
            enemy.strength++;
            gameState.stars.splice(starIndex, 1);
            const allEntities = [gameState.player, ...gameState.enemies, ...gameState.stars, ...gameState.hearts];
            gameState.stars.push(getUniquePosition(allEntities));
        }

        // Check for hearts
        const heartIndex = gameState.hearts.findIndex(h => h.x === enemy.x && h.y === enemy.y);
        if (heartIndex > -1) {
            enemy.health++;
            gameState.hearts.splice(heartIndex, 1);
            const allEntities = [gameState.player, ...gameState.enemies, ...gameState.stars, ...gameState.hearts];
            gameState.hearts.push(getUniquePosition(allEntities));
        }
    }

    function moveEnemies() {
        if (gameState.gameOver) return;

        gameState.enemies.forEach(enemy => {
            const directions = [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }];
            const randomDirection = directions[Math.floor(Math.random() * directions.length)];

            const newX = enemy.x + randomDirection.x;
            const newY = enemy.y + randomDirection.y;

            // Check boundaries
            if (newX < 0 || newX >= GRID_SIZE || newY < 0 || newY >= GRID_SIZE) {
                return; // Invalid move
            }

            // Check for collisions with player or other enemies
            const allCharacters = [gameState.player, ...gameState.enemies];
            if (isOccupied({ x: newX, y: newY }, allCharacters.filter(e => e !== enemy))) {
                return; // Blocked
            }

            // Move the enemy
            enemy.x = newX;
            enemy.y = newY;

            checkEnemyItemCollision(enemy);
        });

        render();
    }

    function handleCombat(enemyIndex) {
        const enemy = gameState.enemies[enemyIndex];

        // Exchange damage
        enemy.health -= gameState.player.strength;
        gameState.player.health -= enemy.strength;

        // Check if enemy is defeated
        if (enemy.health <= 0) {
            const defeatedEnemy = gameState.enemies.splice(enemyIndex, 1)[0];

            // Remove any other item at the location to make way for the star
            gameState.stars = gameState.stars.filter(s => s.x !== defeatedEnemy.x || s.y !== defeatedEnemy.y);
            gameState.hearts = gameState.hearts.filter(h => h.x !== defeatedEnemy.x || h.y !== defeatedEnemy.y);

            // Add a star where the enemy died
            gameState.stars.push({ x: defeatedEnemy.x, y: defeatedEnemy.y });
        }
    }

    function checkGameOver() {
        // If player is in last stand and runs out of moves, game over.
        if (gameState.player.graceMoves !== null && gameState.player.graceMoves <= 0) {
            gameState.gameOver = true;
            return;
        }

        // If player's health drops to 0, initiate last stand.
        if (gameState.player.health <= 0 && gameState.player.graceMoves === null) {
            gameState.player.health = 0; // Don't show negative health
            gameState.player.graceMoves = LAST_STAND_MOVES;
        }
    }

    function handleKeyPress(event) {
        if (gameState.gameOver) return;

        const originalPosition = { x: gameState.player.x, y: gameState.player.y };
        let newX = originalPosition.x;
        let newY = originalPosition.y;
        const key = event.key;

        switch (key) {
            case 'ArrowUp':
                newY = Math.max(0, newY - 1);
                break;
            case 'ArrowDown':
                newY = Math.min(GRID_SIZE - 1, newY + 1);
                break;
            case 'ArrowLeft':
                newX = Math.max(0, newX - 1);
                break;
            case 'ArrowRight':
                newX = Math.min(GRID_SIZE - 1, newX + 1);
                break;
            default:
                return; // Ignore other keys
        }

        if (newX === originalPosition.x && newY === originalPosition.y) {
            return; // Player didn't try to move
        }

        // A move is attempted. If in last stand, decrement moves.
        if (gameState.player.graceMoves !== null) {
            gameState.player.graceMoves--;
        }

        const enemyIndex = gameState.enemies.findIndex(e => e.x === newX && e.y === newY);

        if (enemyIndex > -1) {
            // Combat initiated
            handleCombat(enemyIndex);
        } else {
            // No combat, move player
            gameState.player.x = newX;
            gameState.player.y = newY;
            checkItemCollisions();
        }

        checkGameOver();
        render();
    }

    init();
    document.addEventListener('keydown', handleKeyPress);
    setInterval(moveEnemies, 1000); // Move enemies every second
});
