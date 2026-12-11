const stoneTypes = [
    { name: "小石", height: 5, width: 96, thickness: 32, color: "#77736d", weight: 45 },
    { name: "石", height: 10, width: 128, thickness: 44, color: "#858078", weight: 30 },
    { name: "大石", height: 20, width: 168, thickness: 60, color: "#696761", weight: 15 },
    { name: "祈り石", height: 30, width: 210, thickness: 78, color: "#99958a", weight: 7 },
    { name: "要石", height: 50, width: 260, thickness: 100, color: "#5e625f", weight: 3 },
    { name: "巨岩", height: 80, width: 320, thickness: 124, color: "#55534e", weight: 0 }
];

export function getWeightedStone(stoneCount) {
    const growth = Math.min(stoneCount / 100, 1);
    const weights = stoneTypes.map((stone, index) => {
        if (index === 5) return 2 + growth * 10;
        if (index === 4) return stone.weight + growth * 12;
        if (index === 3) return stone.weight + growth * 8;
        return stone.weight;
    });

    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let value = Math.random() * totalWeight;

    for (let i = 0; i < stoneTypes.length; i++) {
        value -= weights[i];
        if (value <= 0) return stoneTypes[i];
    }

    return stoneTypes[0];
}
