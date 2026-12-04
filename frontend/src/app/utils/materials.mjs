// Pure helpers over the calculator's flat material list: each blueprint in the build tree
// ({ name, tier, selectedForCraft, craftQuantity, jobsCount, industryCosts, materialsList }).

/** How many of `name` the blueprints selected for crafting need in total. */
export function calculateQuantity(list, name) {
  return list
    .filter((bp) => bp.selectedForCraft)
    .flatMap((bp) => bp.materialsList)
    .filter((m) => m.name === name)
    .reduce((sum, m) => sum + m.quantity, 0);
}

export function isSelectedForCraft(list, material) {
  return list.some((bp) => bp.name === material.name && bp.selectedForCraft);
}

/** Units built beyond what's needed, because jobs produce whole batches. */
export function getExcess(list, material) {
  const bp = list.find((b) => b.name === material.name && b.selectedForCraft);
  if (!bp || bp.craftQuantity <= 1) return 0;
  return bp.craftQuantity * bp.jobsCount - calculateQuantity(list, material.name);
}

export function calculateJobCosts(list, tier) {
  return list.filter((bp) => bp.tier === tier - 1).reduce((sum, bp) => sum + bp.industryCosts, 0);
}

/** Every buildable input of the previous tier is already selected for crafting. */
export function massUpdateStatus(list, tier) {
  return list
    .filter((bp) => bp.tier === tier - 1)
    .flatMap((bp) => bp.materialsList)
    .filter((m) => m.isCreatable)
    .every((m) => isSelectedForCraft(list, m));
}

export function isMassUpdateClickable(list, tier) {
  return list.some(
    (bp) =>
      bp.tier === tier - 1 &&
      bp.isCreatable &&
      bp.materialsList.some((m) => m.isCreatable && m.tier !== 105)
  );
}

export function needsFuel(list) {
  return list.filter((bp) => bp.selectedForCraft).some((bp) => bp.materialsList.some((m) => m.activityId === 105));
}

/** Shopping list ("name qty" lines) of everything bought rather than built, each item once. */
export function generateCopyText(list, blueprints) {
  const seen = new Set();
  let text = "";
  const walk = (materials) => {
    for (const m of materials) {
      if (seen.has(m.name)) continue;
      const built = list.find((bp) => bp.name === m.name && bp.selectedForCraft);
      if (built) {
        walk(built.materialsList);
      } else {
        text += `${m.name} ${calculateQuantity(list, m.name)} \n`;
        seen.add(m.name);
      }
    }
  };
  blueprints.forEach((bp) => walk(bp.materialsList));
  return text;
}

/** Same material from several blueprints → one row with the quantities summed (first one's other fields). */
export function mergeByName(materials) {
  const byName = new Map();
  for (const m of materials) {
    const seen = byName.get(m.name);
    if (seen) seen.quantity += m.quantity;
    else byName.set(m.name, { ...m });
  }
  return [...byName.values()];
}
