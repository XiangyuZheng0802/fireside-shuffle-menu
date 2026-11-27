import { generateMenu, signatureOf } from './engine.mjs';

export const tiers = [
  { target: 2000, min: 1600, zh: '轻松吃', en: 'Easy favourites' },
  { target: 4000, min: 3200, zh: '丰富吃', en: 'A fuller table' },
  { target: 6000, min: 4800, zh: '尽兴吃', en: 'The full feast' }
];

export function generateThree(menu, people, history = [], random = Math.random) {
  return tiers.map(tier => {
    const options = { people, budget: tier.target * people, minimumBudget: tier.min * people,
      dessert: true, drink: false, alcohol: false, scalePortions: true };
    const result = generateMenu(menu, options, history, random);
    return { ...result, tier, options, signature: signatureOf(result.items) };
  });
}
