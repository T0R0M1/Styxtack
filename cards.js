export function createCardManager({
    river,
    getStone,
    getSpeed,
    isRunning,
    onStoneSelected,
    onKanabouSelected
}) {
    const cards = [];

    function spawn(type, x, y) {
        const card = document.createElement("button");
        card.className = "card";

        let cardData;
        if (type === "kanabou") {
            cardData = {
                name: "金棒",
                kind: "kanabou"
            };
            card.classList.add("card-type-kanabou");
            card.innerHTML = `
                <span class="kanabou-shape" aria-hidden="true">
                    <span class="kanabou-handle">
                        <span class="kanabou-handle-wrap"></span>
                        <span class="kanabou-pommel"></span>
                    </span>
                    <span class="kanabou-head">
                        <span class="kanabou-head-body"></span>
                        <span class="kanabou-spike kanabou-spike-top" style="--spike-position: 3%;"></span>
                        <span class="kanabou-spike kanabou-spike-top" style="--spike-position: 36%;"></span>
                        <span class="kanabou-spike kanabou-spike-top" style="--spike-position: 69%;"></span>
                        <span class="kanabou-spike kanabou-spike-bottom" style="--spike-position: 3%;"></span>
                        <span class="kanabou-spike kanabou-spike-bottom" style="--spike-position: 36%;"></span>
                        <span class="kanabou-spike kanabou-spike-bottom" style="--spike-position: 69%;"></span>
                    </span>
                </span>`;
            card.setAttribute("aria-label", cardData.name);
        } else {
            const stone = { ...getStone() };
            stone.width = Math.max(35, stone.width + Math.random() * 12 - 6);
            stone.thickness = Math.max(12, stone.thickness + Math.random() * 5 - 2);

            cardData = {
                ...stone,
                kind: "stone"
            };
            card.classList.add("stone-card");
            card.innerHTML = '<span class="stone card-stone" aria-hidden="true"></span>';
            card.setAttribute("aria-label", cardData.name);
            card.style.setProperty("--stone-width", `${stone.width}px`);
            card.style.setProperty("--stone-height", `${stone.thickness}px`);
            card.style.setProperty("--stone-color", stone.color);
            card.style.setProperty("--card-width", `${stone.width}px`);
            card.style.setProperty("--card-height", `${stone.thickness}px`);
        }

        card.style.left = `${x}px`;
        card.style.top = `${y}px`;
        card.style.setProperty("--rotation", `${Math.random() * 10 - 5}deg`);

        const cardObject = {
            element: card,
            x,
            y,
            speedFactor: 0.8 + Math.random() * 0.4,
            data: cardData
        };

        function collectCard() {
            if (!isRunning() || !cards.includes(cardObject)) return;

            if (cardObject.data.kind === "kanabou") {
                cards.splice(cards.indexOf(cardObject), 1);
                onKanabouSelected(cardObject);
                return;
            }

            const pickupPosition = { x: cardObject.x, y: cardObject.y };
            cardObject.element.remove();
            cards.splice(cards.indexOf(cardObject), 1);
            onStoneSelected(cardObject.data, pickupPosition);
        }

        card.addEventListener("pointerdown", event => {
            if (event.button !== 0) return;
            event.preventDefault();
            collectCard();
        });
        card.addEventListener("click", collectCard);

        river.appendChild(card);
        cards.push(cardObject);
    }

    function update(deltaTime) {
        for (let i = cards.length - 1; i >= 0; i--) {
            const card = cards[i];
            card.x -= getSpeed() * card.speedFactor * deltaTime;
            card.element.style.left = `${card.x}px`;

            if (card.x < -card.element.offsetWidth) {
                card.element.remove();
                cards.splice(i, 1);
            }
        }
    }

    function resize(scaleX, scaleY) {
        for (const card of cards) {
            card.x *= scaleX;
            card.y *= scaleY;
            card.element.style.left = `${card.x}px`;
            card.element.style.top = `${card.y}px`;
        }
    }

    function clear() {
        cards.forEach(card => card.element.remove());
        cards.length = 0;
    }

    return { spawn, update, resize, clear };
}
