// Planetary Interaction production chain math (pure, so it can be unit tested).
// piList items: { id, name, type, quantity, cycleTime, price, icon, dependencies: [{ typeID, quantity, isInput }] }
// type: 0 planet, 1 P0 raw, 2 P1, 3 P2, 4 P3, 5 P4. factories: { 2: basic, 3: advanced, 4: high-tech }

function factoryCount(tier, factories) {
  return factories[tier] || 1;
}

/** Every step needed to make `volume` of `selectedName`, highest tier first. */
export function buildChain(piList, selectedName, volume, factories) {
  const selected = piList.find((pi) => pi.name === selectedName);
  if (!selected) return [];
  const results = [];

  const visit = (itemId, requiredQuantity, depth) => {
    const item = piList.find((pi) => pi.id === itemId);
    if (!item || item.type === 0) return; // planets aren't produced

    const outputPerCycle = item.quantity || 1;
    const cyclesNeeded = Math.ceil(requiredQuantity / outputPerCycle);
    const factoryN = factoryCount(item.type, factories);
    const cyclesPerFactory = Math.ceil(cyclesNeeded / factoryN);

    results.push({
      id: item.id,
      name: item.name,
      tier: item.type,
      icon: item.icon,
      requiredQuantity,
      actualOutput: cyclesNeeded * outputPerCycle, // whole cycles, so it can exceed what's needed
      cycleTime: item.cycleTime || 0,
      cyclesNeeded,
      factoryCount: factoryN,
      cyclesPerFactory,
      totalTime: item.cycleTime ? cyclesPerFactory * item.cycleTime : 0,
      depth,
      price: item.price || 0,
      totalPrice: (item.price || 0) * requiredQuantity,
    });

    for (const dep of item.dependencies || []) {
      if (dep.isInput && dep.quantity) visit(dep.typeID, dep.quantity * cyclesNeeded, depth + 1);
    }
  };

  visit(selected.id, volume, 0);
  return results.sort((a, b) => b.tier - a.tier);
}

/** Time to run one tier: its factories are shared by every product of that tier. */
export function tierTime(chain, tier, factories) {
  const items = chain.filter((i) => i.tier === tier);
  if (items.length === 0) return 0;
  const cycles = items.reduce((sum, i) => sum + i.cyclesNeeded, 0);
  return Math.ceil(cycles / factoryCount(tier, factories)) * items[0].cycleTime;
}

/** Tiers run one after another, so the chain takes the sum of its tier times. */
export function totalBuildTime(chain, factories) {
  return [...new Set(chain.map((i) => i.tier))].reduce((sum, tier) => sum + tierTime(chain, tier, factories), 0);
}
