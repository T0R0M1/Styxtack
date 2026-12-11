import { createCardManager } from "./cards.js";
import { getWeightedStone } from "./stones.js";

const river = document.getElementById("river");
const tower = document.getElementById("tower");
const towerArea = document.getElementById("towerArea");
const heightDisplay = document.getElementById("heightDisplay");
const heightDisplayNumber = document.getElementById("heightDisplayNumber");
const titleScreen = document.getElementById("titleScreen");
const resultScreen = document.getElementById("resultScreen");
const resultHeight = document.getElementById("resultHeight");
const resultRecord = document.getElementById("resultRecord");
const resultRecordLabel = document.getElementById("resultRecordLabel");
const resultRecordValue = document.getElementById("resultRecordValue");
const resultComparison = document.getElementById("resultComparison");
const resultTower = document.getElementById("resultTower");
const resultTowerFrame = document.getElementById("resultTowerFrame");
const resultActions = document.querySelector(".result-actions");
const game = document.getElementById("game");
const BASE_GAME_HEIGHT = 720;
const BASE_SPAWN_INTERVAL = 800;
const INITIAL_SPEED = 190;
const SPEED_PER_STONE = 0.05;
const TARGET_TOWER_HEIGHT_CM = 1000;
const AVERAGE_TOWER_PIXELS_PER_CM = 3.55;
const TOWER_HEIGHT_SCALE_MULTIPLIER = 2;
const RESULT_ACTIONS_RESERVED_HEIGHT = 64;
const KANABOU_CHANCE_START = 0.1;
const KANABOU_CHANCE_PER_STONE = 0.001;
const KANABOU_CHANCE_MAX = 0.3;

let gameScale = 1;
let towerHeightScale = 0.1;
let stones = [];
let totalHeight = 0;
let currentSpeed = INITIAL_SPEED;
let spawnTimer = 0;
let lastTime = 0;
let running = false;
let animationId = null;
let bestRecord = 0;

try {
    bestRecord = Number(localStorage.getItem("sai-no-kawara-best")) || 0;
} catch (error) {
    bestRecord = 0;
}

const cardManager = createCardManager({
    river,
    getStone: () => getWeightedStone(stones.length),
    getSpeed: () => currentSpeed,
    isRunning: () => running,
    onStoneSelected: addStone,
    onKanabouSelected: finishGame
});

function addStone(stoneData, pickupPosition) {
    const stone = document.createElement("div");
    stone.className = "stone";
    const width = stoneData.width;
    const thickness = stoneData.thickness;

    stone.style.setProperty("--stone-width", width + "px");
    stone.style.setProperty("--stone-height", thickness + "px");
    stone.style.setProperty("--stone-color", stoneData.color);

    const offset = Math.random() * 16 - 8;
    const rotation = Math.random() * 3 - 1.5;
    stone.style.transform =
        `translateX(calc(${offset}px * var(--game-scale) * var(--tower-width-scale))) rotate(${rotation}deg)`;

    tower.appendChild(stone);

    stones.push({
        element: stone,
        height: stoneData.height,
        width: width,
        thickness: thickness,
        color: stoneData.color,
        offset: offset,
        rotation: rotation
    });

    const previousHeight = totalHeight;
    totalHeight += stoneData.height;

    updateHeight(previousHeight);
    updateTowerPosition();
    showPickupLabel(stoneData, pickupPosition);
    hideTitle();
}

function showPickupLabel(stoneData, position) {
    const label = document.createElement("div");
    label.className = "pickup-label";
    label.textContent = `${stoneData.name} ${stoneData.height} cm`;
    label.style.left = `${position.x + stoneData.width * gameScale / 2}px`;
    label.style.top = `${position.y - 12 * gameScale}px`;
    river.appendChild(label);
    label.addEventListener("animationend", () => label.remove(), { once: true });
}

function formatHeight(cm) {
    return `${cm} cm`;
}

function updateHeight(previousHeight = totalHeight) {
    heightDisplayNumber.textContent = String(totalHeight);
    heightDisplay.setAttribute("aria-label", formatHeight(totalHeight));

    const crossedFixedMilestone =
        (previousHeight < 100 && totalHeight >= 100) ||
        (previousHeight < 500 && totalHeight >= 500);
    const crossedDoublingMilestone = (() => {
        for (let milestone = 1000; milestone <= totalHeight; milestone *= 2) {
            if (previousHeight < milestone) return true;
        }
        return false;
    })();

    if (crossedFixedMilestone || crossedDoublingMilestone) {
        heightDisplay.classList.remove("milestone");
        void heightDisplay.offsetWidth;
        heightDisplay.classList.add("milestone");
    }
}

