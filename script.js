const canvas = document.getElementById("enduroCanvas");
const ctx = canvas.getContext("2d");

// Configurações do Jogo
let gameState = "START"; // START, PLAYING, GAMEOVER
let score = 0;
let carsPassed = 0;
let dayCycle = 0; // Controla Dia, Pôr do Sol, Noite, Neblina
let speed = 6;
let maxSpeed = 16;
let roadCurve = 0;
let targetCurve = 0;
let frameCount = 0;

// Carro do Jogador
const player = {
    x: 0, // Posição relativa ao centro da pista (-1 a 1)
    width: 36,
    height: 22,
    color: "#ffffff"
};

// Carros Adversários
let enemies = [];
const enemyColors = ["#ff3b30", "#ffcc00", "#34c759", "#5ac8fa", "#af52de"];

// Controles
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    ArrowDown: false,
    Enter: false
};

window.addEventListener("keydown", (e) => {
    if (keys.hasOwnProperty(e.code)) {
        keys[e.code] = true;
        // Evita rolar a página com as setas
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
            e.preventDefault();
        }
    }
    if (e.code === "Enter" && (gameState === "START" || gameState === "GAMEOVER")) {
        resetGame();
    }
});

window.addEventListener("keyup", (e) => {
    if (keys.hasOwnProperty(e.code)) {
        keys[e.code] = false;
    }
});

// Clique no canvas também inicia/reinicia o jogo
canvas.addEventListener("click", () => {
    if (gameState === "START" || gameState === "GAMEOVER") {
        resetGame();
    }
});

function resetGame() {
    score = 0;
    carsPassed = 0;
    speed = 6;
    player.x = 0;
    enemies = [];
    roadCurve = 0;
    targetCurve = 0;
    frameCount = 0;
    gameState = "PLAYING";
}

// Paleta de cores baseada no ciclo do dia (Estilo Enduro)
function getEnvironmentColors() {
    const cycle = Math.floor(carsPassed / 15) % 4;
    if (cycle === 0) {
        // Dia
        return { sky: "#3b82f6", ground: "#15803d", road: "#374151", stripe: "#ffffff", fog: false };
    } else if (cycle === 1) {
        // Pôr do sol
        return { sky: "#ea580c", ground: "#713f12", road: "#1f2937", stripe: "#fbbf24", fog: false };
    } else if (cycle === 2) {
        // Noite
        return { sky: "#090d16", ground: "#05070a", road: "#111827", stripe: "#4b5563", fog: false };
    } else {
        // Neblina
        return { sky: "#9ca3af", ground: "#4b5563", road: "#374151", stripe: "#d1d5db", fog: true };
    }
}

function spawnEnemy() {
    if (enemies.length < 4 && Math.random() < 0.03) {
        // Evita nascer colado em outro carro
        if (enemies.some(e => e.z < 0.25)) return;

        enemies.push({
            lane: (Math.random() * 1.4) - 0.7, // Entre -0.7 e 0.7 na pista
            z: 0.01, // 0 = horizonte, 1 = base da tela
            speedOffset: Math.random() * 2 + 1,
            color: enemyColors[Math.floor(Math.random() * enemyColors.length)]
        });
    }
}

function update() {
    if (gameState !== "PLAYING") return;

    frameCount++;

    // Aceleração e Freio
    if (keys.ArrowUp) {
        speed = Math.min(maxSpeed, speed + 0.15);
    } else if (keys.ArrowDown) {
        speed = Math.max(3, speed - 0.25);
    } else {
        // Velocidade de cruzeiro aumenta conforme passa carros
        let baseSpeed = 6 + Math.min(6, carsPassed * 0.05);
        speed += (baseSpeed - speed) * 0.05;
    }

    // Movimento lateral do jogador
    const steerSpeed = 0.035;
    if (keys.ArrowLeft) player.x -= steerSpeed;
    if (keys.ArrowRight) player.x += steerSpeed;

    // Força centrífuga nas curvas
    player.x -= roadCurve * (speed * 0.0012);

    // Limites da pista (desacelera na grama)
    if (player.x < -1.15) {
        player.x = -1.15;
        speed = Math.max(3, speed - 0.3);
    }
    if (player.x > 1.15) {
        player.x = 1.15;
        speed = Math.max(3, speed - 0.3);
    }

    // Curvas aleatórias da estrada
    if (frameCount % 180 === 0) {
        targetCurve = (Math.random() * 2 - 1) * 1.2;
    }
    roadCurve += (targetCurve - roadCurve) * 0.015;

    // Atualiza inimigos
    spawnEnemy();
    for (let i = enemies.length - 1; i >= 0; i--) {
        let e = enemies[i];
        // Aproxima o carro baseado na diferença de velocidade
        let relativeSpeed = (speed - e.speedOffset) * 0.0018;
        e.z += relativeSpeed;

        // Colisão (quando o inimigo está próximo da linha do jogador: z entre 0.82 e 0.96)
        if (e.z > 0.82 && e.z < 0.95) {
            if (Math.abs(player.x - e.lane) < 0.24) {
                gameState = "GAMEOVER";
            }
        }

        // Ultrapassagem concluída
        if (e.z >= 1.1) {
            enemies.splice(i, 1);
            carsPassed++;
            score += 10;
        }
    }

    score += Math.floor(speed * 0.1);
}

