<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { freshGame, fusionKey, loadGame, saveGame, starterFusion } from './game/game.js';

const game = reactive(loadGame());
const query = ref('');
const selected = ref(null);
const busy = ref(false);
const instructions = 'Drag elements together, or select two on the board. Starter recipes are instant. New pairs use your browser’s AI if ready, or download a 98 MB model.';
const message = ref(instructions);
const slots = [20, 50, 80].flatMap(y => [20, 50, 80].map(x => ({ x, y })));
let nextTile = game.board.reduce((next, tile) => Math.max(next, tile.id + 1), 1);

const inventory = computed(() => game.inventory
    .filter(item => item.name.toLowerCase().includes(query.value.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name)));

watch(game, saveGame);

function addTile(item, position) {
    if (busy.value) return;
    position ??= slots.find(slot => game.board.every(tile =>
        Math.abs(tile.x - slot.x) >= 25 || Math.abs(tile.y - slot.y) >= 25));
    if (!position) {
        message.value = 'No open spot. Move an element or clear the board.';
        return;
    }
    const tile = { id: nextTile++, item, x: position.x, y: position.y };
    game.board.push(tile);
    return tile;
}

function startDrag(event, kind, id) {
    if (busy.value) {
        event.preventDefault();
        return;
    }
    event.dataTransfer.setData(`application/x-craft-${kind}`, String(id));
}

function drop(event) {
    if (busy.value) return;
    const board = game.board;
    const target = board.find(tile => tile.id === Number(event.target.closest('[data-tile]')?.dataset.tile));
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = {
        x: Math.min(87, Math.max(13, (event.clientX - bounds.left) / bounds.width * 100)),
        y: Math.min(89, Math.max(11, (event.clientY - bounds.top) / bounds.height * 100)),
    };
    const tileId = event.dataTransfer.getData('application/x-craft-tile');
    if (tileId) {
        const tile = board.find(entry => entry.id === Number(tileId));
        if (!tile || tile === target) return;
        if (target) {
            fuse(tile, target);
        } else {
            Object.assign(tile, position);
        }
        return;
    }
    const itemId = event.dataTransfer.getData('application/x-craft-item');
    const item = game.inventory.find(entry => entry.id === itemId);
    if (!item) return;
    if (target) {
        fuse({ item }, target);
    } else {
        addTile(item, position);
    }
}

function selectTile(tile) {
    if (busy.value) return;
    const first = game.board.find(entry => entry.id === selected.value);
    if (!first || first === tile) {
        selected.value = first ? null : tile.id;
        return;
    }
    fuse(first, tile);
}

async function fuse(first, second) {
    selected.value = null;
    const key = fusionKey(first.item, second.item);
    let item = game.fusions[key];
    let name = item?.name || starterFusion(first.item, second.item);
    if (!name) {
        busy.value = true;
        message.value = 'Preparing the AI model…';
        try {
            const { generateFusion } = await import('./game/ai.js');
            name = await generateFusion(first.item.name, second.item.name, text => {
                message.value = text;
            });
        } catch {
            message.value = 'Could not load or run the AI model. Check your connection and try again.';
            return;
        } finally {
            busy.value = false;
        }
    }
    if (!name) {
        message.value = `${first.item.name} + ${second.item.name}: no new element. Try again or try another pair.`;
        return;
    }
    if (!item) {
        const id = name.toLowerCase();
        item = game.inventory.find(entry => entry.id === id) || { id, name };
        game.fusions[key] = item;
    }
    game.board = game.board.filter(tile => tile.id !== first.id && tile.id !== second.id);
    addTile(item, second);
    if (!game.inventory.some(entry => entry.id === item.id)) {
        game.inventory.push(item);
    }
    message.value = `${first.item.name} + ${second.item.name} → ${item.name}`;
}

function clearBoard() {
    game.board = [];
    selected.value = null;
    message.value = 'Board cleared. Your discoveries are saved.';
}

function resetProgress() {
    if (!window.confirm('Reset your discoveries and board?')) return;
    Object.assign(game, freshGame());
    selected.value = null;
    query.value = '';
    message.value = instructions;
}
</script>

<template>
  <main class="game">
    <header class="game-header">
      <h1>Super Craft Game</h1>
      <p>Combine elements to discover what AI can make with them.</p>
    </header>

    <div class="play-area">
      <section class="workspace" aria-labelledby="board-heading">
        <div class="panel-header">
          <h2 id="board-heading">Board</h2>
          <button type="button" :disabled="busy || !game.board.length" @click="clearBoard">Clear board</button>
        </div>
        <div class="board" :aria-busy="busy" @dragover.prevent @drop.prevent="drop">
          <p v-if="!game.board.length" class="empty">Add elements from the inventory to get started.</p>
          <button v-for="tile in game.board" :key="tile.id" type="button" class="element tile"
              :data-tile="tile.id" :style="{ left: `${tile.x}%`, top: `${tile.y}%` }"
              :aria-pressed="selected === tile.id" :disabled="busy"
              draggable="true" @dragstart="startDrag($event, 'tile', tile.id)" @click="selectTile(tile)">
            <img v-if="tile.item.icon" :src="`/images/${tile.item.icon}`" alt="" draggable="false">
            <span v-else class="symbol" aria-hidden="true">✦</span>
            {{ tile.item.name }}
          </button>
        </div>
        <p class="message" role="status">{{ message }}</p>
      </section>

      <section class="inventory" aria-labelledby="inventory-heading">
        <div class="panel-header">
          <h2 id="inventory-heading">Inventory</h2>
          <span>{{ game.inventory.length }} elements</span>
        </div>
        <input v-model="query" type="search" placeholder="Search inventory" aria-label="Search inventory">
        <div class="items">
          <button v-for="item in inventory" :key="item.id" type="button" class="element"
              :disabled="busy" draggable="true" @click="addTile(item)" @dragstart="startDrag($event, 'item', item.id)">
            <img v-if="item.icon" :src="`/images/${item.icon}`" alt="" draggable="false">
            <span v-else class="symbol" aria-hidden="true">✦</span>
            {{ item.name }}
          </button>
          <p v-if="!inventory.length">No matching elements.</p>
        </div>
        <button type="button" class="reset" :disabled="busy" @click="resetProgress">Reset progress</button>
      </section>
    </div>

    <footer>Progress is stored in this browser. <a href="https://github.com/qberal/WEB4.1_SuperCraftGame">Source and credits</a></footer>
  </main>
</template>
