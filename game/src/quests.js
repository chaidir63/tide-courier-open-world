/**
 * quests.js — Parcel delivery quest chain state management.
 */

import { PARCEL_CHAIN, islandById } from './world-data.js';
import { spawnParticles, spawnFloater } from './render-actors.js';

/** Creates initial quest state. */
export function createQuests() {
  return {
    index: 0,
    phase: 'pickup',
    delivered: 0,
  };
}

/**
 * Returns the current parcel object based on quest index, or null if finished.
 */
export function currentParcel(q) {
  if (!q || q.index >= PARCEL_CHAIN.length) return null;
  return PARCEL_CHAIN[q.index];
}

/**
 * Returns the coordinates and metadata for the current quest target.
 * Uses the sender spot for pickup phase, recipient spot for delivery phase.
 */
export function questTarget(q) {
  if (!q || q.phase === 'done') return null;
  const parcel = currentParcel(q);
  if (!parcel) return null;

  const islandId = q.phase === 'pickup' ? parcel.from : parcel.to;
  const island = islandById(islandId);
  if (!island) return null;

  const label = q.phase === 'pickup' ? parcel.sender : parcel.recipient;
  return {
    x: island.spot.x,
    y: island.spot.y,
    island: islandId,
    label,
  };
}

/**
 * Handles quest interaction (pickup/delivery) if player is within 90 units of target.
 * @param {Object} G — The game state object
 * @returns {boolean} true if interaction was handled
 */
export function tryQuestInteract(G) {
  const q = G.quests;
  if (!q || q.phase === 'done') return false;

  const target = questTarget(q);
  if (!target) return false;

  const dx = G.player.x - target.x;
  const dy = G.player.y - target.y;
  if (dx * dx + dy * dy > 90 * 90) return false;

  const parcel = currentParcel(q);

  if (q.phase === 'pickup') {
    // Pickup: set carrying, switch to delivery phase
    G.player.carrying = true;
    q.phase = 'deliver';
    G.audio.pickup();
    G.toasts.push({
      text: `Picked up ${parcel.item} from ${target.label}`,
      t: 0,
      life: 3.2,
    });
    spawnFloater(G, target.x, target.y, parcel.item, '#f2762e');
    spawnParticles(G, target.x, target.y, {
      count: 8,
      color: '#f2762e',
      life: 0.8,
    });
    return true;
  } else if (q.phase === 'deliver') {
    // Deliver: clear carrying, advance, score
    G.player.carrying = false;
    q.delivered++;
    q.index++;
    G.score += 100;

    if (q.delivered >= 12) {
      // All parcels delivered — win
      q.phase = 'done';
      G.state = 'won';
      G.audio.win();
      G.toasts.push({ text: 'All parcels delivered! You won!', t: 0, life: 3.2 });
    } else {
      q.phase = 'pickup';
      G.audio.deliver();
      G.toasts.push({ text: `Delivered to ${target.label}! +100`, t: 0, life: 3.2 });
    }

    spawnFloater(G, target.x, target.y, parcel.item, '#58a85c');
    spawnParticles(G, target.x, target.y, {
      count: 12,
      color: '#58a85c',
      life: 1.0,
    });
    return true;
  }

  return false;
}
