import assert from 'node:assert/strict';
import { menu } from './dist/menu.mjs';
import { generateThree, tiers } from './dist/tiers.mjs';
import { totalOf, signatureOf } from './dist/engine.mjs';
let seed=8913;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let count=0;
for(let people=1;people<=12;people++){
 const history=[];
 for(let round=0;round<5;round++){
  const results=generateThree(menu,people,history,random);assert.equal(results.length,3);
  let previousTotal=0;
  results.forEach((result,i)=>{
   assert(result.items.length>0,`Missing tier ${i} for ${people} guests`);
   const total=totalOf(result.items);
   assert(total>=tiers[i].min*people&&total<=tiers[i].target*people,`Tier range ${i}, ${people}: ${total}`);
   assert(total>previousTotal);previousTotal=total;
   assert(!history.includes(signatureOf(result.items))||result.repeated);
   assert.equal(new Set(result.items.map(x=>x.group)).size,result.items.length);
   assert(!result.items.some(x=>['drink','alcohol'].includes(x.category)||x.zh==='米饭'));
   for(const item of result.items){assert(Number.isInteger(item.quantity)&&item.quantity>0);assert.equal(item.price,menu.find(x=>x.id===item.id).price);}
   history.push(signatureOf(result.items));count++;
  });
 }
}
assert.throws(()=>generateThree(menu,0));assert.throws(()=>generateThree(menu,13));
console.log(`PASS ${count} tier selections: all 12 guest counts, 5 reshuffles each, correct prices and disjoint ranges`);
