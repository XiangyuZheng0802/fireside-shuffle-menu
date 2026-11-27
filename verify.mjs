import assert from 'node:assert/strict';
import {menu} from './dist/menu.mjs';
import {generateMenu,totalOf,signatureOf} from './dist/engine.mjs';
assert(!menu.some(x=>x.zh==='米饭'||/lunch/i.test(x.en)));
assert(menu.some(x=>x.group==='hamrice')&&menu.some(x=>x.group==='noodles'));
assert.equal(new Set(menu.filter(x=>x.new).map(x=>x.group)).size,5);
assert.equal(new Set(menu.map(x=>x.id)).size,menu.length);
let seed=456;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let trials=0;
for(const people of [1,2,4,6,12]){
 for(const budget of [200,1490,2000,6000,12000,30000]){
  for(const extras of [false,true]){
   const opts={people,budget,dessert:extras,drink:extras,alcohol:extras};
   const result=generateMenu(menu,opts,[],random);trials++;
   assert(totalOf(result.items)<=budget);
   assert.equal(new Set(result.items.map(x=>x.group)).size,result.items.length);
   if(!extras)assert(!result.items.some(x=>['dessert','drink','alcohol'].includes(x.category)));
   if(budget>=1490)assert(result.items.length>0);
   if(budget<1490)assert.equal(result.reason,'budget');
  }
 }
}
const seen=[];
for(let i=0;i<8;i++){
 const r=generateMenu(menu,{people:2,budget:6000,dessert:true,drink:false,alcohol:false},seen,random);
 assert(!seen.includes(signatureOf(r.items)));seen.push(signatureOf(r.items));
}
console.log('PASS',trials,'budget/guest/filter cases; 8 unique shuffles;',menu.length,'menu variants');