function updateTowerPosition() {
    const visibleHeightPx = towerArea.clientHeight;

    const naturalHeight = stones.reduce(
        (sum, stone) =>
            sum + (stone.thickness - 3) * gameScale * towerHeightScale,
        0
    );

    const scrollAmount = Math.max(
        0,
        naturalHeight - visibleHeightPx + 50 * gameScale
    );

    tower.style.bottom = -scrollAmount + "px";
}

function spawnCard() {
    const height = river.clientHeight - Math.max(44, 130 * gameScale);
    const y = Math.random() * Math.max(0, height);
    const x = river.clientWidth + 110 * gameScale;

    const kanabouChance = Math.min(
        KANABOU_CHANCE_START + stones.length * KANABOU_CHANCE_PER_STONE,
        KANABOU_CHANCE_MAX
    );
    const type = Math.random() < kanabouChance ? "kanabou" : "stone";
    cardManager.spawn(type, x, y);
}

function updateGame(deltaTime) {
    if (!running) return;

    const speedMultiplier = 1 + stones.length * SPEED_PER_STONE;

    currentSpeed = INITIAL_SPEED * gameScale * speedMultiplier;

    const spawnInterval =
        BASE_SPAWN_INTERVAL /
        (speedMultiplier * Math.sqrt(Math.max(1, gameScale)));

    spawnTimer += deltaTime * 1000;

    if (spawnTimer >= spawnInterval) {
        spawnTimer -= spawnInterval;
        spawnCard();
    }

    cardManager.update(deltaTime);
}

function gameLoop(timestamp) {
    if (!running) return;

    if (!lastTime) lastTime = timestamp;

    const deltaTime = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    updateGame(deltaTime);
    animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
    if (animationId) cancelAnimationFrame(animationId);

    titleScreen.classList.remove("hidden", "leaving");
    titleScreen.classList.add("visible");
    cardManager.clear();
    river.querySelectorAll(".pickup-label").forEach(label => label.remove());
    stones = [];
    tower.classList.add("no-scroll-transition");
    tower.innerHTML = "";
    tower.style.bottom = "0px";

    totalHeight = 0;
    currentSpeed = INITIAL_SPEED * gameScale;
    spawnTimer = 0;
    lastTime = 0;
    running = true;

    resultScreen.classList.remove("visible");
    updateHeight();
    requestAnimationFrame(() => {
        tower.classList.remove("no-scroll-transition");
    });

    const riverWidth = river.clientWidth;
    const riverHeight = river.clientHeight;

    for (let i = 0; i < 14; i++) {
        const x = 30 * gameScale +
                Math.random() * Math.max(0, riverWidth - 340 * gameScale);
        const y = Math.random() *
                Math.max(0, riverHeight - Math.max(44, 130 * gameScale));
        cardManager.spawn("stone", x, y);
    }

    animationId = requestAnimationFrame(gameLoop);
}

function fitResultHeight() {
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    const maxFontSize = Math.max(
        1,
        window.innerHeight * (portrait ? 0.4 : 1 / 3)
    );
    resultHeight.style.fontSize = `${maxFontSize}px`;

    const availableWidth = resultTowerFrame.clientWidth * 0.92;
    const textWidth = resultHeight.getBoundingClientRect().width;

    if (textWidth > availableWidth) {
        resultHeight.style.fontSize =
            `${maxFontSize * availableWidth / textWidth}px`;
    }
}

function fitResultTower() {
    const actionsHeight = window.matchMedia("(orientation: portrait)").matches
        ? RESULT_ACTIONS_RESERVED_HEIGHT * gameScale
        : 0;
    const availableHeight = Math.max(
        0,
        resultTowerFrame.clientHeight - actionsHeight
    );
    const naturalHeight = stones.reduce(
        (sum, stone) => sum + (stone.thickness - 3) * gameScale,
        0
    );
    const naturalWidth = stones.reduce(
        (width, stone) => Math.max(
            width,
            (stone.width + Math.abs(stone.offset) * 2) * gameScale
        ),
        1
    );
    const heightScale = availableHeight /
        Math.max(naturalHeight, 1) *
        Math.min(1, totalHeight / TARGET_TOWER_HEIGHT_CM);
    const widthScale = resultTowerFrame.clientWidth * 0.92 / naturalWidth;
    const scale = stones.length
        ? Math.min(heightScale, widthScale)
        : 1;

    resultTower.style.transform = `translateX(-50%) scale(${scale})`;
}

function fitResultActions() {
    if (!window.matchMedia("(orientation: portrait)").matches) {
        resultActions.style.removeProperty("transform");
        return;
    }

    const buttons = Array.from(resultActions.children);
    const gap = parseFloat(getComputedStyle(resultActions).columnGap) || 0;
    const buttonsWidth = buttons.reduce((width, button) => width + button.offsetWidth, 0) +
        gap * Math.max(0, buttons.length - 1);
    const scale = Math.min(1, resultActions.clientWidth / Math.max(buttonsWidth, 1));

    resultActions.style.transform = `scale(${scale})`;
}

