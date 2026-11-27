export function carouselDishes(menu) {
  const groups = new Map();
  for (const dish of menu) {
    if (!dish.image || ['drink', 'alcohol'].includes(dish.category)) continue;
    if (!groups.has(dish.group)) groups.set(dish.group, { ...dish, variants: [] });
    groups.get(dish.group).variants.push(dish);
  }
  return [...groups.values()].map(dish => ({ ...dish, variants: dish.variants.sort((a, b) => a.price - b.price) }));
}

export function shuffledRound(items, previousGroup, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (result.length > 1 && result[0].group === previousGroup) [result[0], result[1]] = [result[1], result[0]];
  return result;
}
