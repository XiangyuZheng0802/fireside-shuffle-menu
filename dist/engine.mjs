const coreCategories = new Set(['staple', 'meat', 'main', 'signature']);
const drinks = new Set(['drink', 'alcohol']);

export function totalOf(items) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function signatureOf(items) {
  return items.map(item => `${item.id}:${item.quantity}`).sort().join('|');
}

export function generateMenu(menu, options, previous = [], random = Math.random) {
  const { people, budget, dessert, drink, alcohol } = options;
  if (!Number.isInteger(people) || people < 1 || people > 12 || !Number.isInteger(budget) || budget <= 0 || budget > 1200000) {
    throw new Error('invalid-input');
  }
  const pool = menu.filter(item => item.price <= budget &&
    (item.category !== 'dessert' || dessert) &&
    (item.category !== 'drink' || drink) &&
    (item.category !== 'alcohol' || alcohol));
  const anchors = pool.filter(item => coreCategories.has(item.category));
  if (!anchors.length) {
    return { items: [], minimum: Math.min(...menu.filter(item => coreCategories.has(item.category)).map(item => item.price)), reason: 'budget' };
  }
  const previousSignatures = new Set(previous);
  const candidates = new Map();
  const maxFood = Math.min(people + 3, 15);
  const desiredFood = people === 1 ? 2 : people + 1;
  for (let attempt = 0; attempt < 850; attempt++) {
    const anchor = anchors[Math.floor(random() * anchors.length)];
    const anchorQuantity = options.scalePortions ? Math.min(Math.ceil(people / 4), Math.floor(budget / anchor.price)) : 1;
    const chosen = [{ ...anchor, quantity: anchorQuantity }];
    const groups = new Set([anchor.group]);
    const categoryCounts = { [anchor.category]: 1 };
    let cost = anchor.price * anchorQuantity;
    let foodCount = 1;
    const shuffled = pool.map(item => ({ item, rank: random() })).sort((a, b) => a.rank - b.rank);
    for (const { item } of shuffled) {
      if (groups.has(item.group)) continue;
      const category = item.category;
      const count = categoryCounts[category] || 0;
      const beverage = drinks.has(category);
      if (!beverage && foodCount >= maxFood) continue;
      if ((category === 'soup' || category === 'extra') && count >= 1) continue;
      if (category === 'staple' && count >= Math.max(1, Math.ceil(people / 3))) continue;
      if (category === 'dessert' && count >= Math.ceil(people / 3)) continue;
      if (beverage && (categoryCounts.drink || 0) + (categoryCounts.alcohol || 0) >= 2) continue;
      let quantity = 1;
      if (options.scalePortions && !beverage && category !== 'extra' && category !== 'dessert') {
        const maxPortions = Math.ceil(people / (category === 'veg' ? 6 : 4));
        quantity = Math.max(1, Math.min(1 + Math.floor(random() * maxPortions), Math.floor((budget - cost) / item.price)));
      }
      if (beverage && !item.size.includes('Bottle') && item.size !== '750ml') {
        quantity = Math.min(people, Math.max(1, Math.floor((budget - cost) / item.price)));
      }
      if (cost + item.price * quantity > budget) continue;
      chosen.push({ ...item, quantity });
      cost += item.price * quantity;
      groups.add(item.group);
      categoryCounts[category] = count + 1;
      if (!beverage) foodCount++;
    }
    const categories = new Set(chosen.map(item => item.category));
    const vegBalance = categories.has('veg') ? 1 : 0;
    const coreCount = chosen.filter(item => coreCategories.has(item.category)).length;
    const diversity = Math.min(categories.size, 5);
    const score = cost / budget * 6 + vegBalance * 0.8 + diversity * 0.25 -
      Math.abs(foodCount - desiredFood) * 0.18 - Math.max(0, Math.ceil(people / 3) - coreCount) * 0.5;
    const signature = signatureOf(chosen);
    candidates.set(signature, { items: chosen.sort((a, b) => a.price - b.price), score, signature });
  }
  const all = [...candidates.values()].filter(candidate => totalOf(candidate.items) >= (options.minimumBudget || 0)).sort((a, b) => b.score - a.score);
  if (!all.length) return { items: [], reason: 'range' };
  const fresh = all.filter(candidate => !previousSignatures.has(candidate.signature));
  const eligible = fresh.length ? fresh : all;
  const nearBest = eligible.filter(candidate => candidate.score >= eligible[0].score - 0.7).slice(0, 28);
  const selected = nearBest[Math.floor(random() * nearBest.length)];
  return { ...selected, repeated: !fresh.length, reason: null };
}