function finishGame(kanabouCard) {
    if (!running) return;

    running = false;

    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    cardManager.clear();

    if (kanabouCard && kanabouCard.element) {
        kanabouCard.element.classList.add("kanabou-picked");
        tower.classList.add("kanabou-impact");
        kanabouCard.element.addEventListener("animationend", () => {
            kanabouCard.element.remove();
            tower.classList.remove("kanabou-impact");
            showResult();
        }, { once: true });
        return;
    }

    showResult();
}

function showResult() {
    resultHeight.textContent = formatHeight(totalHeight);

    let recordUpdated = false;

    if (totalHeight > bestRecord) {
        bestRecord = totalHeight;
        recordUpdated = true;

        try {
            localStorage.setItem("sai-no-kawara-best", String(bestRecord));
        } catch (error) {
            // 保存できない環境では、このプレイ中のみ記録を保持する
        }
    }

    resultRecord.classList.toggle("record-updated", recordUpdated);
    resultRecordLabel.textContent = recordUpdated
        ? "最 高 記 録 更 新"
        : "最高記録";
    resultRecordValue.textContent = recordUpdated ? "" : formatHeight(bestRecord);
    if (totalHeight >= 63400) {
        resultComparison.textContent = "東京スカイツリーを超えた。";
    } else if (totalHeight >= 33300) {
        resultComparison.textContent = "東京タワーを超えた。";
    } else {
        resultComparison.textContent = "";
    }

    resultTower.innerHTML = "";

    stones.forEach(stoneData => {
        const stone = document.createElement("div");
        stone.className = "stone";

        stone.style.setProperty("--stone-width", stoneData.width + "px");
        stone.style.setProperty("--stone-height", stoneData.thickness + "px");
        stone.style.setProperty("--stone-color", stoneData.color);
        stone.style.transform =
            `translateX(calc(${stoneData.offset}px * var(--game-scale))) rotate(${stoneData.rotation}deg)`;

        resultTower.appendChild(stone);
    });

    resultScreen.classList.add("visible");

    requestAnimationFrame(() => {
        fitResultHeight();
        fitResultActions();
        fitResultTower();
    });
}

document.getElementById("resultRestart").addEventListener("click", startGame);
const howToButton = document.getElementById("howToButton");
const howToOverlay = document.getElementById("howToOverlay");
howToButton.addEventListener("click", () => {
    howToOverlay.hidden = false;
});
howToOverlay.addEventListener("click", () => {
    howToOverlay.hidden = true;
});
titleScreen.addEventListener("transitionend", event => {
    if (event.propertyName !== "opacity" || !titleScreen.classList.contains("leaving")) return;
    titleScreen.classList.remove("visible", "leaving");
    titleScreen.classList.add("hidden");
});

document.addEventListener("keydown", event => {
    if (!howToOverlay.hidden && (event.key === "Escape" || event.key === " ")) {
        howToOverlay.hidden = true;
    } else if (event.key === "Escape" && running) {
        finishGame();
    }
});

function hideTitle() {
    if (!titleScreen.classList.contains("visible") ||
        titleScreen.classList.contains("leaving")) return;
    titleScreen.classList.add("leaving");
}

function updateGameScale() {
    const previousRiverWidth = river.clientWidth;
    const previousRiverHeight = river.clientHeight;
    gameScale = Math.min(window.innerHeight / BASE_GAME_HEIGHT, 1);
    towerHeightScale =
        towerArea.clientHeight * TOWER_HEIGHT_SCALE_MULTIPLIER /
        (TARGET_TOWER_HEIGHT_CM * AVERAGE_TOWER_PIXELS_PER_CM * gameScale);
    game.style.setProperty("--game-scale", gameScale);
    game.style.setProperty("--tower-height-scale", towerHeightScale);
    game.style.setProperty(
        "--tower-width-scale",
        towerHeightScale
    );

    if (previousRiverWidth && previousRiverHeight) {
        cardManager.resize(
            river.clientWidth / previousRiverWidth,
            river.clientHeight / previousRiverHeight
        );
    }

    currentSpeed = INITIAL_SPEED * gameScale * (1 + stones.length * SPEED_PER_STONE);
}

window.addEventListener("resize", () => {
    updateGameScale();

    if (running) {
        updateTowerPosition();
    } else if (resultScreen.classList.contains("visible")) {
        fitResultHeight();
        fitResultActions();
        fitResultTower();
    }
});

updateGameScale();
startGame();
