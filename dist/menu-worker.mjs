import { menu } from './menu.mjs';
import { generateMenu } from './engine.mjs';
import { generateThree } from './tiers.mjs';
self.onmessage = ({ data }) => {
  try { self.postMessage({ id: data.id, result: data.kind === 'three' ? generateThree(menu, data.people, data.history) : generateMenu(menu, data.options, data.history) }); }
  catch (error) { self.postMessage({ id: data.id, error: error.message }); }
};
