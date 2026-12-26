import test from 'node:test';import assert from 'node:assert/strict';import {empty,validate,score,validDate} from '../public/model.js';
const t={id:'a',title:'Read',date:'2024-02-29',done:true};
test('empty state and score',()=>{assert.deepEqual(validate(empty()),empty());assert.equal(score([],t.date),null);});
test('round trip',()=>assert.deepEqual(validate(JSON.parse(JSON.stringify({version:1,tasks:[t]}))),{version:1,tasks:[t]}));
test('score by day',()=>assert.equal(score([t,{...t,id:'b',done:false},{...t,id:'c',date:'2024-03-01'}],t.date),50));
test('reject duplicate and malformed data',()=>{for(const x of [null,{version:2,tasks:[]},{version:1,tasks:[t,t]},{version:1,tasks:[{...t,done:'yes'}]},{version:1,tasks:[{...t,date:'2024-02-30'}]}])assert.throws(()=>validate(x));});
test('leap year',()=>{assert.equal(validDate('2024-02-29'),true);assert.equal(validDate('2025-02-29'),false);});
