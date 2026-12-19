"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const E=require("../public/radar.js");
const now=Date.UTC(2026,11,11,15)/1000,day=86400;
function fixture(){
 const daily=[],hourly=[];
 for(let i=100;i>=1;i--){const t=now-i*day,p=100+(100-i)*.3;daily.push([t,p,p+1.5,p-1.5,p+.1,100000]);}
 for(let i=90;i>=0;i--){const date=new Date((now-i*day)*1000);if(![0,6].includes(date.getUTCDay()))for(let j=0;j<7;j++){const t=Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate(),8+j)/1000,p=100+(90-i)*.5+j*.05;hourly.push([t,p,p+.4,p-.4,p+.1,100000]);}}
 return {symbol:"TEST",currency:"EUR",timezone:"UTC",quoteTime:now,daily,hourly};
}
test("Wilder ATR and RSI, scoring and stale data",()=>{
 const data=fixture(),r=E.evaluate(data,now);
 assert.equal(r.atr,3);assert.equal(r.rsi,100);assert.ok(r.ema>r.ma);assert.equal(r.rvol,1);assert.equal(r.stale,false);assert.equal(r.eligible,false);
 const old=E.evaluate(data,now+day);assert.equal(old.stale,true);assert.equal(old.eligible,false);
});
test("reject insufficient history and missing currency",()=>{
 const d=fixture();assert.throws(()=>E.evaluate({...d,hourly:d.hourly.slice(-20)},now),/insuficiente/);assert.throws(()=>E.evaluate({...d,currency:"GBp"},now),/Divisa/);
});
test("H4 does not cross days or gaps",()=>{
 const t=Date.UTC(2026,11,10,8)/1000,b=Array.from({length:7},(_,i)=>[t+i*3600,10,12,9,11,100]);
 const next=b.map(x=>[x[0]+day,...x.slice(1)]);
 const f=E.h4([...b,...next],t=>[new Date(t*1000).toISOString().slice(0,10)]);
 assert.equal(f.length,2);assert.equal(f[0][5],400);assert.equal(f[1][0],t+day);
});
test("provider fails closed with no secret or bad authorization",async()=>{
 const {radarRequest}=await import("../radar-provider.mjs");
 const req=new Request("https://example.test/api/radar?symbol=AAPL");
 assert.equal((await radarRequest(req,{})).status,503);
 assert.equal((await radarRequest(req,{RADAR_TOKEN:"x".repeat(32)})).status,401);
 const bad=new Request("https://example.test/api/radar?symbol=%2Fetc",{headers:{Authorization:"Bearer "+"x".repeat(32)}});
 assert.equal((await radarRequest(bad,{RADAR_TOKEN:"x".repeat(32)})).status,400);
});
