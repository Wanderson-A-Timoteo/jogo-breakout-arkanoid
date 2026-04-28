// Aguarda o carregamento completo do DOM para iniciar
document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMENTOS DO DOM ---
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = document.getElementById('score');
    const levelEl = document.getElementById('level');
    const livesEl = document.getElementById('lives');
    
    // Modais e Botões
    const startScreen = document.getElementById('startScreen');
    const saveScoreScreen = document.getElementById('saveScoreScreen');
    const rankingScreen = document.getElementById('rankingScreen');
    const levelCompleteScreen = document.getElementById('levelCompleteScreen');
    
    const finalScoreEl = document.getElementById('finalScore');
    const playerNameInput = document.getElementById('playerNameInput');
    const rankingList = document.getElementById('rankingList');

    const startButton = document.getElementById('startButton');
    const saveScoreButton = document.getElementById('saveScoreButton');
    const rankingButton = document.getElementById('rankingButton');
    const closeRankingButton = document.getElementById('closeRankingButton');
    const nextLevelButton = document.getElementById('nextLevelButton');

    // --- EFEITOS SONOROS ---
    const sounds = {
        paddleHit: new Audio('audio/hit-da-bola.wav'),
        wallHit: new Audio('audio/paddle-border-hit.mp3'),
        brickHit: new Audio('audio/brick-hit.mp3'),
        gameOver: new Audio('audio/game-over.mp3')
    };

    function playSound(sound) {
        sound.currentTime = 0;
        sound.play();
    }

    // --- ESTADO DO JOGO ---
    let score = 0;
    let lives = 3;
    let level = 1;
    let bricks = [];
    let gameRunning = false;
    let ballOnPaddle = true;
    let rightPressed = false;
    let leftPressed = false;
    const RANKING_KEY = 'neonBreakoutRanking';

    // --- OBJETOS DO JOGO ---
    const ball = {
        x: canvas.width / 2,
        y: canvas.height - 50,
        dx: 4,
        dy: -4,
        radius: 10,
        color: '#00ffff'
    };
    const paddle = {
        x: (canvas.width - 120) / 2,
        y: canvas.height - 20,
        width: 120,
        height: 15,
        speed: 8,
        color: '#ff00ff'
    };
    const brickInfo = {
        rowCount: 5,
        columnCount: 9,
        width: 75,
        height: 20,
        padding: 10,
        offsetTop: 40,
        offsetLeft: 30,
        colors: ['#ff007f', '#00ff00', '#ffff00', '#00ffff', '#9d00ff']
    };
    const levels = [
        [[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1]],
        [[0,0,0,0,1,0,0,0,0],[0,0,0,1,1,1,0,0,0],[0,0,1,1,1,1,1,0,0],[0,1,1,1,1,1,1,1,0],[1,1,1,1,1,1,1,1,1]],
        [[1,1,1,1,1,1,1,1,1],[1,1,1,0,0,0,1,1,1],[1,1,0,0,0,0,0,1,1],[1,1,1,0,0,0,1,1,1],[1,1,1,1,1,1,1,1,1]]
    ];

    // --- LÓGICA DE RANKING (localStorage) ---
    function getRanking() {
        const ranking = localStorage.getItem(RANKING_KEY);
        return ranking ? JSON.parse(ranking) : [];
    }

    function saveScore(playerName, playerScore) {
        const ranking = getRanking();
        ranking.push({ name: playerName, score: playerScore });
        ranking.sort((a, b) => b.score - a.score);
        ranking.splice(10);
        localStorage.setItem(RANKING_KEY, JSON.stringify(ranking));
    }

    function displayRanking() {
        const ranking = getRanking();
        rankingList.innerHTML = '';
        if (ranking.length === 0) {
            rankingList.innerHTML = '<li><span>Nenhuma pontuação</span><span></span></li>';
        } else {
            ranking.forEach(item => {
                const li = document.createElement('li');
                li.innerHTML = `<span>${item.name}</span><span>${item.score}</span>`;
                rankingList.appendChild(li);
            });
        }
        rankingScreen.style.display = 'flex';
    }

    // --- FUNÇÕES DE DESENHO ---
    function createBricks() {
        bricks = [];
        const layout = levels[level - 1];
        if (!layout) {
            alert("VOCÊ VENCEU!");
            document.location.reload();
            return;
        }
        for (let r = 0; r < brickInfo.rowCount; r++) {
            bricks[r] = [];
            for (let c = 0; c < brickInfo.columnCount; c++) {
                if (layout[r][c] === 1) {
                    const brickX = c * (brickInfo.width + brickInfo.padding) + brickInfo.offsetLeft;
                    const brickY = r * (brickInfo.height + brickInfo.padding) + brickInfo.offsetTop;
                    bricks[r][c] = { x: brickX, y: brickY, status: 1, color: brickInfo.colors[r] };
                }
            }
        }
    }

    function drawBall() {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = ball.color;
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 12;
        ctx.shadowColor = ball.color;
    }

    function drawPaddle() {
        ctx.beginPath();
        ctx.rect(paddle.x, paddle.y, paddle.width, paddle.height);
        ctx.fillStyle = paddle.color;
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 12;
        ctx.shadowColor = paddle.color;
    }

    function drawBricks() {
        for (let r = 0; r < brickInfo.rowCount; r++) {
            for (let c = 0; c < brickInfo.columnCount; c++) {
                const b = bricks[r][c];
                if (b && b.status === 1) {
                    ctx.beginPath();
                    ctx.rect(b.x, b.y, brickInfo.width, brickInfo.height);
                    ctx.fillStyle = b.color;
                    ctx.fill();
                    ctx.closePath();
                    ctx.shadowBlur = 15;
                    ctx.shadowColor = b.color;
                }
            }
        }
    }

    // --- LÓGICA DO JOGO ---
    function collisionDetection() {
        let remainingBricks = 0;
        for (let r = 0; r < brickInfo.rowCount; r++) {
            for (let c = 0; c < brickInfo.columnCount; c++) {
                const b = bricks[r][c];
                if (b && b.status === 1) {
                    remainingBricks++;
                    if (ball.x > b.x && ball.x < b.x + brickInfo.width && ball.y > b.y && ball.y < b.y + brickInfo.height) {
                        ball.dy = -ball.dy;
                        b.status = 0;
                        score += 10;
                        playSound(sounds.brickHit);
                        updateUI();
                    }
                }
            }
        }
        if (remainingBricks === 0) {
            levelComplete();
        }
    }

    function moveBall() {
        if (ballOnPaddle) return;

        ball.x += ball.dx;
        ball.y += ball.dy;

        if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
            ball.dx = -ball.dx;
            playSound(sounds.wallHit);
        }
        if (ball.y - ball.radius < 0) {
            ball.dy = -ball.dy;
            playSound(sounds.wallHit);
        }
        if (ball.y + ball.radius > paddle.y && ball.x > paddle.x && ball.x < paddle.x + paddle.width) {
            ball.dy = -ball.dy;
            let deltaX = ball.x - (paddle.x + paddle.width / 2);
            ball.dx = deltaX * 0.2;
            playSound(sounds.paddleHit);
        }
        if (ball.y + ball.radius > canvas.height) {
            loseLife();
        }
    }

    function movePaddle() {
        if (rightPressed && paddle.x < canvas.width - paddle.width) {
            paddle.x += paddle.speed;
        } else if (leftPressed && paddle.x > 0) {
            paddle.x -= paddle.speed;
        }
    }

    // --- CONTROLES E EVENTOS ---
    function mouseMoveHandler(e) {
        const relativeX = e.clientX - canvas.offsetLeft;
        if (relativeX > 0 && relativeX < canvas.width) {
            paddle.x = relativeX - paddle.width / 2;
            if (paddle.x < 0) paddle.x = 0;
            if (paddle.x + paddle.width > canvas.width) paddle.x = canvas.width - paddle.width;
        }
    }

    function launchBall() {
        if (ballOnPaddle) {
            ballOnPaddle = false;
        }
    }

    function keyDownHandler(e) {
        if (e.key === 'Right' || e.key === 'ArrowRight') {
            rightPressed = true;
        } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
            leftPressed = true;
        } else if (e.key === ' ' || e.key === 'Spacebar') {
            e.preventDefault();
            launchBall();
        }
    }

    function keyUpHandler(e) {
        if (e.key === 'Right' || e.key === 'ArrowRight') {
            rightPressed = false;
        } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
            leftPressed = false;
        }
    }

    // --- GERENCIAMENTO DE ESTADO DO JOGO ---
    function resetPositions() {
        ballOnPaddle = true;
        paddle.x = (canvas.width - paddle.width) / 2;
        ball.x = paddle.x + paddle.width / 2;
        ball.y = paddle.y - ball.radius;
        ball.dx = 4;
        ball.dy = -4;
    }

    function loseLife() {
        lives--;
        updateUI();
        if (lives <= 0) {
            gameOver();
        } else {
            resetPositions();
        }
    }

    function gameOver() {
        gameRunning = false;
        finalScoreEl.textContent = score;
        saveScoreScreen.style.display = 'flex';
        playSound(sounds.gameOver);
    }

    function levelComplete() {
        gameRunning = false;
        levelCompleteScreen.style.display = 'flex';
    }

    function nextLevel() {
        level++;
        if (level > levels.length) {
            alert("PARABÉNS, VOCÊ COMPLETOU TODOS OS NÍVEIS!");
            document.location.reload();
        } else {
            levelCompleteScreen.style.display = 'none';
            createBricks();
            resetPositions();
            updateUI();
            gameRunning = true;
            draw();
        }
    }

    function updateUI() {
        scoreEl.textContent = score;
        livesEl.textContent = lives;
        levelEl.textContent = level;
    }

    function startGame() {
        startScreen.style.display = 'none';
        score = 0;
        lives = 3;
        level = 1;
        createBricks();
        resetPositions();
        updateUI();
        gameRunning = true;
        draw();
    }

    // --- LOOP PRINCIPAL ---
    function draw() {
        if (!gameRunning) return;

        ctx.shadowBlur = 0;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        drawBricks();
        drawPaddle();
        drawBall();
        
        collisionDetection();
        moveBall();
        movePaddle();

        if (ballOnPaddle) {
            ball.x = paddle.x + paddle.width / 2;
        }

        requestAnimationFrame(draw);
    }

    // --- EVENT LISTENERS ---
    startButton.addEventListener('click', startGame);
    nextLevelButton.addEventListener('click', nextLevel);
    canvas.addEventListener('click', launchBall);
    document.addEventListener('keydown', keyDownHandler);
    document.addEventListener('keyup', keyUpHandler);
    document.addEventListener('mousemove', mouseMoveHandler);

    // Listeners do Ranking
    rankingButton.addEventListener('click', () => {
        startScreen.style.display = 'none';
        displayRanking();
    });
    closeRankingButton.addEventListener('click', () => {
        rankingScreen.style.display = 'none';
        startScreen.style.display = 'flex';
    });
    saveScoreButton.addEventListener('click', () => {
        const playerName = playerNameInput.value.trim();
        if (playerName) {
            saveScore(playerName, score);
            saveScoreScreen.style.display = 'none';
            displayRanking();
        } else {
            alert("Por favor, digite um nome!");
        }
    });

    // Inicialização
    updateUI();
});
