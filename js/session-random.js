// Dynamic draws only. Do not attach these seeds to save files or map generators.
(() => {
  'use strict';
  const pending = new WeakMap();
  let fallbackCounter = 0;

  function fresh() {
    try {
      const source = globalThis.crypto;
      if (typeof source?.getRandomValues === 'function') {
        return source.getRandomValues(new Uint32Array(1))[0];
      }
    } catch {
      // Some embedded browsers expose Web Crypto but reject access.
    }
    fallbackCounter = (fallbackCounter + 0x9e3779b9) >>> 0;
    return (Math.floor(Math.random() * 4294967296) ^ Date.now() ^ fallbackCounter) >>> 0;
  }

  // Only called on detached live objects after a successful play restore.
  // Keep the checkpoint intact for immediate autosaves and victory receipts.
  function resume(run, battle) {
    if (run) pending.set(run, fresh());
    if (battle && (!battle.outcome || battle.kind === 'arena' || battle.kind === 'training')) {
      pending.set(battle, fresh());
    }
  }

  function take(owner) {
    if (!pending.has(owner)) return owner.rng;
    const seed = pending.get(owner);
    pending.delete(owner);
    return seed;
  }

  window.SessionRandom = Object.freeze({fresh, resume, take});
})();
