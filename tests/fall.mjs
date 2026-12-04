import { webkit } from 'playwright';
const b = await webkit.launch(); const p = await (await b.newContext({viewport:{width:956,height:440}})).newPage();
const errs=[]; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8787/'); await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  app.mode='solo'; app.chars=['james','sarah']; app.scene = new app.LevelScene(app,{kind:'level',id:'t',cfg:{name:'T',ts:'meadow',bg:'park',chunks:['pit'],en:['critter']}});
  await sleep(300); const sc=app.scene, p0=sc.players[0]; sc.partnerMode='wait';
  const r={W:sc.L.W,H:sc.L.H, row13: Array.from({length:sc.L.W},(_, x)=>sc.solidTile(x,13)?'#':'.').join('')};
  p0.x = 19*16+8; p0.y = 12*16; p0.vy=0; const tr=[]; for(let i=0;i<12;i++){await sleep(120); tr.push([Math.round(p0.x),Math.round(p0.y),p0.hp,p0.state||p0.dead||''])}
  r.tr=tr; return r;
})));
console.log(errs); await b.close();
