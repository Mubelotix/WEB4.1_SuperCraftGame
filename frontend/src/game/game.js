const saveKey = 'super-craft-game-v1';
const starterRecipes = {
    'air|air': 'Wind',
    'air|earth': 'Dust',
    'air|fire': 'Smoke',
    'air|water': 'Mist',
    'earth|earth': 'Stone',
    'earth|fire': 'Lava',
    'earth|water': 'Mud',
    'fire|fire': 'Heat',
    'fire|water': 'Steam',
    'water|water': 'Lake',
};

export function starterFusion(first, second) {
    return starterRecipes[[first.id, second.id].sort().join('|')];
}

export function fusionKey(first, second) {
    return JSON.stringify([first.id, second.id].sort());
}

export function freshGame() {
    return {
        inventory: [
            { id: 'air', name: 'Air', icon: 'air.png' },
            { id: 'earth', name: 'Earth', icon: 'dirt.png' },
            { id: 'fire', name: 'Fire', icon: 'flame.png' },
            { id: 'water', name: 'Water', icon: 'water.png' },
        ],
        board: [],
        fusions: {},
    };
}

export function loadGame() {
    try {
        const saved = JSON.parse(localStorage.getItem(saveKey));
        if (saved?.inventory && saved?.board && saved?.fusions) return saved;
    } catch {
        // The game also works when storage is disabled.
    }
    return freshGame();
}

export function saveGame(game) {
    try {
        localStorage.setItem(saveKey, JSON.stringify(game));
    } catch {
        // Keep playing if storage is disabled or full.
    }
}
