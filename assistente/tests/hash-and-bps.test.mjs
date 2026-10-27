import {Sha256,crc32} from '../hash.mjs';
import {digestBlob,parseBps} from '../engine.mjs';
import {createHash,randomBytes} from 'node:crypto';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
for(const n of [0,1,3,55,56,63,64,65,127,128,129,4096,65536,1000000,4*1024*1024+15]){
 const b=randomBytes(n),expected=createHash('sha256').update(b).digest('hex');
 for(const chunk of [1,63,4091,4*1024*1024]){const h=new Sha256();for(let p=0;p<b.length;p+=chunk)h.update(b.subarray(p,p+chunk));assert.equal(h.hex(),expected);}
 assert.equal((await digestBlob(new Blob([b]))).sha256,expected);
}
assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
const b=randomBytes(4*1024*1024+90);b.fill(0,4*1024*1024-4,4*1024*1024+12);const want=createHash('sha256').update(b).digest('hex');b.fill(65,4*1024*1024-4,4*1024*1024+12);assert.equal((await digestBlob(new Blob([b]),{mask:[[4*1024*1024-4,16]]})).sha256,want);
const root=new URL('../dados/',import.meta.url).pathname;
let count=0;
for(const slug of await fs.readdir(root)){const m=JSON.parse(await fs.readFile(root+'/'+slug+'/manifesto.json'));for(const [rel,hash] of Object.entries(m.patch_sha256)){const b=new Uint8Array(await fs.readFile(root+'/'+slug+'/'+rel));assert.equal(createHash('sha256').update(b).digest('hex'),hash);parseBps(b);b[20]^=1;assert.throws(()=>parseBps(b));count++;}}
console.log('SHA-256 incremental: vetores e fragmentações OK. CRC-32 OK. Máscara atravessando blocos OK. BPS válidos/corrompidos:',count);