// Função para desenhar carros estilo Atari 2600
function drawCar(x, y, width, height, color, isNight) {
    // Corpo principal
    ctx.fillStyle = color;
    ctx.fillRect(x - width / 2, y - height, width, height * 0.7);

    // Teto/Cabine
    ctx.fillStyle = isNight ? "#111" : "rgba(0,0,0,0.35)";
    ctx.fillRect(x - width * 0.3, y - height * 1.25, width * 0.6, height * 0.35);

    // Pneus
    ctx.fillStyle = "#000000";
    const wheelW = width * 0.22;
    const wheelH = height * 0.45;
    ctx.fillRect(x - width / 2 - wheelW * 0.4, y - wheelH, wheelW, wheelH);
    ctx.fillRect(x + width / 2 - wheelW * 0.6, y - wheelH, wheelW, wheelH);

    // Lanternas traseiras (brilham à noite)
    ctx.fillStyle = isNight ? "#ff0000" : "#990000";
    ctx.fillRect(x - width * 0.4, y - height * 0.65, width * 0.2, height * 0.2);
    ctx.fillRect(x + width * 0.2, y - height * 0.65, width * 0.2, height * 0.2);
}

function draw() {
    const env = getEnvironmentColors();
    const isNight = env.sky === "#090d16";
    const horizonY = 170;

    // 1. Céu e Chão
    ctx.fillStyle = env.sky;
    ctx.fillRect(0, 0, canvas.width, horizonY);

    ctx.fillStyle = env.ground;
    ctx.fillRect(0, horizonY, canvas.width, canvas.height - horizonY);

    // Montanhas no horizonte
    ctx.fillStyle = isNight ? "#1e293b" : "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(80, horizonY - 35);
    ctx.lineTo(170, horizonY);
    ctx.lineTo(270, horizonY - 45);
    ctx.lineTo(360, horizonY - 15);
    ctx.lineTo(400, horizonY);
    ctx.fill();

    // 2. Renderização da Pista em Perspectiva (Linha por linha)
    const roadHeight = canvas.height - horizonY;
    for (let y = 0; y < roadHeight; y++) {
        let perspective = y / roadHeight; // 0 no horizonte, 1 na base
        let screenY = horizonY + y;

        // Largura da pista cresce conforme chega perto
        let roadWidth = 30 + perspective * 320;

        // Deslocamento da curva
        let curveOffset = roadCurve * Math.pow(1 - perspective, 2) * 140;
        let centerX = (canvas.width / 2) + curveOffset;

        // Efeito de movimento nas faixas
        let stripePhase = Math.floor((perspective * 15) - (frameCount * speed * 0.04));
        let isStripe = (stripePhase % 2 === 0);

        // Bordas (Zebras)
        ctx.fillStyle = isStripe ? "#ef4444" : "#ffffff";
        ctx.fillRect(centerX - roadWidth / 2 - (4 + perspective * 10), screenY, roadWidth + (8 + perspective * 20), 1);

        // Asfalto
        ctx.fillStyle = env.road;
        ctx.fillRect(centerX - roadWidth / 2, screenY, roadWidth, 1);

        // Faixa central tracejada
        if (isStripe) {
            ctx.fillStyle = env.stripe;
            let lineW = 2 + perspective * 4;
            ctx.fillRect(centerX - lineW / 2, screenY, lineW, 1);
        }
    }

    // 3. Carros Adversários (ordenados do mais distante para o mais próximo)
    enemies.sort((a, b) => a.z - b.z);
    for (let e of enemies) {
        if (e.z < 0) continue;
        let perspective = e.z;
        let screenY = horizonY + perspective * roadHeight;
        let roadWidth = 30 + perspective * 320;
        let curveOffset = roadCurve * Math.pow(1 - perspective, 2) * 140;
        let centerX = (canvas.width / 2) + curveOffset;

        let enemyX = centerX + e.lane * (roadWidth * 0.42);
        let w = 10 + perspective * 36;
        let h = 6 + perspective * 22;

        drawCar(enemyX, screenY, w, h, e.color, isNight);
    }

    // 4. Efeito de Neblina (se ativo)
    if (env.fog) {
        ctx.fillStyle = "rgba(209, 213, 219, 0.45)";
        ctx.fillRect(0, horizonY, canvas.width, 140);
    }

    // 5. Carro do Jogador
    let playerScreenY = canvas.height - 35;
    let playerScreenX = (canvas.width / 2) + player.x * 135;
    drawCar(playerScreenX, playerScreenY, player.width, player.height, player.color, isNight);

    // 6. Painel / HUD (Placar estilo Atari)
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(10, 10, canvas.width - 20, 42);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 16px 'Courier New', monospace";
    ctx.textAlign = "left";
    ctx.fillText(`PONTOS: ${score}`, 22, 36);

    ctx.textAlign = "right";
    ctx.fillStyle = "#34d399";
    ctx.fillText(`CARROS: ${carsPassed}`, canvas.width - 22, 36);

    // 7. Telas de Início e Game Over
    if (gameState === "START" || gameState === "GAMEOVER") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.textAlign = "center";
        ctx.fillStyle = gameState === "GAMEOVER" ? "#ef4444" : "#fbbf24";
        ctx.font = "bold 36px 'Courier New', monospace";
        ctx.fillText(gameState === "GAMEOVER" ? "FIM DE JOGO" : "ENDURO JS", canvas.width / 2, 210);

        if (gameState === "GAMEOVER") {
            ctx.fillStyle = "#ffffff";
            ctx.font = "18px 'Courier New', monospace";
            ctx.fillText(`Carros ultrapassados: ${carsPassed}`, canvas.width / 2, 255);
            ctx.fillText(`Pontuação final: ${score}`, canvas.width / 2, 285);
        }

        ctx.fillStyle = "#34d399";
        ctx.font = "bold 16px 'Courier New', monospace";


        ctx.fillText("Pressione ENTER ou Clique para jogar", canvas.width / 2, 340);
}
}
function gameLoop() {
update();
draw();
requestAnimationFrame(gameLoop);
}
// Inicia o loop do jogo
gameLoop();
