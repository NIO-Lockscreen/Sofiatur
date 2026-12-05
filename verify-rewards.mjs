import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.js';
import {roundaboutChoices} from './dist/roundabouts.js';
import {createDrivingLines} from './dist/driving-line.js';
import {createFreeDrive} from './dist/free-drive.js';
import {createMusic} from './dist/music.js';
import {createBoy} from './dist/boy.js';
import {createDuckRunner,createDucklingRunner} from './dist/duck-runner.js';
import {createDog,createRideDuck,createRocket,createUnicorn,createFireTruck,createBalloon,createTRex,createPig,BEACONS} from './dist/rides.js';
import {createBubbles} from './dist/bubbles.js';
import {createRainbowTrail} from './dist/rainbow-trail.js';
import {createCat} from './dist/cat-model.js';
import {createET5} from './dist/car-model.js';
import {createGirlModel} from './dist/girl.js';
import {setSantaSeason} from './dist/santa-hat.js';
setSantaSeason(false); // the sizes measured here are the ducks' and the children's own, without the Santa hats they wear in December (verify-santa-hats.mjs)
const data=JSON.parse(fs.readFileSync('dist/map.json','utf8'));
const everySpoken=new Set(); // every line said in all the games below, checked against the clips at the end
const code=fs.readFileSync('dist/game.js','utf8').replace(/^import .*?;\n/gm,'');
// Starts a fresh game (as after a page reload) with the given browser storage; the world records paint, boy and model calls.
async function launch(localStorage,{random}={}){ // random: what Math.random gives inside the game, for the bed's chance of another jump
 const els=new Map(),world={colour:null,trail:null,boy:null,bubbles:null,honks:0,skin:null,model:null};let callbacks=[],now=0;const canvasContext=new Proxy({},{get:()=>()=>{}});
 const element=id=>{if(!els.has(id))els.set(id,{hidden:false,textContent:'',value:'',checked:false,style:{},children:[],attrs:{},classes:new Set(),classList:{add(){},remove(){},toggle(c,on){on?this.owner.classes.add(c):this.owner.classes.delete(c);}},setAttribute(k,v){this.attrs[k]=v;},append(...v){this.children.push(...v)},replaceChildren(){this.children=[]},addEventListener(type,fn){(this.listeners??={})[type]=fn;},close(){this.open=false;},getContext(){return canvasContext}});const el=els.get(id);el.classList.owner=el;return el;};
 const listeners=new Map(),spoken=[],tts={cancel(){},speak:u=>{spoken.push(u.text);everySpoken.add(u.text);},getVoices:()=>[]},inside={created:0,enters:[],refreshes:[],picks:[],asleep:false,sleeps:0,wakes:0,jumping:false,jumps:0,on:null}; // spoken: every text say() speaks; inside: what game.js asks of the house (inside.js, stubbed here)
 const env={T,roundaboutChoices,createDrivingLines,createFreeDrive,createMusic,console,performance:{now:()=>now},document:{getElementById:element,createElement:()=>element(Symbol()),body:element('body'),addEventListener(){}},window:{addEventListener:(type,fn)=>listeners.set(type,fn),speechSynthesis:tts},speechSynthesis:tts,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},createInside:opts=>{inside.created++;inside.on=opts?.on;return {enter:(items,o)=>{inside.asleep=false;inside.jumping=false;inside.enters.push({items,o});},refresh:(items,o)=>inside.refreshes.push({items,o}),update(){},pick:()=>inside.picks.length?inside.picks.shift():null,get asleep(){return inside.asleep;},get jumping(){return inside.jumping;},jump:()=>!inside.asleep&&!inside.jumping&&(inside.jumping=true,++inside.jumps),sleep:()=>!inside.asleep&&(inside.asleep=true,inside.jumping=false,++inside.sleeps),wake:()=>inside.asleep&&!(inside.asleep=false)&&++inside.wakes};},setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:cb=>callbacks.push(cb),fetch:async()=>({ok:true,json:async()=>data}),
  createWorld:()=>({height:()=>160,update(){},resetCamera(){},setTurnArrow(){},setCarColour:c=>world.colour=c,setCarSkin:k=>world.skin=k,setCarModel:m=>world.model=m,setTrail:on=>world.trail=on,setBoy:on=>world.boy=on,setDuckRunner:on=>world.duckRunner=on,setDuckling:on=>world.duckling=on,setBubbles:on=>world.bubbles=on,setHover:on=>world.hover=on,setBalloonGirl:on=>world.balloonGirl=on,honk:()=>world.honks++})};
 if(localStorage)Object.defineProperty(env,'localStorage',{get:localStorage});
 if(random)env.Math=Object.assign(Object.create(Math),{random});
 const ctx=vm.createContext(env);
 const init=vm.runInContext(`(async()=>{${code}\n globalThis.test={arrive(){start();finish();},park(){parkAtKiwi();},home(){start();current=data.start;state='decision';parkAtHome();},ludvig(){parkAtLudvig();},freeDrive(x,z,v){if(state!=='free'){freeMode=true;start();}free.reset(x,z,0,v);freeVisits();},ishall(){parkAtIshall();},rema(){parkAtRema();},visit(n){start();active={e:{from:data.start,to:{kiwi:kiwiParking,ludvig:ludvigParking,lake:data.lakeside}[n]},line:{at(l,p){if(n==='lake'){const q=data.nodes[data.lakeside];p.set(q[0],100,q[1]);}},tangent(){}},len:0};arrive();},start(){start();},honkKey(){honk();},state:()=>state,snap:()=>snapshot(),stash:()=>stash,progress:()=>({arrivals,carColour,trailOn:behind==='trail',catOn:model==='cat'}),model:()=>model,behind:()=>behind};})()`,ctx);
 for(let i=0;i<12;i++){await Promise.resolve();const q=callbacks.splice(0);q.forEach(cb=>cb(now+=45));}await init;
 const key=(k,target={tagName:'BODY'})=>listeners.get('keydown')({key:k,repeat:false,target,preventDefault(){}});
 const tick=n=>{for(let i=0;i<n;i++){const q=callbacks.splice(0);q.forEach(cb=>cb(now+=45));}};
 // tap(hit): a short tap on the 3D view, which the stubbed house answers with hit (what inside.pick returns)
 const tap=(hit,dx=0)=>{inside.picks.push(hit);const c=element('world').listeners;c.pointerdown({clientX:100,clientY:100});c.pointerup({clientX:100+dx,clientY:100});};
 return {element,test:env.test,world,key,tick,spoken,inside,tap};
}
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};

// Before the first trip: no colour picker, a teaser, the black car and no trail.
let game=await launch(()=>storage);
assert.equal(game.element('rewards').hidden,true);assert.equal(game.element('rewardTeaser').hidden,false);assert.match(game.element('rewardTeaser').textContent,/overraskelse/);
assert.equal(game.world.colour,'#14171c');assert.equal(game.world.trail,false);

// First arrival: the colour picker unlocks and the button leads to the start screen, where it is shown.
game.test.arrive();assert.equal(game.test.progress().arrivals,1);assert.equal(game.element('unlock').hidden,false);assert.match(game.element('unlock').textContent,/farge/);
game.element('again').onclick();assert.equal(game.element('welcome').hidden,false);assert.equal(game.element('rewards').hidden,false);assert.equal(game.element('trailRow').hidden,true);
const swatches=game.element('carColours').children;assert.equal(swatches.length,13);assert.equal(swatches[11].hidden,true,'The rainbow colour waits for the eleventh trip');assert.equal(swatches[12].hidden,true,'The KIWI car is a secret until parked at KIWI');assert.ok(swatches[0].classes.has('on'),'Black is picked to begin with');
swatches[3].onclick();assert.equal(game.world.colour,'#7b4cc2');assert.ok(swatches[3].classes.has('on')&&!swatches[0].classes.has('on'));assert.equal(game.world.trail,false,'No trail yet');
swatches[3].onclick();
assert.ok(!fs.readFileSync('dist/index.html','utf8').includes('type="color"'),'No free colour wheel, only the ten colours (and the rainbow and KIWI)');
console.log('First arrival unlocks the colour picker on the start screen: OK');
// A colour saved from the old colour wheel becomes the nearest of the ten.
{const keep=store.get('sofiatur.fremgang');store.set('sofiatur.fremgang',JSON.stringify({arrivals:1,colour:'#12AB34'}));const g=await launch(()=>storage);assert.equal(g.world.colour,'#3b9a43','a green from the wheel is green');
 assert.ok(g.element('carColours').children[6].classes.has('on'),'and shows as picked');store.set('sofiatur.fremgang',keep);}

// The order since 30 September 2026: 1 colour picker, 2 running cat, 3 rainbow trail, 4 the horn, 11 the rainbow colour (the horn and the rainbow colour swapped places on 11 October 2026).
// After a reload the colour is kept; the second arrival turns the car into a running cat, with a switch back to the car on
// the start screen; the choice is kept after a reload.
game=await launch(()=>storage);assert.equal(game.world.colour,'#7b4cc2');assert.equal(game.element('rewards').hidden,false);assert.match(game.element('rewardTeaser').textContent,/én gang til/);
game.test.arrive();assert.equal(game.test.progress().arrivals,2);assert.equal(game.world.model,'cat');assert.match(game.element('unlock').textContent,/katt/);assert.match(game.element('again').textContent,/katten/);
game.element('again').onclick();assert.equal(game.element('modelRow').hidden,false);assert.ok(game.element('model-cat').classes.has('on'));assert.equal(game.element('model-dog').hidden,true,'The dog waits for the fifth trip');assert.equal(game.element('trailRow').hidden,true,'The trail waits for the third trip');assert.equal(game.element('rewardTeaser').hidden,false,'More surprises to come');
assert.equal(game.world.trail,false);assert.equal(game.world.colour,'#14171c','the new cat comes in its own colour, black, not the purple of the car (4 November 2026)');
game.element('carColours').children[3].onclick();assert.equal(game.world.colour,'#7b4cc2','and can then be painted purple');
game.element('model-car').onclick();assert.equal(game.world.model,'car');game=await launch(()=>storage);assert.equal(game.world.model,'car','Car remembered');
game.element('model-cat').onclick();game=await launch(()=>storage);assert.equal(game.world.model,'cat','Cat remembered');
game.element('carColours').children[3].onclick();assert.equal(game.world.colour,'#7b4cc2','a purple cat again');
console.log('Second arrival turns the car into a running cat; the switch survives a reload: OK');

// Third arrival: the rainbow trail (on by default), with its switch on the start screen, remembered after a reload.
game.test.arrive();assert.equal(game.test.progress().arrivals,3);assert.equal(game.world.trail,true);assert.match(game.element('unlock').textContent,/regnbuespor/);assert.equal(game.world.boy,false,'Ludvig waits for a visit');assert.equal(game.element('ludvigRow').hidden,true);
game.element('again').onclick();assert.equal(game.element('trailRow').hidden,false);assert.equal(game.element('trail').checked,true);assert.equal(game.element('carColours').children[11].hidden,true,'The rainbow colour waits for the eleventh trip');
game.element('trail').onchange({target:{checked:false}});assert.equal(game.world.trail,false);
game=await launch(()=>storage);assert.equal(game.world.trail,false,'Trail switch is remembered');assert.equal(game.element('trail').checked,false);game.element('trail').onchange({target:{checked:true}});
console.log('Third arrival unlocks the rainbow trail; the trail switch survives a reload: OK');

// Fourth arrival (11 October 2026, swapped with the rainbow colour, which was the fourth): the horn, with its button on the start screen; the colour is left as it is and the rainbow waits for the eleventh trip.
game.test.arrive();assert.equal(game.test.progress().arrivals,4);assert.equal(game.world.colour,'#7b4cc2','the colour is left as it was');assert.match(game.element('unlock').textContent,/tute/);assert.equal(game.element('horn').hidden,false,'The horn button');assert.match(game.element('again').textContent,/tute/);
game.element('again').onclick();assert.equal(game.element('carColours').children[11].hidden,true,'The rainbow colour still waits');assert.equal(game.element('rewardTeaser').hidden,false,'More surprises after the fourth trip');game.test.start();game.element('horn').onclick();assert.equal(game.world.honks,1,'Honking makes the ride react');
game.test.honkKey();assert.equal(game.world.honks,2,'H honks too');
game=await launch(()=>storage);assert.equal(game.world.colour,'#7b4cc2','Colour remembered');assert.equal(game.world.model,'cat','A purple cat');assert.equal(game.world.trail,true);assert.equal(game.element('horn').hidden,false,'The horn is remembered');
// Fifth, sixth and seventh arrival (3 October 2026): the dog, the duck and the rocket, each chosen at once and kept after a reload; then no more.
game.test.arrive();assert.equal(game.test.progress().arrivals,5);assert.equal(game.world.model,'dog');assert.match(game.element('unlock').textContent,/hund/);assert.match(game.element('again').textContent,/hunden/);
game.element('again').onclick();assert.equal(game.element('model-dog').hidden,false);assert.ok(game.element('model-dog').classes.has('on'));assert.equal(game.element('model-duck').hidden,true);assert.equal(game.element('rewardTeaser').hidden,false);
game.test.arrive();assert.equal(game.world.model,'duck');assert.match(game.element('unlock').textContent,/and/);game.element('again').onclick();assert.equal(game.element('model-duck').hidden,false);assert.equal(game.element('model-rocket').hidden,true);
game.test.arrive();assert.equal(game.world.model,'rocket');assert.match(game.element('unlock').textContent,/rakett/);game.element('again').onclick();assert.equal(game.element('model-rocket').hidden,false);assert.equal(game.element('rewardTeaser').hidden,false,'More to come after the seventh trip');
game.element('model-dog').onclick();assert.equal(game.world.model,'dog');game=await launch(()=>storage);assert.equal(game.world.model,'dog','The dog remembered');assert.equal(game.world.colour,'#14171c','switched to, the dog is black, its own colour');
// Trips 8 to 13 (3 October 2026): the unicorn, soap bubbles (an alternative behind the car), the fire engine, the horn, the hot-air balloon and last the T. rex.
game.test.arrive();assert.equal(game.test.progress().arrivals,8);assert.equal(game.world.model,'unicorn');assert.match(game.element('unlock').textContent,/enhjørning/);game.element('again').onclick();assert.equal(game.element('model-unicorn').hidden,false);assert.equal(game.element('bubblesRow').hidden,true);
game.test.arrive();assert.match(game.element('unlock').textContent,/såpebobler/);assert.equal(game.world.bubbles,true,'Bubbles on at once');assert.equal(game.world.trail,false,'instead of the trail');game.element('again').onclick();assert.equal(game.element('bubblesRow').hidden,false);assert.equal(game.element('bubbles').checked,true);
game.element('trail').onchange({target:{checked:true}});assert.equal(game.world.trail,true);assert.equal(game.world.bubbles,false,'The trail switches the bubbles off');game.element('bubbles').onchange({target:{checked:true}});assert.equal(game.world.bubbles,true);assert.equal(game.world.trail,false);
game.test.arrive();assert.equal(game.world.model,'firetruck');assert.equal(game.world.colour,'#c62828','The fire engine comes red, the standard one');assert.match(game.element('unlock').textContent,/brannbil/);assert.equal(game.element('horn').hidden,false,'The horn has been there since the fourth trip');
game.test.arrive();assert.equal(game.test.progress().arrivals,11);assert.equal(game.world.colour,'rainbow','The rainbow colour that changes all the time, picked at once');assert.match(game.element('unlock').textContent,/regnbuebil/);assert.match(game.element('again').textContent,/regnbuebilen/);
game.element('again').onclick();{const rainbowButton=game.element('carColours').children[11];assert.equal(rainbowButton.hidden,false);assert.ok(rainbowButton.classes.has('on'));game.element('carColours').children[1].onclick();assert.equal(game.world.colour,'#c62828','a colour can still be picked');rainbowButton.onclick();assert.equal(game.world.colour,'rainbow');}
game=await launch(()=>storage);assert.equal(game.world.colour,'rainbow','Rainbow colour remembered');
game.test.arrive();assert.equal(game.world.model,'balloon');assert.match(game.element('unlock').textContent,/luftballong/);game.element('again').onclick();assert.equal(game.element('rewardTeaser').hidden,false);
game.test.arrive();assert.equal(game.test.progress().arrivals,13);assert.equal(game.world.model,'trex');assert.match(game.element('unlock').textContent,/T-rex/);assert.match(game.element('unlock').textContent,/alle overraskelsene/);
game.element('again').onclick();for(const m of ['car','cat','dog','duck','rocket','unicorn','firetruck','balloon','trex'])assert.equal(game.element('model-'+m).hidden,false,m+' in the picker');assert.equal(game.element('rewardTeaser').hidden,false,'The thirteen trips are done, but the secrets are not');assert.equal(game.element('rewardTeaser').textContent,'🔎 8 hemmeligheter mangler fortsatt');
game=await launch(()=>storage);assert.equal(game.world.model,'trex','The T. rex remembered');assert.equal(game.world.bubbles,true,'and the bubbles');
game.test.arrive();assert.equal(game.element('unlock').hidden,true,'No new reward on later trips');assert.match(game.element('again').textContent,/en gang til/);
game.element('again').onclick();assert.equal(game.test.state(),'intro','Without a new reward too, "Kjør en gang til" goes to the start screen');assert.equal(game.element('welcome').hidden,false);assert.equal(game.element('rewards').hidden,false,'with the car to choose');assert.equal(game.element('driveHud').hidden,true,'and no drive screen');
store.set('sofiatur.fremgang',JSON.stringify({arrivals:8,model:'trex',behind:'bubbles'}));game=await launch(()=>storage);assert.equal(game.world.model,'car','The T. rex only after thirteen trips');assert.equal(game.world.bubbles,false,'bubbles only after nine');
store.set('sofiatur.fremgang',JSON.stringify({arrivals:5,model:'rocket'}));game=await launch(()=>storage);assert.equal(game.world.model,'car','The rocket only after seven trips');
console.log('Fourth arrival unlocks the horn, then the dog, duck, rocket, unicorn, soap bubbles, fire engine, the rainbow colour (eleventh), hot-air balloon and last the T. rex; everything survives a reload: OK');

// The secrets (6 October 2026): the KIWI car, Ludvig, the running duck, the taxi, the pig and the hover car are found by exploring, not by trips (then the spider and, since 5 December 2026, the EL6). Once all thirteen
// trips are made the start card says how many are still missing; the debug keys move between the trip hint and the count.
{const keep=store.get('sofiatur.fremgang');
 const teaser=async progress=>{store.set('sofiatur.fremgang',JSON.stringify(progress));const g=await launch(()=>storage);return {g,hidden:g.element('rewardTeaser').hidden,text:g.element('rewardTeaser').textContent};};
 const base={arrivals:13};
 let t=await teaser({...base});assert.equal(t.hidden,false);assert.equal(t.text,'🔎 8 hemmeligheter mangler fortsatt','nothing found: all eight');
 t=await teaser({...base,kiwi:'on'});assert.equal(t.text,'🔎 7 hemmeligheter mangler fortsatt','the KIWI car counts');
 t=await teaser({...base,kiwi:'on',ludvig:'on'});assert.equal(t.text,'🔎 6 hemmeligheter mangler fortsatt','Ludvig counts');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on'});assert.equal(t.text,'🔎 5 hemmeligheter mangler fortsatt','the running duck counts; the taxi, the pig, the hover car, the spider and the EL6 are still missing');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on'});assert.equal(t.text,'🔎 5 hemmeligheter mangler fortsatt','Dalgård ishall alone is not a secret: the taxi waits for Rema 1000');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on'});assert.equal(t.text,'🔎 4 hemmeligheter mangler fortsatt','the taxi counts (KIWI, Ludvig, Dalgård ishall, Rema 1000 and the kindergarten); the pig, the hover car, the spider and the EL6 are missing');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',pig:'on'});assert.equal(t.text,'🔎 2 hemmeligheter mangler fortsatt','the pig opens the hover car: the spider (it waits for the next arrival) and the EL6 are left');t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',pig:'on',spider:'on'});assert.equal(t.text,'🔎 1 hemmelighet mangler fortsatt','only the EL6');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',pig:'on',spider:'on',el6:'on'});assert.equal(t.hidden,true,'all eight found, no teaser');t=await teaser({...base,el6:'on'});assert.equal(t.text,'🔎 7 hemmeligheter mangler fortsatt','the EL6 counts on its own');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',pig:'on'});assert.equal(t.text,'🔎 4 hemmeligheter mangler fortsatt','the pig counts, but without the taxi there is no hover car (and so no spider)');
 // Before the thirteenth trip the card keeps its hint about the next trip; the count is for when the trips are done.
 t=await teaser({arrivals:12,kiwi:'on'});assert.match(t.text,/én gang til/);assert.doesNotMatch(t.text,/hemmelighet/);
 // The debug keys: one trip fewer shows the hint, one more the count, and the count follows what is found (the visits and the pig, as they happen).
 t=await teaser({...base});game=t.g;game.key('z');assert.match(game.element('rewardTeaser').textContent,/én gang til/,'Z: 12 trips');game.key('x');assert.equal(game.element('rewardTeaser').textContent,'🔎 8 hemmeligheter mangler fortsatt','X: 13 trips');
 game.test.park();game.element('again').onclick?.();game.test.ludvig();assert.equal(game.element('rewardTeaser').textContent,'🔎 6 hemmeligheter mangler fortsatt','KIWI and Ludvig visited');
 game.test.ishall();game.test.rema();assert.equal(game.element('rewardTeaser').textContent,'🔎 5 hemmeligheter mangler fortsatt','the duck is still missing, so the taxi is too');
 // The hint under the count (7 October 2026): one missing secret at a time, a riddle that never says what to do, the next one each time Sofia comes home.
 const HINTS=['En hemmelig bil gjemmer seg hos en grønn butikk i nabolaget.','En venn bor like ved barnehagen, litt bortgjemt. Han savner deg!','Ved et vann bor en kjempestor and. Den liker å høre fra en av sine egne.','Taxien kommer til dem som har vært på mange andre steder enn barnehagen.','Noe rosa gjemmer seg inne i huset ditt. Se etter en krøllete hale!','Noe fra fremtiden venter helt til slutt.','Når bilen kan sveve, venter en venn med åtte bein ved barnehagen.','Når bilen er hvit som snø og kjører en tur, kan den vokse seg stor.'];
 const hintOf=g=>g.element('secretHint').hidden?null:g.element('secretHint').textContent,home=g=>{g.element('goInside').onclick();g.element('goOut').onclick();};
 t=await teaser({...base});assert.equal(hintOf(t.g),'💡 '+HINTS[0],'the first missing secret gets the first hint');
 const seen=[];for(let n=0;n<8;n++){seen.push(hintOf(t.g));home(t.g);}
 assert.deepEqual([...seen],HINTS.map(h=>'💡 '+h),'each time Sofia comes home the next missing secret has its hint');assert.equal(hintOf(t.g),'💡 '+HINTS[0],'and then it starts again');
 for(const h of HINTS)assert.doesNotMatch(h,/parker|besøk|tut|honk|trykk|kjør til/i,'a hint says where or who, never what to do: '+h);
 const stable=hintOf(t.g);t.g.element('carColours').children[1].onclick();assert.equal(hintOf(t.g),stable,'a tap on the start card does not change the hint');
 t=await teaser({...base,kiwi:'on',ludvig:'on'});assert.equal(hintOf(t.g),'💡 '+HINTS[2],'only the missing ones have hints: the duck first');home(t.g);assert.equal(hintOf(t.g),'💡 '+HINTS[3]);
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on'});assert.equal(hintOf(t.g),'💡 '+HINTS[4],'the taxi found: the pig is next');home(t.g);assert.equal(hintOf(t.g),'💡 '+HINTS[5],'and then the hover car');home(t.g);assert.equal(hintOf(t.g),'💡 '+HINTS[6],'and the spider last');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',pig:'on'});assert.equal(hintOf(t.g),'💡 '+HINTS[6],'the hover car found: the spider is next');home(t.g);assert.equal(hintOf(t.g),'💡 '+HINTS[7],'and the EL6');t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',pig:'on',spider:'on'});assert.equal(hintOf(t.g),'💡 '+HINTS[7],'the spider found: the EL6 is the one left');
 t=await teaser({...base,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',pig:'on',spider:'on',el6:'on'});assert.equal(hintOf(t.g),null,'all eight found: no hint');
 t=await teaser({arrivals:12});assert.equal(hintOf(t.g),null,'no hint before the thirteenth trip: the card hints at the next trip');
 t=await teaser({arrivals:13});game=t.g;game.key('z');assert.equal(hintOf(game),null,'Z: back to 12 trips, no hint');game.key('x');assert.equal(hintOf(game),'💡 '+HINTS[0],'X: 13 trips, the hint is there');
 // The T. rex card no longer claims that every surprise is found: it is about the trips.
 assert.ok(!fs.readFileSync('dist/game.js','utf8').includes('Du har funnet alle overraskelsene!'),'the T. rex says the surprises from the trips');
 if(keep===undefined)store.delete('sofiatur.fremgang');else store.set('sofiatur.fremgang',keep);}
console.log('Secrets: counted on the start card once the thirteen trips are made (the KIWI car, Ludvig, the duck, the taxi, the pig, the hover car), with a riddle-hint for one of the missing at a time: OK');

// Rewards that are not unlocked yet cannot be forced through storage.
store.set('sofiatur.fremgang',JSON.stringify({arrivals:1,colour:'rainbow',model:'cat'}));game=await launch(()=>storage);assert.equal(game.world.colour,'#14171c');assert.equal(game.world.model,'car');assert.equal(game.world.trail,false);
store.set('sofiatur.fremgang',JSON.stringify({arrivals:3,colour:'rainbow',model:'cat'}));game=await launch(()=>storage);assert.equal(game.world.colour,'#14171c','Rainbow colour only after four trips');assert.equal(game.world.model,'cat');
console.log('Locked rewards stay locked: OK');

// Blocked or damaged storage starts from scratch.
game=await launch(()=>{throw new Error('SecurityError');});assert.deepEqual({...game.test.progress()},{arrivals:0,carColour:'#14171c',trailOn:true,catOn:false});assert.equal(game.element('rewards').hidden,true);
store.set('sofiatur.fremgang','{"arrivals":"lots","colour":"red; x"}');game=await launch(()=>storage);assert.deepEqual({...game.test.progress()},{arrivals:0,carColour:'#14171c',trailOn:true,catOn:false});
console.log('Blocked or damaged storage falls back to the locked start: OK');

// Secret: parking at KIWI unlocks the KIWI car, even before the first trip; it shows with black on the start screen.
store.clear();game=await launch(()=>storage);assert.equal(game.element('rewards').hidden,true);game.test.park();
assert.equal(game.world.skin,'kiwi');assert.equal(game.world.colour,'#5fae36');assert.equal(game.element('rewards').hidden,false);
const all=game.element('carColours').children,kiwiButton=all.at(-1);assert.equal(kiwiButton.hidden,false);assert.ok(kiwiButton.classes.has('on'));assert.ok(all.slice(1,-1).every(b=>b.hidden),'Other colours wait for the first trip');
all[0].onclick();assert.equal(game.world.skin,null);assert.equal(game.world.colour,'#14171c');kiwiButton.onclick();
game=await launch(()=>storage);assert.equal(game.world.skin,'kiwi','KIWI car remembered');game.test.park();assert.equal(game.world.skin,'kiwi');
game.element('carColours').children[0].onclick();assert.equal(game.world.skin,null);game.test.park();assert.equal(game.world.skin,'kiwi','Every visit to KIWI puts the KIWI paint back on');assert.equal(game.world.colour,'#5fae36');assert.match(game.element('toast').textContent,/KIWI-bilen/);
console.log('Parking at KIWI unlocks the secret KIWI car, and every later visit switches to it: OK');

// Home and Ludvig: parking at home brings the start screen with the car colours back after a moment; Bøckmans veg 102 is a visit to Ludvig.
store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:1}));game=await launch(()=>storage);game.test.home();
assert.equal(game.test.state(),'decision','Parked at home, the car waits');assert.match(game.element('toast').textContent,/Hjemme/);game.tick(30);assert.equal(game.test.state(),'decision','still home after 1.4 s');
game.tick(40);assert.equal(game.test.state(),'intro','Back on the start screen');assert.equal(game.element('welcome').hidden,false);assert.equal(game.element('rewards').hidden,false,'with the car colours');
console.log('Parking at home brings the colour picker back: OK');

// Ludvig: the first visit to Bøckmans veg 102 unlocks him (even before the first trip), and he runs after the car at once; on the start screen
// he and the rainbow trail are alternatives: switching one on switches the other off, both may be off, and the choice is remembered.
store.clear();game=await launch(()=>storage);assert.equal(game.world.boy,false);assert.equal(game.element('rewards').hidden,true);
game.test.ludvig();assert.match(game.element('toast').textContent,/Du besøker Ludvig/);assert.equal(game.world.boy,true,'Ludvig runs after the car after the first visit');
assert.equal(game.element('rewards').hidden,false);assert.equal(game.element('ludvigRow').hidden,false);assert.equal(game.element('ludvig').checked,true);assert.equal(game.element('trailRow').hidden,true,'No trail before the third trip');
game.test.ludvig();assert.equal(game.world.boy,true);assert.doesNotMatch(game.element('toast').textContent,/Nå løper/,'Later visits only say hello');
store.set('sofiatur.fremgang',JSON.stringify({...JSON.parse(store.get('sofiatur.fremgang')),arrivals:3}));game=await launch(()=>storage);
assert.equal(game.world.boy,true,'Ludvig remembered');assert.equal(game.world.trail,false,'never both');assert.equal(game.element('trailRow').hidden,false);assert.equal(game.element('trail').checked,false);
game.element('trail').onchange({target:{checked:true}});assert.equal(game.world.trail,true);assert.equal(game.world.boy,false,'The trail switches Ludvig off');assert.equal(game.element('ludvig').checked,false);
game.element('ludvig').onchange({target:{checked:true}});assert.equal(game.world.boy,true);assert.equal(game.world.trail,false,'Ludvig switches the trail off');
game.element('ludvig').onchange({target:{checked:false}});assert.equal(game.world.boy,false);assert.equal(game.world.trail,false,'Both off');
game=await launch(()=>storage);assert.equal(game.test.behind(),'none','Both off is remembered');
// Every visit to Ludvig puts him back behind the car, and every visit to KIWI the KIWI paint, Ludvig still running after it (driven there, through arrive()).
game.element('trail').onchange({target:{checked:true}});game.test.visit('ludvig');assert.equal(game.test.behind(),'ludvig');assert.equal(game.world.boy,true,'A visit puts Ludvig back behind the car');assert.equal(game.world.trail,false);assert.match(game.element('toast').textContent,/igjen/);
game.test.visit('kiwi');assert.equal(game.world.skin,'kiwi','The KIWI paint at KIWI');assert.equal(game.world.boy,true,'and Ludvig still runs after it');
game.element('carColours').children[0].onclick();game.element('ludvig').onchange({target:{checked:false}});assert.equal(game.world.skin,null);assert.equal(game.world.boy,false);
for(let k=0;k<3;k++){game.test.visit('ludvig');assert.equal(game.world.boy,true,'Ludvig after visit '+(k+2));game.test.visit('kiwi');assert.equal(game.world.skin,'kiwi','KIWI after visit '+(k+2));assert.equal(game.world.boy,true);game.element('carColours').children[0].onclick();game.element('trail').onchange({target:{checked:true}});}
game.test.visit('kiwi');game.test.visit('ludvig');game=await launch(()=>storage);assert.equal(game.world.skin,'kiwi');assert.equal(game.world.boy,true,'both remembered');
store.set('sofiatur.fremgang',JSON.stringify({arrivals:3,behind:'ludvig'}));game=await launch(()=>storage);assert.equal(game.world.boy,false,'Ludvig cannot be forced through storage');assert.equal(game.world.trail,true);
console.log('Visiting Ludvig unlocks him; he and the rainbow trail are alternatives on the start screen: OK');
// Free driving counts visits too: driving into KIWI's or Ludvig's parking place is a visit, again once the car has been away; home and the
// kindergarten end the drive, so there the car must stop (and the game says so on the way in).
{store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:3}));game=await launch(()=>storage);const node=n=>data.nodes[n],drive=(n,dx,v=12)=>game.test.freeDrive(node(n)[0]+dx,node(n)[1],v);
 drive('kiwi-parkering',3);assert.equal(game.test.state(),'free');assert.equal(game.world.skin,'kiwi','Driving into KIWI puts the KIWI paint on');assert.match(game.element('toast').textContent,/KIWI/);
 game.element('carColours').children[0].onclick();drive('kiwi-parkering',5);assert.equal(game.world.skin,null,'not again while still there');
 drive('kiwi-parkering',45);drive('kiwi-parkering',2);assert.equal(game.world.skin,'kiwi','again after driving away and back');
 drive('ludvig-parkering',2);assert.equal(game.world.boy,true,'Driving into Ludvig\'s yard is a visit');assert.match(game.element('toast').textContent,/Du besøker Ludvig/);
 game.element('trail').onchange({target:{checked:true}});assert.equal(game.world.boy,false);drive('ludvig-parkering',40);drive('ludvig-parkering',-3);assert.equal(game.world.boy,true,'and every visit puts him back behind the car');
 drive(data.lakeside,3);assert.match(game.element('toast').textContent,/Lianvannet/,'Lianvannet too');
 drive(data.goal,5);assert.equal(game.test.state(),'free','Passing the kindergarten does not end the drive');assert.match(game.element('toast').textContent,/Brems for å parkere ved barnehagen/);
 drive(data.goal,5,0);assert.equal(game.test.state(),'finished','Stopping there does');assert.equal(game.test.progress().arrivals,4,'and counts the trip');assert.equal(game.element('freeControls').hidden,true);assert.match(game.element('finishSummary').textContent,/frikjøring/);
 game=await launch(()=>storage);drive(data.start,3,0);assert.equal(game.test.state(),'free','Starting at home is not a visit home');
 drive(data.start,40);drive(data.start,4,0);assert.match(game.element('toast').textContent,/Hjemme/);game.tick(70);assert.equal(game.test.state(),'intro','Stopping at home again brings the start screen back');}
{const f=createFreeDrive(data,()=>100);for(const n of ['kiwi-parkering','ludvig-parkering','ishall-parkering','rema-parkering','bunnpris-parkering',data.lakeside,data.goal,data.start])assert.equal(f.blocked(...data.nodes[n]),false,n+' can be reached in free driving');}
console.log('Free driving counts visits: KIWI, Ludvig, Lianvannet, the kindergarten and home, all within reach: OK');
// RE-ward (4 October 2026), a kind of prestige: the settings button saves everything unlocked and starts over with nothing; the rollback brings the latest saved
// game back. Both are two taps. The saved games are a stack, and they are remembered on the device.
{const big={arrivals:11,colour:'#c62828',model:'dog',kiwi:'on',ludvig:'on',duck:'on',behind:'duck'},tap=(g,id)=>g.element(id).onclick();
 // Nothing to save in a new game: the button is off and there is nothing to roll back to.
 store.clear();let g=await launch(()=>storage);assert.equal(g.element('reAward').disabled,true,'Nothing unlocked: nothing to save');assert.equal(g.element('reAwardRollback').hidden,true);assert.equal(g.element('reAwardSaved').hidden,true);assert.match(g.element('reAwardHelp').textContent,/Kom fram til barnehagen/);
 tap(g,'reAward');tap(g,'reAward');assert.equal(g.test.progress().arrivals,0);assert.equal(store.has('sofiatur.re-ward'),false,'and a double tap saves nothing');
 // The first tap only arms the button.
 store.set('sofiatur.fremgang',JSON.stringify(big));g=await launch(()=>storage);assert.equal(g.element('reAward').disabled,false);assert.equal(g.element('reAward').textContent,'RE-ward');
 assert.equal(g.world.model,'dog');assert.equal(g.world.duckRunner,true);assert.equal(g.element('horn').hidden,false);
 tap(g,'reAward');assert.match(g.element('reAward').textContent,/Trykk igjen/);assert.ok(g.element('reAward').classes.has('armed'));assert.equal(g.test.progress().arrivals,11,'One tap changes nothing');assert.equal(store.has('sofiatur.re-ward'),false);
 // The second tap saves the game and starts over with nothing: no trips, the black car, no rides, no secrets, no trail, no horn, the start screen.
 tap(g,'reAward');assert.equal(g.test.progress().arrivals,0,'RE-ward: all progress is gone');assert.equal(g.world.model,'car');assert.equal(g.world.colour,'#14171c');assert.equal(g.world.trail,false);assert.equal(g.world.boy,false);assert.equal(g.world.duckRunner,false);assert.equal(g.world.bubbles,false);assert.equal(g.world.skin,null);
 assert.equal(g.element('horn').hidden,true);assert.equal(g.test.state(),'intro');assert.equal(g.element('welcome').hidden,false);assert.equal(g.element('rewards').hidden,true,'no colours yet');assert.equal(g.element('rewardTeaser').hidden,false);assert.equal(g.element('ludvigRow').hidden,true);assert.equal(g.element('duckRunnerRow').hidden,true);assert.equal(g.element('menu').open,false,'the menu closes');
 assert.match(g.element('toast').textContent,/RE-ward/);assert.equal(g.element('reAward').disabled,true,'and there is nothing new to save yet');assert.equal(g.element('reAward').textContent,'RE-ward');
 assert.deepEqual(JSON.parse(store.get('sofiatur.fremgang')),{arrivals:0,colour:'#14171c',trail:'on',behind:'trail',kiwi:'off',ludvig:'off',duck:'off',model:'car',ishall:'off',rema:'off',taxi:'off',pig:'off',inside:'off',hoverSeen:'off',hover:'on',spider:'off',el6:'off'},'the new game is the saved progress');
 assert.deepEqual(JSON.parse(store.get('sofiatur.re-ward')).saves,[big2(big)],'the old game is kept');
 assert.equal(g.element('reAwardRollback').hidden,false);assert.equal(g.element('reAwardSaved').hidden,false);assert.equal(g.element('reAwardSaved').textContent,'Lagret spill: 11 turer · KIWI · Ludvig · anda');
 // The new game is played: trips unlock again from the first (a colour, a cat), not the old ones.
 g.test.arrive();assert.equal(g.test.progress().arrivals,1);assert.equal(g.world.model,'car');assert.match(g.element('unlock').textContent,/farge/);g.element('again').onclick();g.test.arrive();assert.equal(g.world.model,'cat','the second trip gives the cat again');
 g.element('carColours').children[1].onclick();
 // One tap on the rollback only arms it; another tap elsewhere changes the arming; the menu closing disarms.
 tap(g,'reAwardRollback');assert.match(g.element('reAwardRollback').textContent,/forkastes/);assert.equal(g.test.progress().arrivals,2);tap(g,'reAward');assert.equal(g.element('reAwardRollback').classes.has('armed'),false,'arming the other button disarms this one');assert.equal(g.test.progress().arrivals,2,'and nothing happened');
 // The rollback brings the old game back: trips, colour, ride, secrets, what runs behind the car, the horn; the new game is dropped.
 tap(g,'reAwardRollback');tap(g,'reAwardRollback');assert.equal(g.test.progress().arrivals,11,'Rolled back');assert.equal(g.world.model,'dog');assert.equal(g.world.colour,'#c62828');assert.equal(g.world.skin,null);assert.equal(g.world.duckRunner,true);assert.equal(g.element('horn').hidden,false);assert.equal(g.element('ludvigRow').hidden,false);assert.equal(g.element('duckRunnerRow').hidden,false);assert.equal(g.test.behind(),'duck');
 assert.deepEqual(JSON.parse(store.get('sofiatur.fremgang')),big2(big),'the old game is the saved progress again');assert.equal(g.test.state(),'intro');assert.match(g.element('toast').textContent,/Tilbake til det lagrede spillet · 11 turer · KIWI · Ludvig · anda/);
 assert.equal(g.element('reAwardRollback').hidden,true,'one rollback uses the save');assert.deepEqual(JSON.parse(store.get('sofiatur.re-ward')).saves,[]);
 // The saved game survives a reload (and so does what the new game has become), also with no unlocks in the new one.
 tap(g,'reAward');tap(g,'reAward');g=await launch(()=>storage);assert.equal(g.test.progress().arrivals,0);assert.equal(g.element('reAwardRollback').hidden,false,'Remembered on the device');assert.equal(g.element('reAwardSaved').textContent,'Lagret spill: 11 turer · KIWI · Ludvig · anda');
 tap(g,'reAwardRollback');tap(g,'reAwardRollback');assert.equal(g.test.progress().arrivals,11,'Rolled back after a reload, with no unlocks in the new game');assert.equal(g.world.model,'dog');
 // A second RE-ward does not overwrite the first: the saved games are a stack, the latest comes back first.
 tap(g,'reAward');tap(g,'reAward');g.test.arrive();g.element('again').onclick();g.test.arrive();g.element('again').onclick();tap(g,'reAward');tap(g,'reAward');assert.equal(g.test.progress().arrivals,0);
 assert.equal(JSON.parse(store.get('sofiatur.re-ward')).saves.length,2);assert.equal(g.element('reAwardSaved').textContent,'Lagret spill: 2 turer (2 lagrede)','the latest is shown');
 tap(g,'reAwardRollback');tap(g,'reAwardRollback');assert.equal(g.test.progress().arrivals,2);assert.equal(g.world.model,'cat','The latest save first');assert.equal(g.element('reAwardSaved').textContent,'Lagret spill: 11 turer · KIWI · Ludvig · anda');
 tap(g,'reAwardRollback');tap(g,'reAwardRollback');assert.equal(g.test.progress().arrivals,11,'then the one before it');assert.equal(g.element('reAwardRollback').hidden,true);
 // Damaged storage: a broken stack is ignored, a bad entry is dropped, and a restored game is checked as a saved one always is (a ride not yet earned is the car).
 store.set('sofiatur.re-ward','{not json');g=await launch(()=>storage);assert.equal(g.element('reAwardRollback').hidden,true,'broken JSON: no rollback, no crash');
 store.set('sofiatur.re-ward',JSON.stringify({v:1,saves:[null,'x',7,{arrivals:'4',model:'rocket',duck:'on',behind:'duck',kiwi:'on',colour:'kiwi'}]}));store.delete('sofiatur.fremgang');g=await launch(()=>storage);
 assert.equal(g.element('reAwardSaved').textContent,'Lagret spill: 4 turer · KIWI · anda','only the real save is kept');tap(g,'reAwardRollback');tap(g,'reAwardRollback');assert.equal(g.test.progress().arrivals,4);assert.equal(g.world.model,'car','the rocket needs seven trips');assert.equal(g.world.skin,'kiwi');assert.equal(g.world.duckRunner,true);
 store.set('sofiatur.re-ward',JSON.stringify({v:1,saves:Array.from({length:30},(_,i)=>({arrivals:i+1}))}));g=await launch(()=>storage);assert.equal(g.test.stash().length,20,'at most 20 saved games');assert.equal(g.test.stash().at(-1).arrivals,30);
 // Blocked storage: the game still works, and the RE-ward and the rollback work for as long as the page is open.
 const blocked={getItem(){throw new Error('blocked');},setItem(){throw new Error('blocked');}};g=await launch(()=>blocked);g.test.arrive();g.element('again').onclick();assert.equal(g.element('reAward').disabled,false);tap(g,'reAward');tap(g,'reAward');assert.equal(g.test.progress().arrivals,0);tap(g,'reAwardRollback');tap(g,'reAwardRollback');assert.equal(g.test.progress().arrivals,1,'blocked storage');
 function big2(x){return {ishall:'off',rema:'off',taxi:'off',pig:'off',inside:'off',hoverSeen:'off',hover:'on',spider:'off',el6:'off',...x,trail:'off'};}} // a save as the game writes it: what the test leaves out is as in a new game
console.log('RE-ward: saves everything unlocked and starts over, the rollback brings the saved game back (two taps each, a stack, kept on the device): OK');
// RE-ward and what came after it (7 October 2026): the places visited, the taxi, the pig, the hover car and the house are saved, cleared and brought back too.
{const tap=(g,id)=>g.element(id).onclick(),full={arrivals:13,colour:'#1f63c6',model:'pig',behind:'bubbles',kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',taxi:'on',pig:'on',inside:'on',hoverSeen:'on',hover:'off',spider:'off',el6:'off'};
 store.clear();store.set('sofiatur.fremgang',JSON.stringify(full));let g=await launch(()=>storage);
 assert.equal(g.world.model,'pig');assert.equal(g.world.balloonGirl,true);assert.equal(g.world.hover,false,'the hover switch is off in this save');assert.equal(g.element('model-taxi').hidden,false);assert.equal(g.element('hoverRow').hidden,false);assert.equal(g.element('hornHome').hidden,false);
 tap(g,'reAward');tap(g,'reAward');
 // a new game: none of it is left
 assert.equal(g.world.model,'car');assert.equal(g.world.balloonGirl,false,'she is in the balloon again only once she has been inside');assert.equal(g.element('model-taxi').hidden,true);assert.equal(g.element('model-pig').hidden,true);assert.equal(g.element('hoverRow').hidden,true);assert.equal(g.element('hornHome').hidden,true);
 assert.deepEqual(JSON.parse(store.get('sofiatur.fremgang')),{arrivals:0,colour:'#14171c',trail:'on',behind:'trail',kiwi:'off',ludvig:'off',duck:'off',model:'car',ishall:'off',rema:'off',taxi:'off',pig:'off',inside:'off',hoverSeen:'off',hover:'on',spider:'off',el6:'off'});
 assert.equal(g.element('reAwardSaved').textContent,'Lagret spill: 13 turer · KIWI · Ludvig · anda · taxi · gris · svevebil','the label names the taxi, the pig and the hover car');
 // the new game can find them again from the start: the places count, and the taxi is announced again
 g.test.park();g.test.ludvig();g.test.ishall();g.test.arrive();g.element('again').onclick();assert.equal(g.element('model-taxi').hidden,true,'the taxi needs Rema 1000 too');g.test.rema();assert.equal(g.element('model-taxi').hidden,false);assert.match(g.element('toast').textContent,/Taxi låst opp/,'and is announced again in the new game');
 // the rollback brings all of it back as it was (the pig as the ride, the hover switch off, the girl in the balloon)
 tap(g,'reAwardRollback');tap(g,'reAwardRollback');
 assert.deepEqual(JSON.parse(store.get('sofiatur.fremgang')),{...full,trail:'off'},'everything as it was');
 assert.equal(g.world.model,'pig');assert.equal(g.world.colour,'#1f63c6');assert.equal(g.world.hover,false);assert.equal(g.world.balloonGirl,true);assert.equal(g.element('model-taxi').hidden,false);assert.equal(g.element('model-pig').hidden,false);assert.equal(g.element('hoverRow').hidden,false);assert.equal(g.element('hornHome').hidden,false);
 // what counts as something to save: a place visited or the pig do, having been inside alone does not (it is no unlock)
 for(const [progress,can] of [[{ishall:'on'},true],[{rema:'on'},true],[{pig:'on'},true],[{inside:'on'},false]]){store.clear();store.set('sofiatur.fremgang',JSON.stringify(progress));g=await launch(()=>storage);assert.equal(g.element('reAward').disabled,!can,JSON.stringify(progress)+(can?' can be saved':' has nothing to save'));}}
console.log('RE-ward also saves, clears and restores the places visited, the taxi, the pig, the hover car and the house: OK');
// The easter egg (4 October 2026): visit the big duck in Lianvannet driving as the duck, honk, and a duck runs after the car. It takes the horn (the fourth
// trip), the duck (the sixth), a visit to the lake and a honk by the water. It is one more alternative behind the car on the start screen.
{const duckStore=extra=>{store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:11,model:'duck',...extra}));};
 duckStore();let game=await launch(()=>storage);assert.equal(game.world.duckRunner,false,'No duck behind the car to begin with');assert.equal(game.element('duckRunnerRow').hidden,true);
 game.test.start();game.tick(6);assert.ok(!game.element('body').classes.has('at-lake'),'Not by the lake, no');game.test.honkKey();assert.equal(game.world.duckRunner,false,'Honking away from the lake does nothing');assert.equal(game.world.honks,1);
 game.test.visit('lake');assert.match(game.element('toast').textContent,/Lianvannet/);assert.equal(game.world.duckRunner,false,'Visiting the lake alone does not unlock it');
 game.tick(6);assert.ok(game.element('body').classes.has('at-lake'),'Parked at the lake, the horn button shows (body.at-lake)');assert.equal(game.element('horn').hidden,false);
 game.element('toast').textContent='';game.test.honkKey();assert.equal(game.world.duckRunner,true,'Honking at the lake, driving as the duck, does');assert.match(game.element('toast').textContent,/Anda hørte tuta/);assert.equal(game.test.behind(),'duck');assert.equal(game.world.boy,false);assert.equal(game.world.trail,false);
 assert.equal(game.element('duckRunnerRow').hidden,false);assert.equal(game.element('duckRunner').checked,true);assert.equal(game.element('rewards').hidden,false);
 assert.equal(game.world.duckling,false,'The first honk brings the small duck only');
  // The double duck (7 October 2026): with the small duck running after the car, a honk at the lake again, driving as the duck, brings a smaller duck that follows the small one.
  // It is no unlock: nothing is saved.
  const savedBefore=store.get('sofiatur.fremgang');game.element('toast').textContent='';game.test.honkKey();assert.equal(game.world.duckling,true,'The next honk: a smaller duck follows the small duck');
  assert.match(game.element('toast').textContent,/enda mindre and følger etter den lille anda/);assert.match(game.spoken.at(-1),/enda mindre and etter den lille anda/);assert.equal(store.get('sofiatur.fremgang'),savedBefore,'Nothing is saved: it is no unlock');assert.equal(game.world.duckRunner,true);
  game.element('toast').textContent='';game.test.honkKey();game.test.honkKey();assert.equal(game.element('toast').textContent,'','Honking again says nothing more once both ducks run');
 game=await launch(()=>storage);assert.equal(game.world.duckRunner,true,'Remembered');assert.equal(game.element('duckRunner').checked,true);assert.equal(game.world.duckling,false,'The smaller duck is not remembered: it is no unlock');
 // An alternative to the trail, Ludvig and the bubbles: one at a time, all may be off, the choice is remembered.
 game.element('trail').onchange({target:{checked:true}});assert.equal(game.world.duckRunner,false,'The trail switches it off');assert.equal(game.element('duckRunner').checked,false);
 game.element('duckRunner').onchange({target:{checked:true}});assert.equal(game.world.duckRunner,true);assert.equal(game.world.trail,false,'and it switches the trail off');
 game.test.ludvig();assert.equal(game.world.boy,true);assert.equal(game.world.duckRunner,false,'Ludvig takes its place');game.element('duckRunner').onchange({target:{checked:true}});assert.equal(game.world.boy,false,'and it takes his');
 game.element('bubbles').onchange({target:{checked:true}});assert.equal(game.world.duckRunner,false);game.element('duckRunner').onchange({target:{checked:true}});assert.equal(game.world.bubbles,false);
 game.element('duckRunner').onchange({target:{checked:false}});assert.equal(game.world.duckRunner,false);assert.equal(game.test.behind(),'none','All off');game=await launch(()=>storage);assert.equal(game.test.behind(),'none','All off is remembered');
 // Every honk at the lake puts it back behind the car.
 game.test.visit('lake');game.element('toast').textContent='';game.test.honkKey();assert.equal(game.world.duckRunner,true,'It is back behind the car');assert.match(game.element('toast').textContent,/igjen/);
 // Not driving as the duck, without the horn, or with the duck not unlocked in storage: nothing.
 for(const [what,extra] of [['as the dog',{model:'dog'}],['as the car',{model:'car'}],['as the T. rex',{arrivals:13,model:'trex'}],['before the duck is unlocked',{arrivals:5}]]){duckStore(extra);game=await launch(()=>storage);game.test.visit('lake');game.test.honkKey();game.test.honkKey();assert.equal(game.world.duckRunner,false,'No duck '+what);assert.equal(game.element('duckRunnerRow').hidden,true);}
 duckStore({behind:'duck'});game=await launch(()=>storage);assert.equal(game.world.duckRunner,false,'It cannot be forced through storage');assert.equal(game.test.behind(),'trail');
 // Free driving: a visit (within 8 m of the turning circle), the horn within 30 m of it; further away, or without a visit, nothing.
 {duckStore();game=await launch(()=>storage);const node=data.nodes[data.lakeside],drive=(dx,v=12)=>game.test.freeDrive(node[0]+dx,node[1],v);
  drive(60);game.test.honkKey();assert.equal(game.world.duckRunner,false,'Honking near the lake without having visited it');
  drive(4);assert.match(game.element('toast').textContent,/Lianvannet/);game.tick(6);assert.ok(game.element('body').classes.has('at-lake'),'In free driving too: the horn button shows by the water');drive(25);game.test.honkKey();assert.equal(game.world.duckRunner,true,'Honked 25 m from the turning circle, after the visit');
  duckStore();game=await launch(()=>storage);drive(4);drive(45);game.tick(6);assert.ok(!game.element('body').classes.has('at-lake'),'Driven away from the lake (30 m), the button is as before');game.test.honkKey();assert.equal(game.world.duckRunner,false,'Honking 45 m from it, after the visit, does not count');
  drive(20);game.test.honkKey();assert.equal(game.world.duckRunner,false,'and that visit is spent: back within 30 m but not at the circle, nothing');drive(4);game.test.honkKey();assert.equal(game.world.duckRunner,true,'a new visit, then the horn, does');}}
console.log('Easter egg: visiting the duck as the duck and honking sets a duck running after the car; it is one of the alternatives behind it: OK');
// The double duck in more detail (7 October 2026): the smaller duck follows the small one, so it goes with it and comes back with it; it needs the duck as the ride, the lake, the
// horn and the small duck already running; and it is for this visit to the game only: a reload, a new game (RE-ward) and a rollback take it away.
{const duckStore=extra=>{store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:11,model:'duck',duck:'on',behind:'duck',...extra}));};let g;
 duckStore();g=await launch(()=>storage);assert.equal(g.world.duckRunner,true);assert.equal(g.world.duckling,false,'not before the honk');g.test.visit('lake');g.test.honkKey();assert.equal(g.world.duckling,true,'one honk is enough when the small duck already runs');
 g.element('trail').onchange({target:{checked:true}});assert.equal(g.world.duckRunner,false);assert.equal(g.world.duckling,false,'with the small duck switched off there is nothing to follow');
 g.element('duckRunner').onchange({target:{checked:true}});assert.equal(g.world.duckling,true,'back with the small duck, for as long as the page is open');
 duckStore({behind:'none'});g=await launch(()=>storage);g.test.visit('lake');g.test.honkKey();assert.equal(g.world.duckRunner,true);assert.equal(g.world.duckling,false,'the first honk only puts the small duck back');g.test.honkKey();assert.equal(g.world.duckling,true,'and the next brings the smaller one');
 for(const [what,extra] of [['as the dog',{model:'dog'}],['as the car',{model:'car'}],['before the duck is unlocked',{arrivals:5}]]){duckStore(extra);g=await launch(()=>storage);g.test.visit('lake');g.test.honkKey();g.test.honkKey();assert.equal(g.world.duckling,false,'No smaller duck '+what);}
 duckStore();g=await launch(()=>storage);g.test.start();g.test.honkKey();g.test.honkKey();assert.equal(g.world.duckling,false,'Not away from the lake');
 duckStore();g=await launch(()=>storage);g.test.visit('lake');g.test.honkKey();assert.equal(g.world.duckling,true);g=await launch(()=>storage);assert.equal(g.world.duckling,false,'A reload takes it away');
 duckStore();g=await launch(()=>storage);g.test.visit('lake');g.test.honkKey();assert.equal(g.world.duckling,true);g.element('reAward').onclick();g.element('reAward').onclick();assert.equal(g.world.duckling,false,'RE-ward: a new game has no smaller duck');
 g.element('reAwardRollback').onclick();g.element('reAwardRollback').onclick();assert.equal(g.world.duckRunner,true,'the old game is back, with its small duck');assert.equal(g.world.duckling,false,'but not the smaller one: it was never saved');
 assert.ok(!/ducklingOn/.test(fs.readFileSync('dist/game.js','utf8').match(/function snapshot\(\)\{[^\n]*/)[0]),'it is not part of the saved progress');}
console.log('The double duck: a smaller duck follows the small duck after a second honk at the lake, as the duck; it is not saved and goes with a reload or a new game: OK');
// The duckling on the start card (12 November 2026): found once in this visit, it keeps following the small duck whatever the ride, through trips and arrivals, and has a
// row of its own under the small duck's: ticking it puts the small duck behind the car too, unticking it leaves the small duck alone. A reload, RE-ward and the rollback take it away.
{const duckStore=extra=>{store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:13,model:'duck',duck:'on',behind:'duck',...extra}));};let g;
 duckStore();g=await launch(()=>storage);assert.equal(g.element('ducklingRow').hidden,true,'No row before it is found');
 g.test.visit('lake');g.test.honkKey();assert.equal(g.world.duckling,true);assert.equal(g.element('ducklingRow').hidden,false,'Found: a row under the small duck');assert.equal(g.element('duckling').checked,true);
 for(const ride of ['car','trex','dog','balloon','cat']){g.element('model-'+ride).onclick();assert.equal(g.world.model,ride);assert.equal(g.world.duckling,true,`It stays with another ride (${ride})`);assert.equal(g.world.duckRunner,true);}
 g.test.arrive();assert.equal(g.world.duckling,true,'and after an arrival');g.element('again').onclick();assert.equal(g.world.duckling,true,'and on the start screen');assert.equal(g.element('ducklingRow').hidden,false);
 g.test.start();assert.equal(g.world.duckling,true,'and on the next trip, as the cat');
 g.element('bubbles').onchange({target:{checked:true}});assert.equal(g.world.duckling,false,'The small duck switched off: nothing to follow');assert.equal(g.element('duckling').checked,false);assert.equal(g.element('ducklingRow').hidden,false,'but the row stays for this visit');
 g.element('duckling').onchange({target:{checked:true}});assert.equal(g.world.duckRunner,true,'Ticking the duckling puts the small duck back behind the car');assert.equal(g.world.duckling,true);assert.equal(g.element('duckRunner').checked,true);assert.equal(g.world.bubbles,false);
 g.element('duckling').onchange({target:{checked:false}});assert.equal(g.world.duckling,false,'Unticked: the small duck runs alone');assert.equal(g.world.duckRunner,true);
 g.element('trail').onchange({target:{checked:true}});g.element('duckRunner').onchange({target:{checked:true}});assert.equal(g.world.duckling,false,'unticked, it stays away when the small duck comes back');
 g.element('duckling').onchange({target:{checked:true}});assert.equal(g.world.duckling,true);
 assert.ok(!/duckling/i.test(store.get('sofiatur.fremgang')),'never saved');
 g=await launch(()=>storage);assert.equal(g.element('ducklingRow').hidden,true,'A reload: the row is gone');assert.equal(g.world.duckling,false);
 duckStore();g=await launch(()=>storage);g.test.visit('lake');g.test.honkKey();g.element('reAward').onclick();g.element('reAward').onclick();assert.equal(g.element('ducklingRow').hidden,true,'RE-ward: gone');
 assert.ok(fs.readFileSync('dist/index.html','utf8').includes('id="ducklingRow" class="trail-row" hidden'),'The row is in the start card, hidden to begin with');}
console.log('The duckling stays behind the small duck with every ride, through trips, and has its own row on the start card for this visit only: OK');
// The horn button by the water: shown at a choice of road (hidden elsewhere) and above the free-driving buttons, and only once the horn is unlocked.
{const css=fs.readFileSync('dist/style.css','utf8');assert.ok(css.includes('body.choosing .horn{visibility:hidden}'),'hidden at a choice of road, as before');
 assert.ok(css.includes('body.choosing.at-lake .horn:not([hidden]){visibility:visible}'),'but shown at the lake');
 assert.ok(css.includes('body.at-lake:has(#freeControls:not([hidden])) .horn:not([hidden]){display:grid!important;bottom:118px}'),'and above the brake and drift buttons in free driving, if unlocked');}
console.log('The horn button shows by the water, at a choice of road and in free driving: OK');

{// The trail: seven stripes laid behind the car while it moves, fading, and gone a moment after it stops.
const scene=new T.Scene(),trail=createRainbowTrail({T,scene}),pos=new T.Vector3(0,100,0),facing=new T.Vector3(0,0,-1);
trail.setOn(true);for(let i=0;i<120;i++){pos.z-=20*.045;trail.update(.045,pos,facing);}
const g=trail.mesh.geometry,drawn=g.drawRange.count/42+1;assert.ok(drawn>55&&drawn<70,`Trail has ${drawn} points (2.8 s at 20 m/s)`);
const p=g.attributes.position.array,newest=(drawn-1)*14;assert.ok(p[newest*3+2]>pos.z+2.3,'Trail starts behind the rear bumper');
const across=[0,13].map(k=>p[(newest+k)*3]);assert.ok(Math.abs(across[1]-across[0]-1.5)<1e-6,'Band is 1.5 m wide');
const alpha=k=>g.attributes.color.array[k*4+3];assert.ok(alpha(newest-14*5)>alpha(14*2),'Brighter near the car than at the tail');
for(let i=0;i<80;i++)trail.update(.045,pos,facing);assert.equal(g.drawRange.count,0,'Trail fades away when the car stands still');
for(let i=0;i<10;i++){pos.z-=20*.045;trail.update(.045,pos,facing);}const laid=trail.points.length;trail.setOn(true);assert.equal(trail.points.length,laid,'Switching it on again keeps the trail');
pos.z-=40;trail.update(.045,pos,facing);assert.equal(trail.points.length,1,'A jump (restart) starts a new trail');trail.setOn(false);assert.equal(trail.mesh.visible,false);
console.log('Rainbow trail follows, fades and resets: OK');}
// Ludvig: runs along the car's own track six metres behind it, on the road, facing the car; when the car stops he catches up to
// its rear corner and waves; a jump (a new trip) puts him right behind the car again.
{const scene=new T.Scene(),boy=createBoy({T,scene}),pos=new T.Vector3(0,100.08,0),facing=new T.Vector3(0,0,-1);
 assert.equal(boy.group.visible,false,'Hidden until the reward is on');boy.setOn(true);assert.equal(boy.group.visible,true);
 for(let i=0;i<200;i++){pos.z-=20*.045;boy.update(.045,pos,facing,20,i*.045);}
 const b=boy.group.position;assert.ok(Math.abs(b.x)<.05&&b.z-pos.z>5.5&&b.z-pos.z<6.5,`Six metres behind the car on its track (${(b.z-pos.z).toFixed(2)} m)`);assert.ok(Math.abs(b.y-100)<.01,'On the road under the car');
 const ahead=new T.Vector3(0,0,-1).applyQuaternion(boy.group.quaternion);assert.ok(ahead.z<-.99,'Running towards the car');
 for(let i=0;i<200;i++){pos.x+=20*.045*.6;pos.z-=20*.045*.8;facing.set(.6,0,-.8);boy.update(.045,pos,facing,20,9+i*.045);}
 const back=Math.hypot(b.x-pos.x,b.z-pos.z),off=Math.abs((b.x-pos.x)*.8+(b.z-pos.z)*.6);assert.ok(back>5.5&&back<6.5&&off<.1,'Round the bend on the track');
 for(let i=0;i<160;i++)boy.update(.045,pos,facing,0,18+i*.045);
 const d=Math.hypot(b.x-pos.x,b.z-pos.z);assert.ok(d>2.8&&d<4,`Caught up with the parked car (${d.toFixed(2)} m)`);const side=(b.x-pos.x)*.8+(b.z-pos.z)*.6;assert.ok(side>.9,'Standing by its right rear corner');
 const was=b.clone();boy.setOn(true);boy.update(.045,pos,facing,0,25.3);assert.ok(b.distanceTo(was)<.1,'Switching him on again (a visit to KIWI) keeps him where he is');
 pos.x+=300;boy.update(.045,pos,facing,0,30);assert.ok(Math.hypot(b.x-pos.x,b.z-pos.z)<7,'A jump starts him again right behind the car');
 boy.setOn(false);assert.equal(boy.group.visible,false);}
console.log('Ludvig runs after the car, round bends, catches up when it stops and waves: OK');
// The running duck (the easter egg, duck-runner.js): the same follower as Ludvig with a mallard for a model; it runs six metres behind the car on its
// track, its legs swing and it waddles while it runs, beats its wings half spread, and by the parked car it flaps them.
{const scene=new T.Scene(),duck=createDuckRunner({T,scene}),pos=new T.Vector3(0,100.08,0),facing=new T.Vector3(0,0,-1),lift=()=>Math.max(...duck.model.wings.map(w=>Math.abs(w.rotation.z))),span=()=>duck.model.wings[0].userData.paddle.scale.x;
 assert.equal(duck.group.visible,false,'Hidden until the easter egg is found');duck.setOn(true);assert.equal(duck.group.visible,true);
 assert.ok(lift()<.01&&span()<.06,'Standing, the wings are folded along its flanks');
 let roll=0,swing=0,beat=0,lo=9,hi=-9;for(let i=0;i<200;i++){pos.z-=20*.045;duck.update(.045,pos,facing,20,i*.045);if(i>20){roll=Math.max(roll,Math.abs(duck.model.group.children[0].rotation.z));swing=Math.max(swing,Math.abs(duck.model.legs[0].rotation.x));lo=Math.min(lo,lift());hi=Math.max(hi,lift());}}
 const d=duck.group.position;assert.ok(Math.abs(d.x)<.05&&d.z-pos.z>5.5&&d.z-pos.z<6.5,`Six metres behind the car on its track (${(d.z-pos.z).toFixed(2)} m)`);assert.ok(Math.abs(d.y-100)<.01,'On the road under the car');
 assert.ok(new T.Vector3(0,0,-1).applyQuaternion(duck.group.quaternion).z<-.99,'Running towards the car');
 assert.ok(roll>.1&&swing>.8,'It waddles and its legs swing while it runs');assert.ok(span()>.12&&span()<.2&&hi-lo>.1&&hi<.8,'The wings beat, half spread');
 for(let i=0;i<160;i++)duck.update(.045,pos,facing,0,9+i*.045);
 const g=Math.hypot(d.x-pos.x,d.z-pos.z);assert.ok(g>2.8&&g<4,`Caught up with the parked car (${g.toFixed(2)} m)`);assert.ok((d.x-pos.x)>.9,'standing by its rear corner');assert.ok(span()>.2,'and its wings are spread');
 let top=0;for(let i=0;i<60;i++){duck.update(.045,pos,facing,0,12+i*.045);top=Math.max(top,lift());}assert.ok(top>.5&&top<1,'raised and beating: the duck waves');
 pos.x+=300;duck.update(.045,pos,facing,0,30);assert.ok(Math.hypot(d.x-pos.x,d.z-pos.z)<7,'A jump starts it again right behind the car');
 duck.setOn(false);assert.equal(duck.group.visible,false);
 const box=new T.Box3().setFromObject(duck.model.group);assert.ok(box.max.y-box.min.y>.7&&box.max.y-box.min.y<1.2,'about 0.9 m tall: '+(box.max.y-box.min.y).toFixed(2));
 let meshes=0;duck.model.group.traverse(o=>{if(o.isMesh)meshes++;});assert.ok(meshes<45,'cheap: '+meshes+' meshes');}
console.log('The running duck follows the car, waddles, beats its wings and flaps them by the parked car: OK');
// The duckling (7 October 2026): a smaller duck, a yellow duckling about 0.45 m tall, that follows the small duck: the same follower, 1.2 m further behind, driving and standing.
{const scene=new T.Scene(),duck=createDuckRunner({T,scene}),kid=createDucklingRunner({T,scene}),pos=new T.Vector3(0,100.08,0),facing=new T.Vector3(0,0,-1);
 assert.equal(kid.group.visible,false,'Hidden until the double duck is found');duck.setOn(true);kid.setOn(true);assert.equal(kid.group.visible,true);
 for(let i=0;i<200;i++){pos.z-=20*.045;duck.update(.045,pos,facing,20,i*.045);kid.update(.045,pos,facing,20,i*.045);}
 const d=duck.group.position,k=kid.group.position;assert.ok(k.z-d.z>1&&k.z-d.z<1.4,`The duckling runs 1.2 m behind the small duck (${(k.z-d.z).toFixed(2)} m)`);assert.ok(Math.abs(k.x-d.x)<.05,'on the same track');
 assert.ok(new T.Vector3(0,0,-1).applyQuaternion(kid.group.quaternion).z<-.99,'running towards the car');
 for(let i=0;i<160;i++){duck.update(.045,pos,facing,0,9+i*.045);kid.update(.045,pos,facing,0,9+i*.045);}
 const gd=Math.hypot(d.x-pos.x,d.z-pos.z),gk=Math.hypot(k.x-pos.x,k.z-pos.z);assert.ok(gk>gd+.8&&gk<gd+1.6,`Standing, it stands behind the small duck (${gd.toFixed(2)} m and ${gk.toFixed(2)} m from the car)`);assert.ok(k.x-pos.x>.9,'by the same rear corner');
 const height=m=>{const b=new T.Box3().setFromObject(m.group);return b.max.y-b.min.y;};
 assert.ok(height(kid.model)>.3&&height(kid.model)<.6&&height(kid.model)<height(duck.model)*.65,`about half the small duck: ${height(kid.model).toFixed(2)} m against ${height(duck.model).toFixed(2)} m`);
 let lift=0;for(let i=0;i<40;i++){duck.update(.045,pos,facing,0,20+i*.045);kid.update(.045,pos,facing,0,20+i*.045);lift=Math.max(lift,...kid.model.wings.map(w=>Math.abs(w.rotation.z)));}assert.ok(lift>.3,'it flaps its tiny wings by the parked car');
 let swing=0,roll=0;for(let i=0;i<30;i++){pos.z-=20*.045;kid.update(.045,pos,facing,20,40+i*.045);swing=Math.max(swing,Math.abs(kid.model.legs[0].rotation.x));roll=Math.max(roll,Math.abs(kid.model.group.children[0].rotation.z));}assert.ok(swing>.6&&roll>.1,'its legs swing and it waddles as it runs');
 let meshes=0;kid.model.group.traverse(o=>{if(o.isMesh)meshes++;});assert.ok(meshes<40,'cheap: '+meshes+' meshes');
 pos.x+=300;kid.update(.045,pos,facing,0,60);assert.ok(Math.hypot(k.x-pos.x,k.z-pos.z)<8,'A jump starts it again right behind the car');kid.setOn(false);assert.equal(kid.group.visible,false);}
console.log('The duckling follows the small duck 1.2 m behind it, driving and standing: OK');
// Smooth followers (11 October 2026): "the things behind the car stutter". The follower measured its distance from the last point of its track (one every 0.4 m of
// travel), not from the car, so at a slow pace it stood still for a few frames and hopped 0.4 m (and in y, 25 cm on a steep road); it faced along the stored segment it
// stood on (a step of yaw at every point in a bend); and a step in the road reached it in one frame. Measured as the car drives a path at a constant speed, frame by
// frame, at 22, 30 and 60 fps: nothing in the follower's distance behind the car, yaw or height may change from one frame to the next except what the path itself does.
{const makers={Ludvig:[scene=>createBoy({T,scene}),6],'the small duck':[scene=>createDuckRunner({T,scene}),6],'the duckling':[scene=>createDucklingRunner({T,scene}),7.2]};
 const straight=y=>s=>({x:0,y:y(s),z:-s,hx:0,hz:-1}),circle=R=>s=>({x:R*(1-Math.cos(s/R)),y:100,z:-R*Math.sin(s/R),hx:Math.sin(s/R),hz:-Math.cos(s/R)});
 // The car drives `path(s)` (s: metres travelled) at v m/s; rows hold the follower's distance behind the car (D), yaw (unwrapped), height above the car's ground (y) and position.
 const sim=(make,fps,v,path,{seconds=12,skip=4,jitter=false}={})=>{const scene=new T.Scene(),f=make(scene),pos=new T.Vector3(),face=new T.Vector3(),rows=[];f.setOn(true);let s=0,turn=0,last=null,seed=7,time=0;
  for(let i=0;i<seconds*fps;i++){seed=(seed*16807)%2147483647;const dt=jitter?(.4+1.2*seed/2147483647)/fps:1/fps; // jitter: frames of 0.4 to 1.6 times the usual length, as a busy tablet gives them
   s+=v*dt;time+=dt;const p=path(s);pos.set(p.x,p.y+.08,p.z);face.set(p.hx,0,p.hz);f.update(dt,pos,face,v,time);
   let yaw=new T.Euler().setFromQuaternion(f.group.quaternion,'YXZ').y;if(last!==null){const d=yaw+turn-last;if(d>Math.PI)turn-=2*Math.PI;if(d<-Math.PI)turn+=2*Math.PI;}yaw+=turn;last=yaw;
   rows.push({s,D:Math.hypot(f.group.position.x-pos.x,f.group.position.z-pos.z),yaw,y:f.group.position.y,ground:p.y,x:f.group.position.x,z:f.group.position.z,car:pos.clone()});}
  return rows.slice(skip*fps);};
 const step=(rows,k)=>Math.max(...rows.map((r,i)=>i?Math.abs(r[k]-rows[i-1][k]):0)),jerk=(rows,k)=>Math.max(...rows.map((r,i)=>i>1?Math.abs(r[k]-2*rows[i-1][k]+rows[i-2][k]):0));
 const deg=Math.PI/180,rates=[22.2,30,60];
 for(const [name,[make,want]] of Object.entries(makers)){
  // A straight road at a constant speed: the distance behind the car stays what it is, from one frame to the next, at a slow pace and at the speeds where the old
  // track points came every second frame (24 m/s at 60 fps is 0.4 m a frame: the worst case, a hop of 0.4 m every other frame).
  for(const v of [5,14,24])for(const fps of rates){const rows=sim(make,fps,v,straight(()=>100));
   assert.ok(step(rows,'D')<.005,`${name} ${v} m/s ${fps} fps: the distance behind the car changes by at most ${(step(rows,'D')*100).toFixed(1)} cm from one frame to the next`);
   assert.ok(rows.every(r=>Math.abs(r.D-want)<.02),`${name} ${v} m/s ${fps} fps: ${want} m behind the car in every frame (${Math.min(...rows.map(r=>r.D)).toFixed(2)} to ${Math.max(...rows.map(r=>r.D)).toFixed(2)} m)`);}
  // Frames of uneven length (0.4 to 1.6 times the usual): the car moves by speed times the frame's time, and so does he; no frame is longer or shorter for him.
  {const rows=sim(make,60,14,straight(()=>100),{jitter:true}),bend=sim(make,60,14,circle(65),{jitter:true});
   assert.ok(step(rows,'D')<.005&&step(bend,'D')<.01,`${name}: uneven frames do not move him against the car (${(step(rows,'D')*100).toFixed(2)} cm on the straight, ${(step(bend,'D')*100).toFixed(2)} cm in a bend)`);}
  // A bend at the lateral acceleration the car is held to (3 m/s2, a radius of at least 8 m): his yaw turns evenly, with no step at the points of the track.
  for(const v of [5,14])for(const fps of rates){const R=Math.max(8,v*v/3),rows=sim(make,fps,v,circle(R),{skip:4});
   assert.ok(jerk(rows,'yaw')<.3*deg,`${name} ${v} m/s ${fps} fps, bend of ${R.toFixed(0)} m: yaw changes evenly (largest change of the turn from one frame to the next ${(jerk(rows,'yaw')/deg).toFixed(2)} degrees)`);
   const rate=(rows.at(-1).yaw-rows[0].yaw)/((rows.length-1)/fps);assert.ok(Math.abs(Math.abs(rate)-v/R)<.02*v/R,`${name}: turns with the car, ${Math.abs(rate).toFixed(3)} rad/s against ${(v/R).toFixed(3)}`);
   assert.ok(step(rows,'D')<.01,`${name} ${v} m/s ${fps} fps, in the bend: distance behind the car steady (${(step(rows,'D')*100).toFixed(2)} cm)`);}
  // A steep road (15 %): he stands on the road 6 m back, not up to 6 cm off it as the 0.4 m hops made him on a slope.
  for(const fps of rates){const rows=sim(make,fps,5,straight(s=>100+.15*s));
   assert.ok(rows.every(r=>Math.abs(r.y-(r.ground-.15*want))<.01),`${name} ${fps} fps on a 15 % hill: on the road ${want} m back (off by at most ${(Math.max(...rows.map(r=>Math.abs(r.y-(r.ground-.15*want))))*100).toFixed(1)} cm)`);
   assert.ok(jerk(rows,'y')<.003,`${name} ${fps} fps on a 15 % hill: height changes evenly (${(jerk(rows,'y')*100).toFixed(2)} cm)`);}
 }
 // The road's own steps, "mini collisions with the road": the drawn road has steps of a few centimetres (patches, junction wedges) where the car's height jumps in
 // a frame. The follower, 6 m behind, used to replay each of them in one frame, and with the hops on top (see above) a good deal more; now a step is a ramp of about a metre.
 {const step8=s=>100+(Math.floor(s/7)%2)*.08,want6=6;
  for(const fps of rates){const car=sim(scene=>createBoy({T,scene}),fps,14,straight(step8),{seconds:14,skip:3}),carStep=jerk(car.map(r=>({g:r.ground})),'g'),rows=car;
   assert.ok(carStep>.07,`the road really steps ${(carStep*100).toFixed(0)} cm between two frames at ${fps} fps`);
   assert.ok(step(rows,'y')<.6*.08,`Ludvig ${fps} fps: a ${(.08*100).toFixed(0)} cm step in the road is a ramp, at most ${(step(rows,'y')*100).toFixed(1)} cm in a frame (the car's own: ${(carStep*100).toFixed(0)} cm)`);
   const clear=rows.filter(r=>[7,14,21,28,35,42,49,56,63,70,77,84,91,98,105,112,119,126,133,140,147,154,161,168,175,182,189,196].every(k=>Math.abs(r.s-want6-k)>.7));
   assert.ok(clear.length>rows.length/2&&clear.every(r=>Math.abs(r.y-step8(r.s-want6))<.005),'and between the steps he stands on the road under him, 6 m back');}
  // Washboard: 1 cm bumps every 0.5 m of road (at a pace where the frames sample them: 5 m/s). The car has them (they are the road) but the follower, whose height is
  // the track's averaged over a metre, hardly does: he used to have them all, 0.9 cm of the 1.0.
  for(const fps of rates){const rows=sim(scene=>createBoy({T,scene}),fps,5,straight(s=>100+.01*Math.sin(s*2*Math.PI/.5)),{seconds:10,skip:3}),swing=Math.max(...rows.map(r=>Math.abs(r.y-100)));
   assert.ok(swing<.003,`Ludvig ${fps} fps on a washboard road: the 1 cm bumps are ${(swing*100).toFixed(2)} cm on him`);}}
 // The same bend at 30, 60 and 120 fps puts the follower in the same place relative to the car at the same point of the road (the track is in metres, not frames).
 {const at=fps=>{const rows=sim(scene=>createBoy({T,scene}),fps,10,circle(33),{seconds:10,skip:0});
   return [91,93,95,97,99].map(m=>{const r=rows[Math.round(m/10*fps)-1],c=r.car,h=new T.Vector3(Math.sin(r.s/33),0,-Math.cos(r.s/33));assert.ok(Math.abs(r.s-m)<1e-6,'the same point of the road at every frame rate');
    return {back:(r.x-c.x)*h.x+(r.z-c.z)*h.z,side:(r.x-c.x)*-h.z+(r.z-c.z)*h.x,yaw:r.yaw+r.s/33};});};
  const a=at(30),b=at(60),c=at(120);let worst=0,worstYaw=0;
  for(const [x,y] of [[a,b],[b,c]])x.forEach((p,i)=>{worst=Math.max(worst,Math.abs(p.back-y[i].back),Math.abs(p.side-y[i].side));worstYaw=Math.max(worstYaw,Math.abs(p.yaw-y[i].yaw));});
  assert.ok(worst<.03&&worstYaw<.5*deg,`The same bend at 30, 60 and 120 fps: the same place behind the car within ${(worst*100).toFixed(1)} cm and ${(worstYaw/deg).toFixed(2)} degrees`);}
 // A three-point turn: where the car reverses the track folds back on itself and his heading is the opposite one; he turns round (10 rad/s at most) and does not pop through 180 degrees.
 {const scene=new T.Scene(),f=createBoy({T,scene}),pos=new T.Vector3(0,100.08,0),face=new T.Vector3(0,0,-1);f.setOn(true);let z=0,t=0,prev=null,worst=0;
  for(const [v,m] of [[5,20],[-3,8],[5,20]])for(let i=0;i<Math.round(Math.abs(m/v)*60);i++){z-=v/60;t+=1/60;pos.z=z;f.update(1/60,pos,face,v,t);const q=new T.Vector3(0,0,-1).applyQuaternion(f.group.quaternion),ang=Math.atan2(q.x,-q.z);
   if(prev!==null)worst=Math.max(worst,Math.abs(Math.atan2(Math.sin(ang-prev),Math.cos(ang-prev))));prev=ang;}
  assert.ok(worst<=10/60*1.01,`Reversing and driving on again, he turns at most ${(worst*60/deg).toFixed(0)} degrees a second (a pop of 180 degrees before)`);}
 // From the first frame: the duckling used to wait for the car to lay down 1.2 m more track before it set off.
 {const rows=sim(scene=>createDucklingRunner({T,scene}),60,14,straight(()=>100),{seconds:3,skip:0});assert.ok(rows.every(r=>Math.abs(r.D-7.2)<.02),'The duckling keeps its 7.2 m from the first frame, it does not stand and wait for the track');}
 // The rainbow trail starts at the rear bumper itself (it used to start at the last point laid down, up to 0.6 m behind it, and jumped forward at every new point)
 // and the soap bubbles keep their own tint (the instance slots move up when a bubble pops, and the tints used to move with them).
 for(const [v,fps] of [[5,60],[14,60],[24,60],[10,30]]){const scene=new T.Scene(),trail=createRainbowTrail({T,scene}),pos=new T.Vector3(0,100,0),face=new T.Vector3(0,0,-1);trail.setOn(true);let worst=0;
  for(let i=0;i<fps*6;i++){pos.z-=v/fps;trail.update(1/fps,pos,face);if(i<fps)continue;const g=trail.mesh.geometry,newest=(g.drawRange.count/42)*14,z=g.attributes.position.array[newest*3+2];worst=Math.max(worst,Math.abs(z-(pos.z+2.35)));}
  assert.ok(worst<.005,`The rainbow trail starts at the bumper at ${v} m/s, ${fps} fps (${(worst*100).toFixed(1)} cm off)`);}
 // On a steep road the band lies on the road under the bumper, not under the car's middle: on a 19 % downhill that road is 45 cm higher, and the band lay buried in it.
 for(const slope of [-.19,0,.19]){const scene=new T.Scene(),trail=createRainbowTrail({T,scene}),pos=new T.Vector3(),face=new T.Vector3(0,slope,-1).normalize(),ground=z=>100+slope*-z;trail.setOn(true);let low=9;
  for(let i=0;i<240;i++){const z=-i/60*10;pos.set(0,ground(z)+.08,z);trail.update(1/60,pos,face);if(i<60)continue;const g=trail.mesh.geometry,p=g.attributes.position.array;
   for(let k=0;k<=g.drawRange.count/42;k++)for(const e of [0,13]){const o=(k*14+e)*3;low=Math.min(low,p[o+1]-ground(p[o+2]));}}
  assert.ok(low>.2,`The rainbow trail on a ${slope*100} % road stays ${(low*100).toFixed(0)} cm above the road (hover 30 cm), it is not buried`);}
 {const scene=new T.Scene(),b=createBubbles({T,scene}),pos=new T.Vector3(0,100,0),face=new T.Vector3(0,0,-1),col=new T.Color(),seen=new Map();b.setOn(true);let changed=0;const tints=new Set();
  for(let i=0;i<240;i++){pos.z-=10/60;b.update(1/60,pos,face);b.bubbles.forEach((q,j)=>{b.mesh.getColorAt(b.bubbles.length-1-j,col);const hex=col.getHexString();tints.add(hex);if(seen.has(q)&&seen.get(q)!==hex)changed++;seen.set(q,hex);});}
  assert.equal(changed,0,'A bubble keeps its own tint when others pop or are blown');assert.ok(tints.size>=4,'and they are tinted differently ('+tints.size+' tints)');}
}
console.log('Followers move smoothly: no hops in the distance behind the car, no steps of yaw in a bend, steps in the road are ramps, the same at any frame rate; the rainbow trail starts at the bumper and the bubbles keep their tints: OK');

// Debug keys for testing the unlocks: X counts one more trip to the kindergarten, Z one fewer (saved like a real count).
store.clear();game=await launch(()=>storage);
for(let i=0;i<4;i++)game.key('x');assert.equal(game.test.progress().arrivals,4);assert.equal(game.world.colour,'#14171c','the rainbow colour is not the fourth any more');assert.equal(game.world.trail,true);assert.equal(game.world.model,'cat');
assert.equal(game.element('modelRow').hidden,false);assert.equal(game.element('horn').hidden,false,'the horn is the fourth');assert.equal(game.element('carColours').children[11].hidden,true);assert.match(game.element('toast').textContent,/4 · tuting/);
game.key('X');assert.equal(game.test.progress().arrivals,5);game.key('z');
game.key('z');assert.equal(game.test.progress().arrivals,3);assert.equal(game.element('horn').hidden,true,'The horn locked again below 4');assert.equal(game.world.model,'cat');
game.key('Z');assert.equal(game.test.progress().arrivals,2);assert.equal(game.world.trail,false,'Trail locked again below 3');assert.equal(game.element('trailRow').hidden,true);assert.equal(game.world.model,'cat');
game=await launch(()=>storage);assert.equal(game.test.progress().arrivals,2,'The count is saved');
game.key('z');assert.equal(game.world.model,'car','Cat locked again below 2');assert.equal(game.element('modelRow').hidden,true);
for(let i=0;i<4;i++)game.key('z');assert.equal(game.test.progress().arrivals,0,'Never below 0');assert.equal(game.element('rewards').hidden,true);
game.key('x',{tagName:'INPUT'});assert.equal(game.test.progress().arrivals,0,'Not while typing in a field');
// The rainbow colour is the eleventh (it was the fourth until 11 October 2026): picked at once on the way up, locked and taken off on the way down.
store.clear();game=await launch(()=>storage);for(let i=0;i<10;i++)game.key('x');assert.equal(game.test.progress().arrivals,10);assert.equal(game.element('carColours').children[11].hidden,true,'the rainbow waits at ten');assert.notEqual(game.world.colour,'rainbow');
game.key('x');assert.equal(game.test.progress().arrivals,11);assert.equal(game.world.colour,'rainbow');assert.equal(game.element('carColours').children[11].hidden,false);assert.match(game.element('toast').textContent,/11 · regnbuebil/);
game.key('z');assert.equal(game.test.progress().arrivals,10);assert.equal(game.world.colour,'#14171c','Rainbow colour locked again below 11');assert.equal(game.element('carColours').children[11].hidden,true);
console.log('Debug keys: X and Z count trips up and down, unlocking and locking the rewards: OK');

// The cat wears the KIWI logo on both flanks with the KIWI skin (world.js shows it): hidden to begin with, one on each side,
// just outside the fur and facing out, the size of the logo on the car's doors.
{const logo=new T.MeshBasicMaterial(),cat=createCat(T,{logos:{kiwi:logo}});cat.group.updateMatrixWorld(true);
 assert.equal(cat.skins.kiwi.length,2);assert.ok(cat.skins.kiwi.every(m=>!m.visible&&m.material===logo),'Hidden until the KIWI skin is chosen');
 const sides=cat.skins.kiwi.map(m=>{m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,n=m.geometry.attributes.normal;let out=0;for(let i=0;i<n.count;i++)out+=Math.sign(n.getX(i))*Math.sign(b.min.x+b.max.x);return {b,out:out/n.count};});
 assert.ok(sides[0].b.max.x<-.45&&sides[1].b.min.x>.45,'One logo on each flank');assert.ok(sides.every(s=>s.out>.99),'Both face out');
 assert.ok(sides.every(({b})=>b.max.z-b.min.z>1.1&&b.max.y-b.min.y>.35),'The size of the logo on the doors');
 assert.deepEqual(Object.keys(createCat(T).skins),[],'No logos without a skin');}
console.log('The cat wears the KIWI logo on both flanks with the KIWI skin: OK');

// The dog, the duck and the rocket: about the car's size (forward −z, on the ground), they take the paint colour, wear the KIWI logo on
// both flanks with the KIWI skin (hidden until it is chosen, facing out), and move: the dog's and duck's legs swing at speed, the rocket hovers
// and its flame grows with the speed.
for(const [name,make] of [['dog',createDog],['duck',createRideDuck],['rocket',createRocket]]){
 const logo=new T.MeshBasicMaterial(),ride=make(T,{logos:{kiwi:logo}});ride.group.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(ride.group),size=box.getSize(new T.Vector3());
 assert.ok(size.z>3&&size.z<6.5&&size.x>1.2&&size.x<3.2&&size.y>1.5&&size.y<3.4,`${name}: about the car's size (${size.toArray().map(v=>v.toFixed(1))})`);
 assert.ok(box.min.y>-.05&&box.min.y<.9,`${name}: on (or just over) the ground (${box.min.y.toFixed(2)})`);
 assert.equal(ride.skins.kiwi.length,2);assert.ok(ride.skins.kiwi.every(m=>!m.visible&&m.material===logo),name+': logos hidden until the KIWI skin');
 const sides=ride.skins.kiwi.map(m=>{m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,n=m.geometry.attributes.normal;let out=0;for(let i=0;i<n.count;i++)out+=Math.sign(n.getX(i))*Math.sign(b.min.x+b.max.x);return {b,out:out/n.count};});
 assert.ok(sides[0].b.max.x<-.4&&sides[1].b.min.x>.4&&sides.every(s=>s.out>.99),name+': one logo on each flank, facing out');
 const pink=new T.Color('#ec6aa8');ride.update(.05,0,1,pink);let painted=false;ride.group.traverse(o=>{if(o.material&&o.material.color&&o.material.color.equals(pink))painted=true;});assert.ok(painted,name+' takes the paint colour');
 const pose=()=>{const v=[];ride.group.traverse(o=>{if(o.isGroup||o.isMesh)v.push(o.rotation.x,o.position.y,o.scale.y);});return v;};
 const still=pose();for(let i=0;i<10;i++)ride.update(.05,14,1+i*.05,pink);const moving=pose();assert.ok(still.some((v,i)=>Math.abs(v-moving[i])>.05),name+' moves at speed');
}
{const rocket=createRocket(T);rocket.update(.05,0,1);const flame=()=>{let len=0;rocket.group.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial&&o.material.transparent)len=Math.max(len,o.scale.y);});return len;};
 const idle=flame();rocket.update(.05,50,1);assert.ok(flame()>idle*3,'The rocket\'s flame grows with the speed');}
console.log('The dog, the duck and the rocket: car-sized, painted, KIWI logos on both flanks, moving: OK');

// Trips 8 to 13: the unicorn, the fire engine, the hot-air balloon (floating) and the T. rex: their sizes, the KIWI logos,
// the paint, movement, and honk (the T. rex opens its jaws).
for(const [name,make,{x,y,z,minY,paints}] of [['unicorn',createUnicorn,{x:[1,2.5],y:[3,4.2],z:[3.5,5.5],minY:[-.05,.2],paints:true}],['firetruck',createFireTruck,{x:[2,2.6],y:[2.4,3],z:[5,6.5],minY:[-.1,.1],paints:true}],
  ['balloon',createBalloon,{x:[3,4],y:[4.5,7],z:[3,4],minY:[.5,1.3],paints:true}],['trex',createTRex,{x:[1.5,2.5],y:[3,4],z:[6,8.5],minY:[-.05,.4],paints:true}]]){
 const logo=new T.MeshBasicMaterial(),ride=make(T,{logos:{kiwi:logo}});ride.group.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(ride.group),size=box.getSize(new T.Vector3()),within=(v,[a,b])=>v>=a&&v<=b;
 assert.ok(within(size.x,x)&&within(size.y,y)&&within(size.z,z)&&within(box.min.y,minY),`${name}: size ${size.toArray().map(v=>v.toFixed(1))}, lowest point ${box.min.y.toFixed(2)}`);
 assert.equal(ride.skins.kiwi.length,2,name+': a KIWI logo on each side');assert.ok(ride.skins.kiwi.every(m=>!m.visible),name+': hidden until the KIWI skin');
 const pink=new T.Color('#ec6aa8');ride.update(.05,0,1,pink);let painted=false;ride.group.traverse(o=>{if(o.material?.color?.equals(pink))painted=true;});assert.equal(painted,paints,name+(paints?' takes the paint colour':' keeps its own colour'));
 const pose=()=>{const v=[];ride.group.traverse(o=>{if(o.isGroup||o.isMesh)v.push(o.rotation.x,o.rotation.y,o.position.y,o.scale.y);});return v;};
 const still=pose();for(let i=0;i<10;i++)ride.update(.05,14,1+i*.05,pink);assert.ok(still.some((v,i)=>Math.abs(v-pose()[i])>.03),name+' moves');
 assert.equal(typeof ride.honk,'function',name+' reacts to the horn');}
// The T. rex's roar (11 October 2026): the FRONT of the lower jaw drops open (before, the jaw turned up into the skull, and this test only looked at the number), the snout lifts,
 // and both close again. Measured on the tips of the jaws in the world.
 {const rex=createTRex(T),lowerTip=new T.Vector3(0,.1,-1.28),upperTip=new T.Vector3(0,-.2,-1.42),gap=()=>{rex.group.updateMatrixWorld(true);return rex.head.localToWorld(upperTip.clone()).y-rex.jaw.localToWorld(lowerTip.clone()).y;},snout=()=>{rex.group.updateMatrixWorld(true);return rex.head.localToWorld(upperTip.clone()).y;};
  rex.update(.05,0,1);const shut=gap(),snout0=snout();assert.ok(Math.abs(shut)<.1,'Closed, the lower jaw meets the upper at the front ('+shut.toFixed(2)+' m)');
  rex.honk();let widest=0,lowest=9,highest=-9;for(let i=0;i<30;i++){rex.update(.05,0,1+i*.05);widest=Math.max(widest,gap());lowest=Math.min(lowest,gap());highest=Math.max(highest,snout());}
  assert.ok(widest>shut+.7,'The T. rex opens its jaws wide when it honks: the front of the lower jaw goes DOWN ('+widest.toFixed(2)+' m open)');assert.ok(lowest>shut-.02,'and never up into the skull ('+lowest.toFixed(2)+' m)');
  assert.ok(highest>snout0+.25,'The snout lifts for the roar ('+(highest-snout0).toFixed(2)+' m)');assert.ok(Math.abs(gap()-shut)<.15&&rex.jaw.rotation.x>-.1,'and the mouth closes again');}
// The duck quacks with the horn (11 October 2026): the lower bill drops open for each of the two quacks of the clip (0.11-0.36 s and 0.60-0.85 s), is shut in between and after, and the head lifts a little.
 {const duck=createRideDuck(T),tip=new T.Vector3(0,-.03,-.62),gap=()=>{duck.group.updateMatrixWorld(true);return duck.head.localToWorld(new T.Vector3(0,.84,-1.16)).y-duck.beak.localToWorld(tip.clone()).y;},lift=()=>{duck.group.updateMatrixWorld(true);return duck.head.localToWorld(new T.Vector3(0,.84,-1.16)).y;};
  duck.update(.05,0,1);const shut=gap(),still=lift();assert.ok(Math.abs(shut-.06)<.12,'Shut, the lower bill lies under the upper ('+shut.toFixed(2)+' m)');
  for(let i=0;i<10;i++)duck.update(.05,0,1+i*.05);assert.ok(Math.abs(gap()-shut)<.02,'It stays shut without the horn');
  duck.honk();const at={},lifted={};let t=0;for(let i=1;i<=24;i++){duck.update(.05,0,2+i*.05);t=i*.05;at[i]=gap();lifted[i]=lift();}
  assert.ok(at[5]>shut+.25,'First quack: the front of the lower bill goes DOWN ('+(at[5]-shut).toFixed(2)+' m open)');assert.ok(at[2]<shut+.08,'it has not opened before the clip starts to quack');
  assert.ok(at[10]<shut+.1,'and it shuts between the quacks ('+(at[10]-shut).toFixed(2)+' m)');assert.ok(at[14]>shut+.25,'Second quack: it opens again');assert.ok(at[20]<shut+.05&&at[24]<shut+.02,'and is shut when the clip is done');
  assert.ok(Math.min(...Object.values(at))>shut-.03,'The lower bill never goes up through the upper');assert.ok(lifted[5]>still+.03&&Math.abs(lifted[24]-still)<.03,'The head lifts a little for the quack and settles');
  duck.honk();duck.update(.05,0,3);duck.honk();duck.update(.05,0,3.05);duck.update(.05,0,3.1);duck.update(.05,0,3.15);duck.update(.05,0,3.2);assert.ok(gap()>shut+.2,'A new honk starts the quacks over');}
console.log('The duck quacks with the horn: the lower bill drops open for each of the two quacks, shuts in between and after, the head lifts a little: OK');
{const scene=new T.Scene(),b=createBubbles({T,scene}),pos=new T.Vector3(0,100,0),facing=new T.Vector3(0,0,-1);assert.equal(b.mesh.visible,false);b.setOn(true);
 for(let i=0;i<60;i++){pos.z-=10*.05;b.update(.05,pos,facing);}assert.ok(b.mesh.count>15,'Soap bubbles are blown ('+b.mesh.count+')');assert.ok(b.bubbles.every(q=>q.y>pos.y),'and rise above the car');
 assert.ok(b.bubbles.reduce((a,q)=>a+q.z,0)/b.bubbles.length>pos.z+1,'behind it');for(let i=0;i<120;i++)b.update(.05,pos,facing);assert.ok(b.bubbles.every(q=>q.age<=q.life),'and pop');b.setOn(false);assert.equal(b.mesh.visible,false);}
console.log('Unicorn, fire engine, hot-air balloon and T. rex: sizes, logos, paint, movement, honk; soap bubbles blown, rising and popping: OK');
// The KIWI logo must not hide under another part of its ride (7 October 2026: the fire engine's locker doors, the duck's folded wings and, at the ends, the rocket's body
// covered it): from outside, a ray along the middle of each logo meets the logo first, at five points along it.
for(const [name,make] of [['cat',createCat],['dog',createDog],['duck',createRideDuck],['rocket',createRocket],['unicorn',createUnicorn],['firetruck',createFireTruck],['balloon',createBalloon],['trex',createTRex],['pig',createPig]]){
 const ride=make(T,{logos:{kiwi:new T.MeshBasicMaterial()}});ride.update?.(0,0,0,new T.Color('#c62828'));ride.group.updateMatrixWorld(true);
 ride.skins.kiwi.forEach(m=>m.visible=true);const parts=[];ride.group.traverse(o=>{if(o.isMesh)parts.push(o);});const ray=new T.Raycaster(),at=new T.Vector3();
 for(const logo of ride.skins.kiwi){const pos=logo.geometry.attributes.position;for(const i of [2,5,8,11,14]){at.fromBufferAttribute(pos,2*17+i).applyMatrix4(logo.matrixWorld);
  const inward=new T.Vector3(-Math.sign(at.x),0,0);ray.set(at.clone().addScaledVector(inward,-3),inward);
  assert.equal(ray.intersectObjects(parts,false)[0]?.object,logo,`${name}: the KIWI logo is visible (point ${i} at x ${at.x.toFixed(2)}, y ${at.y.toFixed(2)}, z ${at.z.toFixed(2)})`);}}}
console.log('The KIWI logo is visible on every ride: nothing else of the ride lies over it: OK');
// The fire engine takes the colour chosen, and its beacons a pair of colours for each: red is the standard fire engine with blue lights, KIWI green
// and white, every colour of the picker its own pair; on the white paint the stripe turns red; the rainbow sends the beacons round the rainbow.
{const truck=createFireTruck(T),colours=fs.readFileSync('dist/game.js','utf8').match(/const carColours=(\[.*?\]\]);/)[1],palette=JSON.parse(colours.replace(/'/g,'"'));
 assert.deepEqual(truck.beaconColours(),['#2a6bff','#2a6bff'],'Red, the standard: blue lights');truck.beacons('kiwi');assert.deepEqual(truck.beaconColours(),['#39d353','#ffffff'],'KIWI: green and white');
 const pairs=new Set();for(const [name,hex] of palette){assert.ok(BEACONS[hex],name+' has its own lights');truck.beacons(hex);pairs.add(truck.beaconColours().join());}
 assert.equal(pairs.size,palette.length,'a different pair for each of the '+palette.length+' colours');
 truck.update(.05,0,1,new T.Color('#eef0ef'));assert.equal('#'+truck.stripe.color.getHexString(),'#c62828','On the white paint the stripe turns red');truck.update(.05,0,1,new T.Color('#1f63c6'));assert.equal('#'+truck.stripe.color.getHexString(),'#f2f1ec','and white again on blue');
 truck.beacons('rainbow');truck.update(.05,0,1);const a=truck.beaconColours().join();truck.update(.05,0,2);assert.notEqual(truck.beaconColours().join(),a,'The rainbow beacons change colour');
 const w=fs.readFileSync('dist/world.js','utf8');assert.ok(w.includes("car.userData.colour=hex;paintBeacons();")&&w.includes("showModel();paintBeacons();}"),'world.js sets the beacons with the colour and the skin');}
console.log('The fire engine takes the colour; its beacons follow it (red: blue, KIWI: green and white, one pair a colour, the rainbow): OK');

// The easter egg: driving as the T. rex with Ludvig running after it, the T. rex carries him in its mouth (by the back of his shirt, beside
// its face, his legs still running), its jaws a little open; his track is still kept, so he runs on behind the car when it is something else again; and the game says so.
{const scene=new T.Scene(),rex=createTRex(T),boy=createBoy({T,scene}),car=new T.Group();car.add(rex.group);scene.add(car);car.position.set(10,100,20);car.updateMatrixWorld(true);
 boy.setOn(true);rex.carrying=true;const pos=new T.Vector3(10,100.08,20),facing=new T.Vector3(0,0,-1),at=new T.Vector3(),q=new T.Quaternion();
 const legs=[];for(let i=0;i<20;i++){rex.update(.05,12,i*.05);car.updateMatrixWorld(true);boy.update(.05,pos,facing,12,i*.05,{held:true});boy.hold(rex.grip.getWorldPosition(at),rex.grip.getWorldQuaternion(q),.05,i*.05);
  boy.group.traverse(o=>{if(o.isGroup&&o!==boy.group&&o.children.length===2&&o.position.y>.4&&o.position.y<.5)legs.push(o.rotation.x);});}
 assert.ok(rex.jaw.rotation.x<=-.17&&rex.jaw.rotation.x>=-.26,'The T. rex holds its jaws a little open ('+rex.jaw.rotation.x.toFixed(2)+')');
 const scruff=new T.Vector3(0,.86,.12).applyQuaternion(boy.group.quaternion).add(boy.group.position);assert.ok(scruff.distanceTo(at)<.05,'Ludvig is held by the back of his shirt in its mouth');
 assert.ok(at.y>pos.y+2.4,'up at the T. rex\'s mouth ('+(at.y-pos.y).toFixed(2)+' m)');const up=new T.Vector3(0,1,0).applyQuaternion(boy.group.quaternion);assert.ok(up.y>.9,'hanging upright');
 const chest=new T.Vector3(0,.7,0).applyQuaternion(boy.group.quaternion).add(boy.group.position);assert.ok(chest.x-car.position.x>.5,'beside its face on its right, where the camera behind sees him ('+(chest.x-car.position.x).toFixed(2)+' m)');
 const box=new T.Box3().setFromObject(boy.group);assert.ok(box.min.y>pos.y+1.2,'his feet well off the ground ('+(box.min.y-pos.y).toFixed(2)+' m)');
 assert.ok(Math.max(...legs)-Math.min(...legs)>.5,'his legs still running in the air');assert.ok(boy.track.length>10,'his track kept');}
// Ludvig well placed in the mouth (11 October 2026): he hangs from a grip on the UPPER jaw, at the right corner of the mouth by the upper teeth, so a roar (the lower jaw drops) does
// not drag him down; he does not jump; and he does not sink into the T. rex's head, neck or body, standing, running or roaring (counted as the share of his surface inside its solid parts).
{const scene=new T.Scene(),rex=createTRex(T),boy=createBoy({T,scene});scene.add(rex.group);boy.setOn(true);rex.carrying=true;
 const pos=new T.Vector3(0,.08,0),facing=new T.Vector3(0,0,-1),at=new T.Vector3(),q=new T.Quaternion(),col=new T.Color('#14171c');let time=0;
 const step=(speed,dt=.045)=>{time+=dt;rex.update(dt,speed,time,col);rex.group.updateMatrixWorld(true);boy.update(dt,pos,facing,speed,time,{held:true});boy.hold(rex.grip.getWorldPosition(at),rex.grip.getWorldQuaternion(q),dt,time);};
 assert.equal(rex.grip.parent,rex.head,'the grip is on the head (the upper jaw), not on the lower jaw that drops in a roar');
 const solids=[];rex.group.traverse(o=>{if(o.isMesh&&o.geometry.type==='BufferGeometry'&&!o.userData.open){o.material=o.material.clone();o.material.side=T.DoubleSide;solids.push(o);}});
 const rc=new T.Raycaster(),dir=new T.Vector3(.577,.5774,.5776).normalize(),w=new T.Vector3();
 const clip=()=>{boy.group.updateMatrixWorld(true);let n=0,inside=0;boy.group.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=3){w.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);n++;for(const s of solids){rc.set(w,dir);if(rc.intersectObject(s,false).length%2===1){inside++;break;}}}});return inside/n;};
 for(let i=0;i<80;i++)step(0);const standing=clip();for(let i=0;i<60;i++)step(9);const running=clip();for(let i=0;i<60;i++)step(0);
 const home=rex.head.worldToLocal(rex.grip.getWorldPosition(new T.Vector3()));rex.honk();let drop=0,away=0,jump=0,scruffAway=0,roaring=0;const prev=boy.group.position.clone();
 for(let i=0;i<22;i++){step(0);away=Math.max(away,rex.head.worldToLocal(rex.grip.getWorldPosition(new T.Vector3())).distanceTo(home));drop=Math.max(drop,-rex.jaw.rotation.x);jump=Math.max(jump,boy.group.position.distanceTo(prev));prev.copy(boy.group.position);
  scruffAway=Math.max(scruffAway,new T.Vector3(0,.86,.12).applyQuaternion(boy.group.quaternion).add(boy.group.position).distanceTo(rex.grip.getWorldPosition(at)));if(i===16)roaring=clip();}
 assert.ok(standing<.02&&running<.03&&roaring<.02,`Ludvig does not sink into the T. rex's head, neck or body (inside: ${(standing*100).toFixed(1)} % standing, ${(running*100).toFixed(1)} % running, ${(roaring*100).toFixed(1)} % roaring)`);
 assert.ok(drop>.7&&away<.001,'In a roar the jaw drops ('+drop.toFixed(2)+' rad) but his grip does not move in the head\'s frame ('+away.toFixed(4)+' m)');
 assert.ok(jump<.5&&scruffAway<.05,`and he does not jump (${jump.toFixed(2)} m a frame) and stays held by the scruff (${scruffAway.toFixed(3)} m)`);
 assert.ok(home.x>.2&&home.x<.4&&home.y<-.25&&home.y>-.4&&home.z<-.4&&home.z>-1.1,'the grip is at the right corner of the mouth, by the upper teeth ('+home.toArray().map(v=>v.toFixed(2))+')');}
console.log('Ludvig in the T. rex\'s mouth: held by the upper jaw, unmoved by a roar, not inside its head or body: OK');
// The ragdoll: he hangs from the scruff like a weight on a string. He trails when the T. rex sets off, swings on when it stops, swings out in a
// bend and settles; the same at 30 and 60 frames a second; his arms, legs and head flop after the swing; and it is cheap.
{const swing=fps=>{const scene=new T.Scene(),boy=createBoy({T,scene});boy.setOn(true);const dt=1/fps,q=new T.Quaternion(),a=new T.Vector3(0,103,0),pos=new T.Vector3(0,100.08,0),facing=new T.Vector3(0,0,-1);
  const com=()=>new T.Vector3(0,.48,0).applyQuaternion(boy.group.quaternion).add(boy.group.position).sub(a);let t=0,v=0,back=0,ahead=0,out=0;const arm=[];
  const step=()=>{t+=dt;a.z-=v*dt;pos.z-=v*dt;boy.update(dt,pos,facing,v,t,{held:true});boy.hold(a,q,dt,t);arm.push(boy.model.arms[0].rotation.z);};
  for(;t<1.5;){v=Math.min(12,v+8*dt);step();back=Math.max(back,com().z);}for(;t<4;)step();
  for(;t<6;){v=Math.max(0,v-12*dt);step();ahead=Math.max(ahead,-com().z);}const flop=Math.max(...arm)-Math.min(...arm);for(;t<12;)step();const settled=com().setY(0).length();
  let turn=0;for(let i=0;i<fps*4;i++){t+=dt;turn+=8/15*dt;a.set(15*Math.sin(turn),103,15-15*Math.cos(turn));q.setFromAxisAngle(new T.Vector3(0,1,0),-turn);boy.hold(a,q,dt,t);
   out=Math.max(out,-com().dot(new T.Vector3(0,0,15).sub(a).setY(0).normalize()));}
  return {back,ahead,settled,out,flop,head:Math.abs(boy.model.head.rotation.x)+Math.abs(boy.model.head.rotation.z)};};
 const r=swing(60),slow=swing(30);
 assert.ok(r.back>.15,'He trails when the T. rex sets off ('+r.back.toFixed(2)+' m)');assert.ok(r.ahead>.25,'and swings on when it stops ('+r.ahead.toFixed(2)+' m)');
 assert.ok(r.settled<.02,'then settles under its mouth');assert.ok(r.out>.12,'He swings out in a bend ('+r.out.toFixed(2)+' m)');
 for(const k of ['back','ahead','out'])assert.ok(Math.abs(r[k]-slow[k])<.04,k+': the same at 30 frames a second ('+r[k].toFixed(2)+' / '+slow[k].toFixed(2)+')');
 assert.ok(r.flop>.15,'His arms flop with the swing ('+r.flop.toFixed(2)+' rad)');assert.ok(r.head>.01,'and his head lolls');
 const scene=new T.Scene(),boy=createBoy({T,scene}),q=new T.Quaternion(),a=new T.Vector3(0,103,0);boy.setOn(true);const t0=performance.now();for(let i=0;i<20000;i++){a.z-=.2;boy.hold(a,q,1/60,i/60);}
 const us=(performance.now()-t0)/20000*1000;assert.ok(us<50,'Cheap: '+us.toFixed(1)+' µs a frame');}
console.log('Ludvig\'s ragdoll: trails, swings on, swings out in bends, settles, limbs flop, cheap: OK');
{store.set('sofiatur.fremgang',JSON.stringify({arrivals:13,model:'trex',ludvig:'on',behind:'ludvig'}));const game=await launch(()=>storage);game.test.start();assert.match(game.element('toast').textContent,/T-rexen har tatt Ludvig i munnen/);
 store.set('sofiatur.fremgang',JSON.stringify({arrivals:13,model:'trex',ludvig:'on',behind:'trail'}));const other=await launch(()=>storage);other.test.start();assert.doesNotMatch(other.element('toast').textContent||'',/T-rexen/,'only with Ludvig on');}
console.log('Easter egg: the T. rex carries Ludvig in its mouth, his legs still running: OK');


// ---- New unlocks (5 October 2026): the taxi, the hover car, inside the house, the pig and the girl in the balloon ----
const save=o=>{store.clear();store.set('sofiatur.fremgang',JSON.stringify(o));};
const placesDone={kiwi:'on',ludvig:'on',ishall:'on',rema:'on'};
const house=g=>{g.element('goInside').onclick();return g.inside.enters.at(-1).items;};
// The taxi: KIWI, Ludvig, Dalgård ishall, Rema 1000 and the kindergarten, in any order; announced once, in the caller's own toast and speech.
{save({arrivals:1,kiwi:'on',ludvig:'on',ishall:'on'});let g=await launch(()=>storage);
 assert.equal(g.element('model-taxi').hidden,true);assert.equal(g.world.model,'car');
 const spokenBefore=g.spoken.length;g.test.rema();
 assert.equal(g.world.model,'taxi','the last place visited unlocks the taxi and picks it');assert.equal(g.world.colour,'#f3c531','yellow, the Gul swatch');assert.equal(g.world.skin,null);assert.ok(g.element('carColours').children[7].classes.has('on'),'and Gul shows as picked');
 assert.equal(g.element('model-taxi').hidden,false);assert.equal(g.element('modelRow').hidden,false);assert.ok(g.element('model-taxi').classes.has('on'));
 assert.match(g.element('toast').textContent,/Framme ved Rema 1000.*Taxi låst opp/);assert.equal(g.spoken.length-spokenBefore,1,'one spoken text, not two that cancel each other');
 assert.match(g.spoken.at(-1),/Rema 1000 på Stavset senter.*Og du har besøkt alle stedene! Nå kan du kjøre taxi!/);
 g.test.rema();assert.doesNotMatch(g.element('toast').textContent,/Taxi/,'announced once');assert.doesNotMatch(g.spoken.at(-1),/taxi/i);
 g=await launch(()=>storage);assert.equal(g.world.model,'taxi','the taxi is remembered');assert.equal(g.world.colour,'#f3c531');assert.equal(g.element('model-taxi').hidden,false);
 // the colour can still be changed on the taxi, and is remembered; choosing the taxi again from the car paints it yellow
 g.element('carColours').children[4].onclick();assert.equal(g.world.colour,'#1f63c6','a blue taxi');assert.equal(g.world.model,'taxi');g.element('model-taxi').onclick();assert.equal(g.world.colour,'#1f63c6','tapping the taxi button while it is the taxi leaves the colour');
 g=await launch(()=>storage);assert.equal(g.world.model,'taxi');assert.equal(g.world.colour,'#1f63c6','the blue taxi survives a reload');assert.ok(g.element('carColours').children[4].classes.has('on'));
 g.element('carColours').children[11].onclick();assert.equal(g.world.colour,'rainbow','a rainbow taxi');g.element('carColours').children[12].onclick();assert.equal(g.world.colour,'#5fae36');assert.equal(g.world.skin,'kiwi','the KIWI paint on the taxi, with its door logos');
 g.element('model-car').onclick();assert.equal(g.world.model,'car');assert.equal(g.world.colour,'#14171c','switched to, the car is black again, its own colour, not the KIWI paint of the taxi (4 November 2026)');assert.equal(g.world.skin,null);g.element('carColours').children[0].onclick();assert.equal(g.world.colour,'#14171c');g.element('model-taxi').onclick();assert.equal(g.world.colour,'#f3c531','from another ride, the taxi is painted yellow');assert.equal(g.world.skin,null);assert.ok(g.element('carColours').children[7].classes.has('on'));
 // The duck (11 October 2026): choosing it from another ride gives it its own dark grey body, the small duck's (the "Grå" swatch), like the taxi's yellow and the pig's pink; the colour can still be changed, and tapping the duck while it is the duck leaves the colour
 {save({arrivals:11,colour:'#ec6aa8',model:'car'});let g=await launch(()=>storage);assert.equal(g.world.colour,'#ec6aa8');g.element('model-duck').onclick();assert.equal(g.world.model,'duck');assert.equal(g.world.colour,'#9a9186','from a pink car, the duck gets its own dark grey body, the small duck\'s');assert.ok(g.element('carColours').children[10].classes.has('on'),'and the Grå swatch (the last of the plain colours) shows it');assert.equal(g.element('carColours').children[10].title,'Grå');g.element('carColours').children[0].onclick();assert.equal(g.world.colour,'#14171c','Svart is still there for a black duck');g.element('carColours').children[10].onclick();assert.equal(g.world.colour,'#9a9186','and Grå brings the grey back');
  g.element('carColours').children[4].onclick();assert.equal(g.world.colour,'#1f63c6','a blue duck');g.element('model-duck').onclick();assert.equal(g.world.colour,'#1f63c6','tapping the duck button while it is the duck leaves the colour');
  g.element('carColours').children[11].onclick();assert.equal(g.world.colour,'rainbow');g.element('model-car').onclick();g.element('model-duck').onclick();assert.equal(g.world.colour,'#9a9186','a rainbow car turns into the plain duck');
  g.element('model-pig').onclick();assert.equal(g.world.colour,'#ec6aa8');g.element('model-duck').onclick();assert.equal(g.world.colour,'#9a9186','from the pink pig too');
  save({arrivals:11,colour:'kiwi',kiwi:'on',model:'car'});g=await launch(()=>storage);assert.equal(g.world.skin,'kiwi');g.element('model-duck').onclick();assert.equal(g.world.skin,null,'the KIWI paint does not follow it');assert.equal(g.world.colour,'#9a9186');}
 // a KIWI-painted car that becomes the taxi is yellow; a visit to KIWI paints the taxi KIWI green with the logos
 save({arrivals:1,colour:'kiwi',...placesDone,taxi:'on',model:'car'});g=await launch(()=>storage);assert.equal(g.world.skin,'kiwi');g.element('model-taxi').onclick();assert.equal(g.world.skin,null);assert.equal(g.world.colour,'#f3c531');g.test.park();assert.equal(g.world.skin,'kiwi','every visit to KIWI puts the KIWI paint on, the taxi too');assert.equal(g.world.colour,'#5fae36');}
// the same, ending at the kindergarten (the first trip, with its own reward); and the other places in another order
{save({arrivals:0,...placesDone});let g=await launch(()=>storage);assert.equal(g.world.model,'car','four places are not enough');assert.equal(g.element('model-taxi').hidden,true);
 g.test.arrive();assert.equal(g.world.model,'taxi');assert.match(g.element('unlock').textContent,/farge på bilen.*taxi/i,'the trip reward and the taxi');assert.match(g.element('again').textContent,/Velg farge/);
 assert.match(g.spoken.at(-1),/Du fant barnehagen.*velge farge på bilen!.*Og du har besøkt alle stedene! Nå kan du kjøre taxi!/);
 g.element('again').onclick();assert.equal(g.test.state(),'intro','a new reward leads to the start screen');assert.equal(g.element('model-taxi').hidden,false);
 g=await launch(()=>storage);assert.equal(g.world.model,'taxi','remembered');
 save({arrivals:1});g=await launch(()=>storage);for(const [place,call] of [['kiwi',()=>g.test.park()],['ishall',()=>g.test.ishall()],['ludvig',()=>g.test.ludvig()],['rema',()=>g.test.rema()]]){assert.equal(g.world.model,'car','not yet, before '+place);call();}
 assert.equal(g.world.model,'taxi','all five, in a third order');
 // a save where everything is done but the taxi was never announced (an old save, say): the trip home says so when there is no trip reward of its own
 save({arrivals:14,...placesDone});g=await launch(()=>storage);g.test.arrive();assert.match(g.element('unlock').textContent,/^🚕 Ny overraskelse! Du har besøkt alle stedene/);assert.equal(g.element('again').textContent,'Kjør taxien 🚕');assert.match(g.spoken.at(-1),/Nå kan du kjøre taxi/);
 g.element('again').onclick();assert.equal(g.test.state(),'intro');assert.equal(g.world.model,'taxi');
 g.test.arrive();assert.equal(g.element('unlock').hidden,true,'and only once');}
// one place missing keeps it locked; the podium's hint names exactly the places that are missing
{save({arrivals:1,kiwi:'on',ludvig:'on',ishall:'on'});let g=await launch(()=>storage);let t=house(g).find(i=>i.id==='taxi');
 assert.equal(t.unlocked,false);assert.equal(t.icon,'❓');assert.equal(t.title,'Hemmelig overraskelse');assert.equal(t.text,'Hint: Besøk alle stedene. Du mangler: Rema 1000.');
 save({arrivals:0,kiwi:'on'});g=await launch(()=>storage);assert.equal(house(g).find(i=>i.id==='taxi').text,'Hint: Besøk alle stedene. Du mangler: Ludvig, Dalgård ishall, Rema 1000 og barnehagen.');
 save({arrivals:0,kiwi:'on',ludvig:'on',ishall:'on',rema:'on'});g=await launch(()=>storage);assert.equal(house(g).find(i=>i.id==='taxi').text,'Hint: Besøk alle stedene. Du mangler: barnehagen.');
 save({arrivals:3,ludvig:'on',ishall:'on',rema:'on'});g=await launch(()=>storage);assert.equal(house(g).find(i=>i.id==='taxi').text,'Hint: Besøk alle stedene. Du mangler: KIWI.');
 save({arrivals:1,...placesDone});g=await launch(()=>storage);t=house(g).find(i=>i.id==='taxi');assert.equal(t.unlocked,true);assert.equal(t.text,'Du besøkte KIWI, Ludvig, Dalgård ishall, Rema 1000 og barnehagen.');
 save({arrivals:1,...placesDone,model:'taxi'});g=await launch(()=>storage);const stolen={arrivals:0,...placesDone,model:'taxi'};save(stolen);g=await launch(()=>storage);assert.equal(g.world.model,'car','the taxi cannot be forced through storage without the trip');}
console.log('Taxi: KIWI, Ludvig, Dalgård ishall, Rema 1000 and the kindergarten in any order, yellow, announced once with the caller\'s own words, remembered; hints name the missing places: OK');
// The honk: the taxi honks like the car (the voice says "Tut tut! Taxi!" while the sound is not loaded); the pig has no recording, so the voice says "Nøff nøff!"
{save({arrivals:13,...placesDone,taxi:'on',pig:'on',model:'taxi'});let g=await launch(()=>storage);g.test.start();g.test.honkKey();assert.equal(g.spoken.at(-1),'Tut tut! Taxi!');
 g.element('model-pig').onclick();g.test.honkKey();assert.equal(g.spoken.at(-1),'Nøff nøff!');}
// The hover car: everything else unlocked (13 trips, KIWI, Ludvig, the running duck, the taxi and the pig); announced once; switch on the start screen; Z takes it away.
{const full={arrivals:13,...placesDone,duck:'on',taxi:'on',pig:'on'};
 for(const [what,change] of [['one trip short',{arrivals:12}],['no KIWI',{kiwi:'off'}],['no Ludvig',{ludvig:'off'}],['no running duck',{duck:'off'}],['no Dalgård ishall',{ishall:'off'}],['no Rema 1000',{rema:'off'}],['no pig',{pig:'off'}]]){
  save({...full,...change});const g=await launch(()=>storage);assert.equal(g.element('hoverRow').hidden,true,what+': the hover car waits');assert.equal(g.world.hover,false,what);assert.equal(house(g).find(i=>i.id==='hover').unlocked,false);}
 save({...full,pig:'off'});let g=await launch(()=>storage);g.element('goInside').onclick();assert.equal(g.world.hover,false);
 const n=g.spoken.length;g.tap({type:'pig'});
 assert.equal(g.world.hover,true,'finding the pig, the last unlock, switches it on');assert.equal(g.element('hoverRow').hidden,false);assert.equal(g.element('hover').checked,true);
 assert.match(g.element('toast').textContent,/Du fant grisen.*Svevebil/);assert.equal(g.spoken.length-n,1);assert.match(g.spoken.at(-1),/Du fant grisen.*Wow, du har låst opp alt! Veier\? Der vi skal, trenger vi ikke veier! Nå svever bilen med hjulene under seg\./);
 g.tap({type:'pig'});assert.equal(g.spoken.length-n,1,'announced once');
 g.element('hover').onchange({target:{checked:false}});assert.equal(g.world.hover,false,'switched off on the start screen');assert.equal(g.element('hover').checked,false);
 g=await launch(()=>storage);assert.equal(g.world.hover,false,'and remembered');assert.equal(g.element('hoverRow').hidden,false);assert.equal(g.element('hover').checked,false);
 g.element('hover').onchange({target:{checked:true}});assert.equal(g.world.hover,true);g=await launch(()=>storage);assert.equal(g.world.hover,true,'on is remembered too');
 g.key('z');assert.equal(g.test.progress().arrivals,12);assert.equal(g.world.hover,false,'Z: one trip fewer, not everything unlocked');assert.equal(g.element('hoverRow').hidden,true);
 g.key('x');assert.equal(g.world.hover,true,'X: back again');assert.equal(g.element('hoverRow').hidden,false);assert.doesNotMatch(g.element('toast').textContent,/Svevebil/,'not announced a second time');
 // a visit that completes everything: the hover car and (if it was missing too) the taxi are announced in the same words
 save({arrivals:13,kiwi:'on',ludvig:'on',duck:'on',rema:'on',pig:'on'});g=await launch(()=>storage);const m=g.spoken.length;g.test.ishall();
 assert.equal(g.world.hover,true);assert.equal(g.world.model,'taxi');assert.match(g.element('toast').textContent,/Taxi låst opp.*Svevebil/);assert.equal(g.spoken.length-m,1);assert.match(g.spoken.at(-1),/Dalgård ishall.*kjøre taxi!.*Wow, du har låst opp alt!/);
 // the last unlock is a trip: the kindergarten says so on its summary
 save({arrivals:12,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',taxi:'on',pig:'on'});g=await launch(()=>storage);assert.equal(g.world.hover,false);g.test.arrive();
 assert.equal(g.world.hover,true);assert.match(g.element('unlock').textContent,/T-rex.*sveve/s);assert.match(g.spoken.at(-1),/T-rex.*Wow, du har låst opp alt!/s);}
console.log('Hover car: only when every other unlock is there; announced once; switch on the start screen, remembered; Z and X follow the trip count: OK');
// Inside the house: the button on the start screen, the girl in the balloon afterwards (no announcement), the podium with its 21 places, taps, the pig and the way out.
{save({arrivals:5,kiwi:'on',ludvig:'on',model:'dog'});let g=await launch(()=>storage);
 assert.equal(g.element('goInside').hidden,false,'Gå inn on the start screen');assert.equal(g.world.balloonGirl,false,'the girl is not in the balloon before she has been inside');assert.equal(g.inside.created,0,'the house is built when first needed');
 const toastBefore=g.element('toast').textContent;g.element('goInside').onclick();
 assert.equal(g.test.state(),'inside');assert.equal(g.element('welcome').hidden,true);assert.equal(g.element('insideHud').hidden,false);assert.equal(g.element('goInside').hidden,true);assert.equal(g.element('unlockInfo').hidden,true);assert.equal(g.inside.created,1);
 assert.equal(g.world.balloonGirl,true,'she rides in the balloon after the first time inside');assert.equal(g.element('toast').textContent,toastBefore,'and nothing is announced about it');assert.match(g.spoken.at(-1),/^Velkommen inn, Sofia!/);
 assert.equal(JSON.parse(store.get('sofiatur.fremgang')).inside,'on');
 const items=g.inside.enters.at(-1).items;assert.equal(g.inside.enters.at(-1).o.pigHidden,true,'the pig is hiding');
 assert.deepEqual([...items.map(i=>i.id)],['colour','cat','trail','horn','dog','duck','rocket','unicorn','bubbles','firetruck','rainbow','balloon','trex','kiwi','ludvig','duckRunner','taxi','pig','hover','spider','el6'],'21 places in the order of the table');
 const by=id=>items.find(i=>i.id===id);
 assert.deepEqual([by('colour').icon,by('colour').title,by('colour').unlocked].map(x=>x),['🎨','Farger på bilen',true]);assert.equal(by('colour').text,'Denne fikk du da du kom fram til barnehagen for første gang.');assert.equal(by('dog').text,'Denne fikk du da du kom fram til barnehagen for femte gang.');
 assert.deepEqual([by('rocket').icon,by('rocket').title,by('rocket').unlocked],['❓','Hemmelig overraskelse',false]);assert.equal(by('rocket').text,'Hint: Kjør til barnehagen 2 ganger til.');assert.equal(by('unicorn').text,'Hint: Kjør til barnehagen 3 ganger til.');
 assert.equal(by('trex').text,'Hint: Kjør til barnehagen 8 ganger til.');assert.equal(by('kiwi').text,'Du parkerte ved KIWI på Dalgård.');assert.equal(by('ludvig').text,'Du besøkte Ludvig i Bøckmans veg 102.');
 assert.equal(by('duckRunner').text,'Hint: Den store anda i Lianvannet vil gjerne hilse på en annen and. Husk tuta!');assert.equal(by('pig').text,'Hint: Noe rosa gjemmer seg her i huset. Se etter en krøllete hale!');
 assert.equal(by('hover').text,'Hint: Lås opp alt det andre på pallen først, så nær som to. Da skjer det noe fra fremtiden!');assert.deepEqual([by('el6').icon,by('el6').title,by('el6').unlocked],['❓','Hemmelig overraskelse',false]);assert.equal(by('el6').text,'Hint: Hva skjer hvis NIO-bilen er hvit som snø når du kjører? Kanskje den vokser seg stor!');assert.equal(by('taxi').text,'Hint: Besøk alle stedene. Du mangler: Dalgård ishall og Rema 1000.');assert.equal(by('bubbles').icon,'❓');
 g=await launch(()=>storage);assert.equal(g.world.balloonGirl,true,'after a reload too');g.element('goInside').onclick();assert.match(g.spoken.at(-1),/^Velkommen hjem igjen, Sofia!/);
 save({arrivals:12,...placesDone});g=await launch(()=>storage);assert.equal(house(g).find(i=>i.id==='trex').text,'Hint: Kjør til barnehagen én gang til.','"én gang til" for one more trip');
 // taps: an item says how it was unlocked (or the hint), the next tap anywhere hides it; a swipe is no tap
 save({arrivals:2,kiwi:'on'});g=await launch(()=>storage);g.element('goInside').onclick();const sp=g.spoken.length;
 g.tap({type:'item',id:'cat'});assert.equal(g.element('unlockInfo').hidden,false);assert.deepEqual([g.element('unlockInfoIcon').textContent,g.element('unlockInfoTitle').textContent,g.element('unlockInfoText').textContent],['🐱','Katten','Denne fikk du da du kom fram til barnehagen for andre gang.']);assert.equal(g.spoken.at(-1),'Katten. Denne fikk du da du kom fram til barnehagen for andre gang.');
 g.tap({type:'item',id:'dog'});assert.deepEqual([g.element('unlockInfoIcon').textContent,g.element('unlockInfoTitle').textContent,g.element('unlockInfoText').textContent],['❓','Hemmelig overraskelse','Hint: Kjør til barnehagen 3 ganger til.']);assert.equal(g.spoken.at(-1),'Hint: Kjør til barnehagen 3 ganger til.');
 g.tap({type:'floor'});assert.equal(g.element('unlockInfo').hidden,true,'the next tap hides it');g.tap({type:'item',id:'kiwi'});assert.equal(g.element('unlockInfoText').textContent,'Du parkerte ved KIWI på Dalgård.');g.element('unlockInfo').onclick();assert.equal(g.element('unlockInfo').hidden,true,'and a tap on it');
 const picks=g.inside.picks.length;g.inside.picks.push({type:'item',id:'cat'});g.tap({type:'item',id:'cat'},40);assert.equal(g.element('unlockInfo').hidden,true,'a swipe is no tap');g.inside.picks.length=0;
 // the pig: tapping it unlocks it (and the pig as a ride), the podium is refreshed, the house hands it out of hiding
 const before=g.inside.refreshes.length;g.tap({type:'pig'});assert.equal(g.world.model,'pig');assert.match(g.element('toast').textContent,/Du fant grisen! Nå kan du kjøre som en gris/);assert.match(g.spoken.at(-1),/^Nøff nøff! Du fant grisen som gjemte seg!/);
 assert.ok(g.inside.refreshes.length>before);assert.equal(g.inside.refreshes.at(-1).o.pigHidden,false);assert.equal(g.inside.refreshes.at(-1).items.find(i=>i.id==='pig').unlocked,true);assert.equal(g.inside.refreshes.at(-1).items.find(i=>i.id==='pig').text,'Du fant grisen som gjemte seg bak sofaen.');
 assert.equal(g.element('model-pig').hidden,false);assert.equal(g.element('modelRow').hidden,false);assert.equal(JSON.parse(store.get('sofiatur.fremgang')).pig,'on');
 const spokenNow=g.spoken.length;g.tap({type:'pig'});assert.equal(g.spoken.length,spokenNow,'found only once');
 g.key('x');assert.ok(g.inside.refreshes.length>before+1,'the debug keys refresh the podium while inside');
 g.tap({type:'door'});assert.equal(g.test.state(),'intro','the door leads out');assert.equal(g.element('insideHud').hidden,true);assert.equal(g.element('goInside').hidden,false);assert.equal(g.element('welcome').hidden,false);
 g=await launch(()=>storage);assert.equal(g.world.model,'pig','the pig is remembered');g.element('goInside').onclick();assert.equal(g.inside.enters.at(-1).o.pigHidden,false,'and stays out of hiding');
 g.element('goOut').onclick();assert.equal(g.test.state(),'intro','Gå ut');assert.equal(g.element('insideHud').hidden,true);
 // tapping the pig out on the rug is a tap on a podium item; the menu's restart leaves the house too; the horn is silent inside; the button is gone while driving
 g.element('goInside').onclick();g.tap({type:'item',id:'pig'});assert.equal(g.element('unlockInfoTitle').textContent,'Grisen');
 g.element('menu').close=()=>{};g.element('restart').onclick();assert.equal(g.test.state(),'intro');assert.equal(g.element('insideHud').hidden,true);assert.equal(g.element('goInside').hidden,false);
 g.test.start();assert.equal(g.element('goInside').hidden,true,'no button while driving');
 g.element('goInside').onclick();assert.notEqual(g.test.state(),'inside','you cannot go inside while driving');}
console.log('Inside the house: the button, the girl in the balloon (no announcement), 19 places with texts and hints, taps, the pig, the way out: OK');
// Bedtime (4 November 2026): a tap on the sofa (the house answers "bed") sends her to bed with "God natt", night and the "Stå opp" button; the dream's things say their
// names, the comet "En komet!"; the sofa again (not within 0.6 s) or "Stå opp" wakes her with "God morgen"; leaving the house, she is awake when she comes back.
{save({arrivals:2,kiwi:'on'});const g=await launch(()=>storage,{random:()=>.99});g.element('goInside').onclick();const hud=g.element('insideHud'); // .99: never the 20 % chance of another jump here (tested below)
 assert.equal(g.element('wakeUp').hidden,true,'no Stå opp while she is awake');assert.equal(hud.classes.has('sleeping'),false);assert.equal(g.element('insideName').textContent,'Hjemme hos Sofia');assert.match(g.element('insideTip').textContent,/sofaen når du er trøtt/);
 g.tap({type:'item',id:'cat'});assert.equal(g.element('unlockInfo').hidden,false);
 // The first tap on the sofa each time the game is opened (9 November 2026): she jumps on the bed instead, "Hopp, hopp, hopp!", with a boing at each bounce
 // (the house tells when), a sparkle at the top of the spin and "Det var gøy!" as she climbs down; then the room is as before, and the next tap puts her to bed.
 assert.equal(typeof g.inside.on,'function','the house is told whom to tell about the jump');
 g.tap({type:'bed'});assert.equal(g.inside.jumps,1,'the first tap: she jumps');assert.equal(g.inside.sleeps,0,'and does not go to bed');assert.equal(g.spoken.at(-1),'Hopp, hopp, hopp! Sofia hopper i senga!');
 assert.equal(g.element('unlockInfo').hidden,true,'the info card goes');assert.equal(g.element('wakeUp').hidden,true,'no Stå opp');assert.equal(hud.classes.has('sleeping'),false,'no night');
 assert.equal(g.element('insideName').textContent,'Sofia hopper i senga!');assert.match(g.element('insideTip').textContent,/sofaen igjen, så legger hun seg/);
 {const said=g.spoken.length;g.inside.on('boing');g.inside.on('spin');assert.equal(g.spoken.length,said,'the bounces and the spin are sounds, not words');}
 g.inside.on('down');assert.equal(g.spoken.at(-1),'Det var gøy! Trykk på sofaen igjen når du er trøtt, Sofia.');assert.equal(g.element('insideName').textContent,'Sofia hopper i senga!');
 g.inside.on('done');g.inside.jumping=false;assert.equal(g.element('insideName').textContent,'Hjemme hos Sofia','down again, the room is as before');assert.match(g.element('insideTip').textContent,/sofaen når du er trøtt/);
 g.tick(20);
 g.tap({type:'bed'});assert.equal(g.inside.sleeps,1,'the house is told to put her to bed');assert.equal(g.inside.asleep,true);assert.match(g.spoken.at(-1),/^God natt, Sofia! Sov godt/);
 assert.equal(g.element('wakeUp').hidden,false,'Stå opp shows');assert.equal(hud.classes.has('sleeping'),true,'the room darkens');assert.equal(g.element('insideName').textContent,'Sofia sover');assert.match(g.element('insideTip').textContent,/Trykk på drømmen/);assert.equal(g.element('unlockInfo').hidden,true);
 g.tap({type:'bed'});assert.equal(g.inside.wakes,0,'a second tap at once does not wake her');
 g.tap({type:'dream',id:'cat'});assert.equal(g.spoken.at(-1),'Katten!');g.tap({type:'dream',id:'car'});assert.equal(g.spoken.at(-1),'Bilen!');g.tap({type:'dream',id:'arc'});assert.equal(g.spoken.at(-1),'Regnbuen!');g.tap({type:'dream',id:'kiwi'});assert.equal(g.spoken.at(-1),'KIWI-bilen!');
 g.tap({type:'comet'});assert.equal(g.spoken.at(-1),'En komet!');
 g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.wakes,1,'the sofa again wakes her');assert.equal(g.inside.asleep,false);assert.match(g.spoken.at(-1),/^God morgen, Sofia!/);
 assert.equal(g.element('wakeUp').hidden,true);assert.equal(hud.classes.has('sleeping'),false);assert.equal(g.element('insideName').textContent,'Hjemme hos Sofia');
 g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.sleeps,2);g.element('wakeUp').onclick();assert.equal(g.inside.wakes,2,'Stå opp wakes her');assert.equal(g.element('wakeUp').hidden,true);
 g.element('wakeUp').onclick();assert.equal(g.inside.wakes,2,'and does nothing when she is awake');
 g.tick(20);g.tap({type:'bed'});g.element('goOut').onclick();assert.equal(g.test.state(),'intro','Gå ut works while she sleeps');assert.equal(g.element('wakeUp').hidden,true);assert.equal(hud.classes.has('sleeping'),false,'and morning comes');
 g.element('goInside').onclick();assert.equal(g.inside.asleep,false,'she comes back in awake');assert.equal(g.element('insideName').textContent,'Hjemme hos Sofia');
 assert.equal(g.inside.jumps,1,'she jumped only the once');
 g.tick(20);g.tap({type:'bed'});g.element('menu').close=()=>{};g.element('restart').onclick();assert.equal(g.element('wakeUp').hidden,true,'the restart too');
 const spoken=g.spoken.length;g.tap({type:'bed'});assert.equal(g.spoken.length,spoken,'outside the house the sofa is nothing');
 assert.equal(g.inside.jumps,1,'and not again after the restart: once each time the game is opened');
 // Opened again: the first tap jumps again; a tap on the sofa in the middle of the jump puts her to bed.
 {const g2=await launch(()=>storage,{random:()=>.99});g2.element('goInside').onclick();g2.tap({type:'bed'});assert.equal(g2.inside.jumps,1,'a new start, a new jump');
  g2.tick(20);g2.tap({type:'bed'});assert.equal(g2.inside.sleeps,1,'the sofa while she jumps: to bed');assert.equal(g2.inside.jumping,false);assert.equal(g2.element('insideName').textContent,'Sofia sover');assert.match(g2.spoken.at(-1),/^God natt, Sofia!/);
  g2.inside.on('done');assert.equal(g2.element('insideName').textContent,'Sofia sover','a late "done" does not wake the room');}}
console.log('Bedtime: the first tap on the sofa makes her jump on it ("Hopp, hopp, hopp!", "Det var gøy!"), the next puts her to bed and wakes her, "Stå opp", night in the room, names in the dream, the comet, leaving while asleep: OK');
// Jumping again (24 November 2026): after the first jump, a later tap on the sofa jumps again when the dice say under 0.2 (a 20 % chance), and goes to bed otherwise;
// a tap while she jumps always puts her to bed, the dice are not even rolled for it, and the first tap of a visit is always a jump whatever they say.
{let r=.5,rolls=0;const g=await launch(()=>storage,{random:()=>{rolls++;return r;}});g.element('goInside').onclick();
 g.tap({type:'bed'});assert.equal(g.inside.jumps,1,'the first tap jumps, whatever the dice say');g.inside.on('done');g.inside.jumping=false;
 r=.1;g.tick(20);const before=rolls;g.tap({type:'bed'});assert.equal(g.inside.jumps,2,'under 0.2: another jump');assert.ok(rolls>before,'the dice are rolled');assert.equal(g.inside.sleeps,0);
 assert.equal(g.spoken.at(-1),'Hopp, hopp, hopp! Sofia hopper i senga!');assert.equal(g.element('insideName').textContent,'Sofia hopper i senga!');
 const mid=rolls;g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.sleeps,1,'a tap in the middle of the jump: to bed');assert.equal(rolls,mid,'without rolling the dice');assert.equal(g.inside.jumps,2);
 g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.wakes,1,'and the sofa again wakes her');
 r=.2;g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.sleeps,2,'0.2 is not under 0.2: to bed');assert.equal(g.inside.jumps,2);g.tick(20);g.tap({type:'bed'});
 r=.95;g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.sleeps,3,'and over it: to bed');g.tick(20);g.tap({type:'bed'});
 r=.19;g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.jumps,3,'just under: a jump');}
// With the real dice: about one tap in five, over 2000 trips to the sofa.
{const g=await launch(()=>storage);g.element('goInside').onclick();g.tap({type:'bed'});g.inside.on('done');g.inside.jumping=false;let jumps=0;
 for(let i=0;i<2000;i++){const j=g.inside.jumps;g.tick(20);g.tap({type:'bed'});if(g.inside.jumps>j){jumps++;g.inside.on('done');g.inside.jumping=false;}else{g.tick(20);g.tap({type:'bed'});}}
 assert.ok(jumps>320&&jumps<480,'about 20 % jumps ('+jumps+' of 2000)');console.log('  ('+jumps+' jumps in 2000 later trips to the sofa)');}
console.log('Bedtime: after the first jump, each later tap on the sofa has a 20 % chance of another jump instead of bed; a tap in the middle of a jump is bed: OK');
// The debug keys inside the house (6 October 2026): X unlocks the next place on the podium without doing the task, in the podium's order (the 13 trips, then the KIWI car,
// Ludvig, the running duck, the taxi and the pig, which brings the hover car with it); Z locks the last one again. Outside the house they count trips as before.
{save({});let g=await launch(()=>storage);g.element('goInside').onclick();
 const IDS=['colour','cat','trail','horn','dog','duck','rocket','unicorn','bubbles','firetruck','rainbow','balloon','trex','kiwi','ludvig','duckRunner','taxi','pig','hover','spider','el6'];
 const open=()=>[...g.inside.refreshes.at(-1).items.filter(i=>i.unlocked).map(i=>i.id)],saved=()=>JSON.parse(store.get('sofiatur.fremgang')),toast=()=>g.element('toast').textContent;
 // from nothing: one place at a time, in the order of the podium
 for(let n=0;n<13;n++){g.key('x');assert.deepEqual(open(),IDS.slice(0,n+1),'trip '+(n+1));}
 assert.equal(g.test.progress().arrivals,13);assert.equal(g.world.model,'trex');
 g.key('x');assert.deepEqual(open(),IDS.slice(0,14),'X: the KIWI car');assert.match(toast(),/Hemmelig KIWI-bil låst opp/);assert.equal(g.world.colour,'#5fae36');assert.equal(g.world.skin,'kiwi');assert.equal(saved().kiwi,'on');
 g.key('x');assert.deepEqual(open(),IDS.slice(0,15),'X: Ludvig');assert.match(toast(),/Ludvig/);assert.equal(g.world.boy,true);
 g.key('x');assert.deepEqual(open(),IDS.slice(0,16),'X: the running duck');assert.match(toast(),/Anda hørte tuta/);assert.equal(g.world.duckRunner,true);
 g.key('x');assert.deepEqual(open(),IDS.slice(0,17),'X: the taxi, once both places are visited');assert.match(toast(),/Taxi låst opp/);assert.equal(g.world.model,'taxi');assert.match(g.spoken.at(-1),/kjøre taxi/);assert.equal(saved().ishall,'on');assert.equal(saved().rema,'on');
 g.key('x');assert.deepEqual(open(),IDS.slice(0,19),'X: the pig, and the hover car with it');assert.match(toast(),/Du fant grisen.*Svevebil/);assert.equal(g.world.model,'pig');assert.equal(g.world.hover,true);assert.equal(g.inside.refreshes.at(-1).o.pigHidden,false,'the pig comes out of hiding');
 g.key('x');assert.deepEqual(open(),IDS.slice(0,20),'X: the spider');assert.match(toast(),/edderkopp/);assert.equal(g.world.model,'spider');assert.equal(saved().spider,'on');
 g.key('x');assert.deepEqual(open(),IDS,'X: the EL6, last');assert.equal(toast(),'🚙 NIO EL6 låst opp!');assert.equal(g.world.model,'el6');assert.equal(g.world.colour,'#eef0ef','in white');assert.equal(saved().el6,'on');
 g.key('x');assert.deepEqual(open(),IDS);assert.equal(toast(),'🛠 Alt er låst opp');
 // and back, the last one first
 g.key('z');assert.deepEqual(open(),IDS.slice(0,20),'Z: the EL6 goes first');assert.match(toast(),/NIO EL6: låst igjen/);assert.equal(g.world.model,'car','the EL6 was the ride');assert.equal(saved().el6,'off');
 g.key('z');assert.deepEqual(open(),IDS.slice(0,19),'Z: then the spider');assert.match(toast(),/Edderkoppen: låst igjen/);assert.equal(g.world.model,'car');assert.equal(saved().spider,'off');assert.equal(g.world.hover,true,'the hover car stays');
 g.key('z');assert.deepEqual(open(),IDS.slice(0,17),'Z: the pig goes, and the hover car with it');assert.match(toast(),/Grisen og svevebilen: låst igjen/);assert.equal(g.world.hover,false);assert.equal(g.world.model,'car','the pig was the ride');assert.equal(g.inside.refreshes.at(-1).o.pigHidden,true,'the pig hides again');assert.equal(saved().pig,'off');
 g.key('z');assert.deepEqual(open(),IDS.slice(0,16),'Z: the taxi');assert.equal(saved().ishall,'off');assert.equal(saved().rema,'off');assert.equal(saved().taxi,'off');
 g.key('x');assert.deepEqual(open(),IDS.slice(0,17));assert.match(toast(),/Taxi låst opp/,'the taxi is announced again when it is unlocked again');
 g.key('z');g.key('z');assert.deepEqual(open(),IDS.slice(0,15),'Z: the taxi, then the duck');assert.equal(g.world.duckRunner,false);
 g.key('z');assert.deepEqual(open(),IDS.slice(0,14),'Z: Ludvig');assert.equal(g.world.boy,false);
 g.key('z');assert.deepEqual(open(),IDS.slice(0,13),'Z: the KIWI car');assert.equal(g.world.skin,null);
 for(let n=13;n>0;n--){g.key('z');assert.deepEqual(open(),IDS.slice(0,n-1),'back to trip '+(n-1));}
 assert.equal(g.test.progress().arrivals,0);assert.deepEqual(open(),[]);g.key('z');assert.equal(toast(),'🛠 Alt er låst');
 const k=saved();assert.deepEqual([k.kiwi,k.ludvig,k.duck,k.ishall,k.rema,k.taxi,k.pig,k.hoverSeen,k.spider,k.el6],Array(10).fill('off'),'everything is locked again, and saved');
 // outside the house the keys count trips as before, and unlock no secret
 g.element('goOut').onclick();g.key('x');assert.equal(g.test.progress().arrivals,1);assert.equal(saved().kiwi,'off');g.key('z');assert.equal(g.test.progress().arrivals,0);
 // a real task done first: X goes on from where the game is (the pig found by hand, then X for the rest)
 save({arrivals:13,kiwi:'on',ludvig:'on',duck:'on',pig:'on'});g=await launch(()=>storage);g.element('goInside').onclick();
 g.key('x');assert.deepEqual(open(),IDS.slice(0,19),'the taxi is the only place left, and the hover car comes with it (the spider waits)');assert.equal(g.world.model,'taxi');assert.match(toast(),/Taxi låst opp.*Svevebil/);}
console.log('Debug keys inside the house: X unlocks the podium one place at a time (trips, KIWI, Ludvig, the duck, the taxi, the pig, the hover car, the spider and the EL6), Z locks it again, outside they count trips: OK');

// The horn on the start screen (7 October 2026): once the horn is unlocked (four trips since 11 October 2026, before: eleven) its button stands on the start screen beside "Gå inn", so each ride's horn can be
// tried while choosing what to drive as. It is gone while driving and in the house, and back at home.
{save({arrivals:3});let g=await launch(()=>storage);assert.equal(g.element('hornHome').hidden,true,'locked: no horn button');g.key('h');assert.equal(g.world.honks,0,'and H does nothing');
 save({arrivals:5,model:'dog'});g=await launch(()=>storage);assert.equal(g.element('hornHome').hidden,false,'the horn button is on the start screen');
 g.element('hornHome').onclick();assert.equal(g.world.honks,1,'it honks: the ride hops');assert.equal(g.spoken.at(-1),'Voff voff!','as the dog (the word, as the recordings are not loaded in this test)');
 g.element('model-cat').onclick();g.element('hornHome').onclick();assert.equal(g.spoken.at(-1),'Mjau!','the next ride has its own');g.key('h');assert.equal(g.world.honks,3,'H does too');
 g.element('sound').onclick();const spoken=g.spoken.length;g.element('hornHome').onclick();assert.equal(g.world.honks,4);assert.equal(g.spoken.length,spoken,'with the sound off it hops and says nothing');g.element('sound').onclick();
 g.element('goInside').onclick();assert.equal(g.element('hornHome').hidden,true,'not in the house');g.key('h');assert.equal(g.world.honks,4,'and no honk there');g.element('goOut').onclick();assert.equal(g.element('hornHome').hidden,false,'back at home it is back');
 g.test.start();assert.equal(g.element('hornHome').hidden,true,'not while driving (the drive screen has its own button)');
 save({arrivals:3});g=await launch(()=>storage);g.key('x');assert.equal(g.element('hornHome').hidden,false,'X: 4 trips, the button appears');g.key('z');assert.equal(g.element('hornHome').hidden,true,'Z: 3 trips, it is gone');
 assert.ok(fs.readFileSync('dist/game.js','utf8').includes('applyRewards();reset();if(sound&&arrivals>=HORN_AT)music.preloadHorns?.();'),'the recordings are fetched when the game loads, so the first press on the start screen plays one and not the voice');}
console.log('Horn on the start screen: a button beside "Gå inn" once the horn is unlocked, every ride sounds, H too, silent with the sound off, gone while driving and in the house: OK');


// The pig takes the paint like the other rides (5 October 2026): pink to begin with (the Rosa swatch) whether it is chosen or found, then any colour, remembered.
{save({arrivals:5,kiwi:'on',pig:'on',model:'dog'});let g=await launch(()=>storage);
 g.element('model-pig').onclick();assert.equal(g.world.model,'pig');assert.equal(g.world.colour,'#ec6aa8','from another ride the pig is pink');assert.ok(g.element('carColours').children[2].classes.has('on'),'and Rosa shows as picked');
 g.element('carColours').children[4].onclick();assert.equal(g.world.colour,'#1f63c6','a blue pig');assert.equal(g.world.model,'pig');assert.equal(g.world.skin,null);
 g.element('model-pig').onclick();assert.equal(g.world.colour,'#1f63c6','tapping the pig button while it is the pig leaves the colour');
 g=await launch(()=>storage);assert.equal(g.world.model,'pig');assert.equal(g.world.colour,'#1f63c6','the blue pig survives a reload');assert.ok(g.element('carColours').children[4].classes.has('on'));
 g.element('carColours').children[12].onclick();assert.equal(g.world.colour,'#5fae36');assert.equal(g.world.skin,'kiwi','the KIWI paint on the pig, with its flank logos');
 g.element('carColours').children[11].onclick();assert.equal(g.world.colour,'rainbow','a rainbow pig');
 g.element('model-dog').onclick();assert.equal(g.world.colour,'#14171c','the dog comes in its own black, not the pig\'s rainbow (4 November 2026)');g.element('model-pig').onclick();assert.equal(g.world.colour,'#ec6aa8','and back to the pig it is pink again');
 // found in the house from another ride, then recoloured
 save({arrivals:3,model:'cat',colour:'#1f63c6'});g=await launch(()=>storage);g.element('goInside').onclick();g.tap({type:'pig'});
 assert.equal(g.world.model,'pig');assert.equal(g.world.colour,'#ec6aa8','a pig found is pink');assert.ok(g.element('carColours').children[2].classes.has('on'));
 g.element('carColours').children[7].onclick();assert.equal(g.world.colour,'#f3c531','a yellow pig');g=await launch(()=>storage);assert.equal(g.world.colour,'#f3c531');assert.equal(g.world.model,'pig');
 // found before the first trip: the colour picker is not there yet, so it is pink anyway
 save({});g=await launch(()=>storage);assert.equal(g.element('rewards').hidden,true);g.element('goInside').onclick();g.tap({type:'pig'});
 assert.equal(g.world.model,'pig');assert.equal(g.world.colour,'#ec6aa8','a pig found with no trips is pink, not black');assert.equal(g.element('rewards').hidden,false);assert.ok(!g.element('carColours').children[0].classes.has('on'),'black is not shown as picked');
 g=await launch(()=>storage);assert.equal(g.world.colour,'#ec6aa8','and after a reload');
 save({pig:'on',model:'pig'});g=await launch(()=>storage);assert.equal(g.world.colour,'#ec6aa8','a saved pig with no colour and no trips');
 save({kiwi:'on',pig:'on',model:'pig',colour:'kiwi'});g=await launch(()=>storage);assert.equal(g.world.colour,'#5fae36');assert.equal(g.world.skin,'kiwi','KIWI with no trips: green with the logos');}
console.log('The pig takes the paint: pink when chosen or found (also with no trips), any colour afterwards and remembered, KIWI green with its logos, the rainbow: OK');
// Every switch of ride paints it its own colour (4 November 2026): black for the car and most rides, yellow for the taxi, pink for the pig, grey for the duck,
// red for the fire engine. Another colour can then be picked (kept after a reload, and when the same ride's button is tapped again), until the next switch.
{const own={car:'#14171c',cat:'#14171c',dog:'#14171c',duck:'#9a9186',rocket:'#14171c',unicorn:'#14171c',firetruck:'#c62828',balloon:'#14171c',trex:'#14171c',taxi:'#f3c531',pig:'#ec6aa8'};
 save({arrivals:13,...placesDone,taxi:'on',kiwi:'on',pig:'on',model:'car',colour:'#7b4cc2'});let g=await launch(()=>storage);assert.equal(g.world.colour,'#7b4cc2','the saved colour is kept on loading');
 let from='car';for(const m of ['cat','dog','duck','rocket','unicorn','firetruck','balloon','trex','taxi','pig','car','firetruck','cat']){
  g.element('carColours').children[from==='cat'?5:3].onclick();assert.notEqual(g.world.colour,own[m],'a colour of her own on the '+from);
  g.element('model-'+m).onclick();assert.equal(g.world.model,m);assert.equal(g.world.colour,own[m],`from a ${from} in another colour, the ${m} comes in its own`);assert.equal(g.world.skin,null);from=m;}
 g.element('carColours').children[12].onclick();assert.equal(g.world.skin,'kiwi','KIWI on the cat');g.element('model-cat').onclick();assert.equal(g.world.skin,'kiwi','tapping the same ride keeps it');
 g=await launch(()=>storage);assert.equal(g.world.skin,'kiwi','and so does a reload');g.element('model-rocket').onclick();assert.equal(g.world.colour,'#14171c');assert.equal(g.world.skin,null,'a switch takes the KIWI paint off');
 g.element('carColours').children[11].onclick();g.element('model-unicorn').onclick();assert.equal(g.world.colour,'#14171c','and the rainbow');
 // a ride unlocked on a trip comes in its own colour too, and so does one the debug keys take back
 save({arrivals:9,model:'unicorn',colour:'#1f63c6'});g=await launch(()=>storage);g.test.arrive();assert.equal(g.world.model,'firetruck');assert.equal(g.world.colour,'#c62828');
 g.element('carColours').children[4].onclick();g.key('z');assert.equal(g.world.model,'unicorn','Z takes the fire engine back');assert.equal(g.world.colour,'#14171c','and the unicorn comes in its own black');}
console.log('Every switch of ride gives it its own colour (black, the taxi yellow, the pig pink, the duck grey, the fire engine red); a colour picked afterwards stays until the next switch: OK');

// The new models with real three.js: the pig, the car's hinged wheels and taxi, the fire engine's wheels, the girl and the balloon's seat.
{const globalDocument=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,p)=>/Gradient$/.test(p)?()=>({addColorStop(){}}):()=>{}}),width:0,height:0})}; // the car's number plate and decals draw on a canvas
 const seen=o=>{const b=new T.Box3();o.updateWorldMatrix(true,true);o.traverseVisible(m=>{if(m.isMesh)b.expandByObject(m,true);});return b;},size=o=>seen(o).getSize(new T.Vector3()),
  colours=o=>{const set=new Set();o.traverse(m=>{if(m.isMesh&&m.material.color)set.add(m.material.color.getHexString());});return set;};
 // The pig: car-sized, pink whatever the colour, the KIWI logos on both flanks, legs that trot, a curly tail that wiggles, a hop on honk.
 {const logo=new T.MeshBasicMaterial({color:'#8dc63f'}),pig=createPig(T,{logos:{kiwi:logo}}),car=size(createET5(T).car),d=size(pig.group);
  assert.ok(d.z>4&&d.z<4.9&&d.y>2&&d.y<2.5,`about car size (${d.z.toFixed(2)} × ${d.y.toFixed(2)} m, the car ${car.z.toFixed(2)} m long)`);
  const before=colours(pig.group),lightness=m=>m.color.getHSL({}).l;assert.ok(before.has('f3a6b8'),'pink to begin with');
  // it takes the paint like the dog and the cat: the body is the colour, the snout, the tail, the ears' insides and the hooves are shades of it, eyes and nostrils stay dark
  for(const [hex,darker] of [['#1f63c6',true],['#ec6aa8',true],['#eef0ef',true],['#14171c',false]]){pig.update(.016,5,1,new T.Color(hex));const set=colours(pig.group);
   assert.ok(set.has(hex.slice(1)),'the body is '+hex);assert.ok(!set.has('f3a6b8'),hex+': no pink left');assert.ok(set.has('2a1a1e')&&set.has('8a3a54'),'eyes and nostrils stay dark');
   assert.ok(darker?lightness(pig.tones.snout)<lightness(pig.tones.skin):lightness(pig.tones.snout)>lightness(pig.tones.skin)+.04,'the snout is a shade of it: '+(darker?'darker':'lighter on a dark paint'));assert.ok(pig.tones.snout.color.getHexString()!==hex.slice(1));}
  pig.update(.016,5,2,new T.Color('#5fae36'));assert.ok(colours(pig.group).has('5fae36'),'KIWI green');
  assert.equal(pig.skins.kiwi.length,2,'the KIWI logo on both flanks');assert.ok(pig.skins.kiwi.every(m=>!m.visible&&m.material===logo)&&(m=>m[0]*m[1]<0&&m.every(x=>Math.abs(x)>.9))(pig.skins.kiwi.map(m=>(m.geometry.computeBoundingBox(),m.geometry.boundingBox.getCenter(new T.Vector3()).x))),'one on each side, on the flank');
  let moved=0;for(let i=0;i<30;i++){pig.update(.03,8,i*.03);}pig.group.traverse(o=>{if(o.isGroup&&o.children.length&&Math.abs(o.rotation.x)>.05)moved++;});assert.ok(moved>=4,'legs and ears move at speed');
  const y0=pig.group.children[0].position.y;pig.honk();pig.update(.2,0,2);assert.ok(pig.group.children[0].position.y>y0+.05,'honk makes it hop');
  const t=new T.Box3().setFromObject(pig.group).getSize(new T.Vector3());assert.ok(t.x<2.6,'not wider than a car ('+t.x.toFixed(2)+' m)');}
 // The car: four hinges (one a wheel), a hidden taxi group, the wheels fold flat and come back exactly.
 {const e=createET5(T);assert.equal(e.hinges.length,4);assert.equal(e.wheels.length,4);assert.ok(e.hinges.every((h,i)=>e.wheels[i].parent===h&&Math.abs(h.userData.side)===1&&h.parent===e.car),'each wheel hangs on a hinge on the car');
  assert.equal(e.taxi.visible,false);assert.ok(e.taxi.parent===e.car);assert.ok(e.taxi.children.length>=5,'sign, checker bands, door lettering');
  const home=e.hinges.map(h=>h.position.clone());e.hover(1,.3);for(const h of e.hinges){assert.ok(Math.abs(Math.abs(h.rotation.z)-Math.PI/2)<1e-9,'the wheel lies flat');assert.ok(Math.abs(Math.abs(h.position.x)-.95)<.01&&h.position.y>.2&&h.position.y<.26,'low, at the side of the body, under its wheel arch');assert.ok(Math.abs(h.position.x)+.355>1.25&&Math.abs(h.position.x)-.355<.62,'the outer half of the tyre sticks out past the body side (half-width .96)');}
  const flat=new T.Vector3();for(const [i,w] of e.wheels.entries()){w.updateWorldMatrix(true,false);flat.set(1,0,0).transformDirection(w.matrixWorld);assert.ok(Math.abs(flat.y)>.999,'the axle stands upright: wheel '+i);}
  assert.equal(e.glow.visible,true);assert.ok(e.glow.children.every(d=>d.material.transparent&&d.material.blending===T.AdditiveBlending&&d.material.depthWrite===false&&d.material.opacity>.5));
  e.hover(0,0);e.hinges.forEach((h,i)=>assert.ok(h.position.distanceTo(home[i])<1e-9&&Math.abs(h.rotation.z)<1e-9,'back exactly where it was'));assert.equal(e.glow.visible,false);
  e.wheels[0].rotation.x=1;e.hover(1);assert.equal(e.wheels[0].rotation.x,1,'rolling is kept inside the hinge');
  // the checker band sits mid-door, and moves down to the sills when the KIWI logos take the doors
  const bands=w=>e.taxi.children.filter(c=>c.geometry?.type==='PlaneGeometry'&&Math.abs(c.geometry.parameters.width-w)<.01).map(c=>c.visible);
  assert.deepEqual([...bands(2.04)],[true,true]);assert.deepEqual([...bands(1.94)],[false,false]);e.taxi.userData.dress('kiwi');assert.deepEqual([...bands(2.04)],[false,false]);assert.deepEqual([...bands(1.94)],[true,true]);e.taxi.userData.dress(null);assert.deepEqual([...bands(2.04)],[true,true]);}
 // The fire engine: six hinged wheels that fold flat, a glow under each.
 {const f=createFireTruck(T);assert.equal(f.hinges.length,6);assert.equal(f.wheels.length,6);f.hover(1,0);assert.ok(f.hinges.every(h=>Math.abs(Math.abs(h.rotation.z)-Math.PI/2)<1e-9),'all six lie flat');assert.ok(f.hinges.every(h=>Math.abs(Math.abs(h.position.x)-1.05)<.01&&h.position.y<.3&&h.position.y>.15),'at the sides, under the body (half-width 1.1, floor at .4): about half of each tyre sticks out');
  f.hover(0,0);assert.ok(f.hinges.every(h=>h.rotation.z===0&&Math.abs(Math.abs(h.position.x)-1)<1e-9&&Math.abs(h.position.y-.48)<1e-9),'and come back');f.update(.1,10,1);assert.ok(f.wheels.every(w=>w.rotation.x<0),'still rolling');}
 // The girl: about 1.05 m, brown hair, a fringe and two pigtails that swing; she waves with her right arm.
 {const g=createGirlModel(T),d=size(g.group);assert.ok(d.y>1&&d.y<1.1,'about 1.05 m ('+d.y.toFixed(2)+' m)');assert.ok(colours(g.group).has('6b4226'),'brown hair');assert.ok(colours(g.group).has('e5528f'),'a raspberry top');assert.equal(g.pigtails.length,2);
  const rest=g.pigtails.map(p=>p.rotation.z);for(let i=0;i<20;i++)g.update(.05,1.4,i*.05);assert.ok(g.pigtails.some((p,i)=>Math.abs(p.rotation.z-rest[i])>.05),'the pigtails swing when she walks');
  g.update(.05,0,3,1);assert.ok(g.arms[1].rotation.z>2,'her right arm is up when she waves');assert.ok(g.legs.length===2&&g.arms.length===2&&g.head);
  const b=createBalloon(T);assert.ok(b.seat&&b.seat.isGroup&&b.seat.parent&&b.seat.position.y>.2&&b.seat.position.y<1.2,'the balloon has a seat on its basket floor');}
 globalThis.document=globalDocument;}
console.log('Models: the pig (car-sized, pink to begin with, takes the paint, KIWI logos, trots, hops), the car\'s four hinges and taxi group, six hinged fire engine wheels, the girl (1.05 m, brown hair) and the balloon\'s seat: OK');

// On the duck, the voice and the texts say «anda», not «bilen» (24 November 2026): coming home, Ludvig, the small duck at the lake, KIWI, the soap bubbles
// and the hover car's announcement. On the car (and the other rides) it is «bilen» as before.
{const words=(g,re,what)=>{assert.match(g.spoken.at(-1),re,what);assert.doesNotMatch(g.spoken.at(-1),/\bbilen\b|\bBilen\b|KIWI-bil\b/,what+': not «bilen»');};
 store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:11,model:'duck'}));let g=await launch(()=>storage);
 g.test.home();words(g,/Vil du velge en ny farge på anda\?/,'home');assert.equal(g.element('toast').textContent,'🏠 Hjemme!');
 g.test.ludvig();words(g,/Nå løper Ludvig etter anda\./,'Ludvig');assert.match(g.element('toast').textContent,/Ludvig etter anda/);
 g.test.start();g.test.visit('lake');g.tick(6);g.test.honkKey();words(g,/Nå løper en liten and etter anda\./,'the small duck');assert.match(g.element('toast').textContent,/en liten and etter anda/);
 g.test.park();words(g,/låst opp en hemmelig KIWI-and!/,'KIWI');assert.match(g.element('toast').textContent,/Hemmelig KIWI-and låst opp/);g.test.park();words(g,/Nå kjører vi KIWI-anda\./,'KIWI again');
 store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:8,model:'duck'}));g=await launch(()=>storage);g.test.arrive();words(g,/Og nå blåser anda såpebobler!/,'the bubbles');assert.match(g.element('unlock').textContent,/Nå blåser anda såpebobler/);
 // the same on the car
 store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:11,model:'car'}));g=await launch(()=>storage);
 g.test.home();assert.match(g.spoken.at(-1),/ny farge på bilen\?/);g.test.ludvig();assert.match(g.spoken.at(-1),/Ludvig etter bilen\./);g.test.park();assert.match(g.spoken.at(-1),/hemmelig KIWI-bil!/);
 store.clear();store.set('sofiatur.fremgang',JSON.stringify({arrivals:8,model:'car'}));g=await launch(()=>storage);g.test.arrive();assert.match(g.spoken.at(-1),/Og nå blåser bilen såpebobler!/);
 // the start card: its words in <span class="ride-word"> follow the ride
 const html=fs.readFileSync('dist/index.html','utf8');assert.equal((html.match(/class="ride-word"/g)||[]).length,6,'six words on the start card follow the ride');assert.match(html,/Du velger veien\. <span class="ride-word" data-cap="1">Bilen<\/span> kjører selv\./);}
console.log('On the duck, the voice and the texts say «anda» (home, Ludvig, the small duck, KIWI, the bubbles); on the car «bilen»; the start card follows: OK');

// Friends in the house (25 November 2026): the duckling follows Ludvig too; whoever runs after the car comes in with Sofia (inside.enter's friends); with a
// friend in, every tap on the sofa is a jump, never bed, and a tap while they jump does nothing; the words are for all of them; at the table with Ludvig the
// meal's words are for both. (What they do in the house: verify-friends.mjs.)
{save({arrivals:13,model:'duck',duck:'on',behind:'duck',ludvig:'on',inside:'on'});let g=await launch(()=>storage,{random:()=>.99});
 g.test.visit('lake');g.test.honkKey();assert.equal(g.world.duckling,true,'the duckling found');g.element('menu').close=()=>{};g.element('restart').onclick();
 g.element('ludvig').onchange({target:{checked:true}});assert.equal(g.world.boy,true);assert.equal(g.world.duckRunner,false);assert.equal(g.world.duckling,true,'it follows Ludvig');
 assert.equal(g.element('duckling').checked,true);assert.equal(g.element('ducklingText').textContent,'🐥 Gul andunge følger Ludvig');
 g.element('duckling').onchange({target:{checked:false}});assert.equal(g.world.duckling,false);assert.equal(g.world.boy,true,'unticked: Ludvig runs alone');
 g.element('duckling').onchange({target:{checked:true}});assert.equal(g.test.behind(),'ludvig','ticking it keeps Ludvig');assert.equal(g.world.duckling,true);assert.equal(g.world.duckRunner,false);
 g.element('bubbles').onchange({target:{checked:true}});assert.equal(g.world.duckling,false,'with the bubbles nobody runs for it to follow');assert.equal(g.element('ducklingText').textContent,'🐥 Gul andunge følger anda');
 g.element('ludvig').onchange({target:{checked:true}});assert.equal(g.world.duckling,true,'back with Ludvig');g.test.visit('ludvig');assert.equal(g.world.duckling,true,'and after a visit to him');g.element('restart').onclick();
 assert.ok(!/duckling/i.test(store.get('sofiatur.fremgang')),'still never saved');
 // both in: the welcome says so, and the sofa is always for jumping
 g.element('goInside').onclick();let e=g.inside.enters.at(-1).o;assert.deepEqual({...e.friends},{ludvig:true,duckling:true},'Ludvig and the duckling come in');assert.equal(e.place,'home');
 assert.equal(g.spoken.at(-1),'Velkommen hjem igjen, Sofia! Ludvig og den lille gule anda ble med inn.');assert.equal(g.element('insideTip').textContent,'Ludvig og anda er med inn · trykk på sofaen, så hopper dere');
 g.tap({type:'bed'});assert.equal(g.inside.jumps,1);assert.equal(g.spoken.at(-1),'Hopp, hopp, hopp! Sofia, Ludvig og den lille gule anda hopper i senga!');assert.equal(g.element('insideName').textContent,'Sofia, Ludvig og anda hopper i senga!');
 g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.sleeps,0,'a tap while they jump: they jump on');assert.equal(g.inside.jumps,1);
 g.inside.on('down');assert.equal(g.spoken.at(-1),'Det var gøy! Trykk på sofaen igjen, så hopper dere en gang til.');g.inside.on('done');g.inside.jumping=false;
 assert.equal(g.element('insideTip').textContent,'Ludvig og anda er med inn · trykk på sofaen, så hopper dere');
 for(let i=0;i<5;i++){g.tick(20);g.tap({type:'bed'});g.inside.on('done');g.inside.jumping=false;}assert.equal(g.inside.jumps,6,'every tap a jump, though the dice say bed');assert.equal(g.inside.sleeps,0);
 // at the table with Ludvig, the words are for both
 for(const [step,line] of [['eat','Trykk, så tar Sofia en skje, og Ludvig hermer etter. Trykk på glasset, så drikker de.'],['full','Ferdig! Skålene er tomme. Nå er magen god og mett, både hos Sofia og Ludvig! Etter maten pusser vi tennene.'],
  ['ready','Klikk! Slangene er koblet til knappene på magen. Trykk på sekken for å starte pumpene.'],['pump','Pip! Pumpene går. Maten renner gjennom slangene og rett i magen. Trykk på Sofia, så danser hun, og Ludvig hermer etter!'],
  ['beep','Pip, pip, pip! Ferdig! Nå er magen god og mett, både hos Sofia og Ludvig. Etter maten pusser vi tennene.']]){g.inside.on('meal:'+step);assert.equal(g.spoken.at(-1),line);}
 g.tick(80);g.inside.on('meal:dance');assert.equal(g.spoken.at(-1),'Maten kommer likevel!');
 // Ludvig alone; the duckling alone; nobody
 g.element('goOut').onclick();g.element('duckling').onchange({target:{checked:false}});g.element('goInside').onclick();e=g.inside.enters.at(-1).o;assert.deepEqual({...e.friends},{ludvig:true,duckling:false});
 assert.equal(g.spoken.at(-1),'Velkommen hjem igjen, Sofia! Ludvig ble med inn.');g.tap({type:'bed'});assert.equal(g.spoken.at(-1),'Hopp, hopp, hopp! Sofia og Ludvig hopper i senga!');assert.equal(g.element('insideName').textContent,'Sofia og Ludvig hopper i senga!');
 g.element('goOut').onclick();g.element('duckRunner').onchange({target:{checked:true}});g.element('duckling').onchange({target:{checked:true}});g.element('goInside').onclick();e=g.inside.enters.at(-1).o;assert.deepEqual({...e.friends},{ludvig:false,duckling:true});
 assert.equal(g.spoken.at(-1),'Velkommen hjem igjen, Sofia! Den lille gule anda ble med inn.');g.tick(20);g.tap({type:'bed'});assert.equal(g.spoken.at(-1),'Hopp, hopp, hopp! Sofia og den lille gule anda hopper i senga!');g.inside.on('done');g.inside.jumping=false;
 g.inside.on('meal:eat');assert.equal(g.spoken.at(-1),'Trykk, så tar Sofia en skje! Trykk på glasset, så drikker hun.','without Ludvig the meal is hers alone');
 g.element('goOut').onclick();g.element('trail').onchange({target:{checked:true}});g.element('goInside').onclick();e=g.inside.enters.at(-1).o;assert.deepEqual({...e.friends},{ludvig:false,duckling:false},'nobody runs after the car: nobody comes in');
 assert.equal(g.spoken.at(-1),'Velkommen hjem igjen, Sofia!');assert.equal(g.element('insideTip').textContent,'Trykk på premiene, eller på sofaen når du er trøtt');g.tick(20);g.tap({type:'bed'});assert.equal(g.inside.sleeps,1,'alone, the sofa is bed again (the dice say so)');}
console.log('Friends: the duckling follows Ludvig too; Ludvig and the duckling come into the house when they run after the car, and then the sofa is always for jumping; the words are for all of them: OK');

// Eating at Ludvig's (25 November 2026): parked at Bøckmans veg 102, «🍽️ Spise hos Ludvig» opens his house (place 'ludvig', Ludvig always in, the duckling if it
// follows him); «Gå ut» goes back to the car where it was parked, with «Takk for maten» if they ate. In free driving the button shows by his place.
{save({arrivals:3,ludvig:'on',behind:'trail',inside:'on'});const g=await launch(()=>storage);g.element('menu').close=()=>{};
 assert.equal(g.element('visitLudvig').hidden,true,'not on the start screen');g.test.visit('kiwi');g.tick(5);assert.equal(g.element('visitLudvig').hidden,true,'not at KIWI');
 g.element('restart').onclick();g.test.visit('ludvig');g.tick(5);assert.equal(g.test.state(),'decision');assert.equal(g.element('visitLudvig').hidden,false,'parked at Ludvig\'s: the button');
 g.element('visitLudvig').onclick();assert.equal(g.test.state(),'inside');let e=g.inside.enters.at(-1).o;assert.equal(e.place,'ludvig');assert.deepEqual({...e.friends},{ludvig:true,duckling:false});
 assert.equal(g.element('insideName').textContent,'Hos Ludvig');assert.equal(g.element('insideHud').hidden,false);assert.equal(g.element('driveHud').hidden,true);assert.equal(g.element('worldArrows').hidden,true);assert.equal(g.element('visitLudvig').hidden,true);
 assert.equal(g.spoken.at(-1),'Velkommen inn til Ludvig! Trykk på bordet eller sekken, så spiser dere sammen.');
 g.tap({type:'bed'});assert.equal(g.spoken.at(-1),'Hopp, hopp, hopp! Sofia og Ludvig hopper i senga!','always jumping at his place');g.inside.on('done');g.inside.jumping=false;
 g.key('x');assert.equal(g.inside.refreshes.length,0,'no podium to step through at his place');
 g.inside.on('meal:full');g.tick(3);g.element('goOut').onclick();assert.equal(g.test.state(),'decision','back in the car, parked at Ludvig\'s');assert.equal(g.element('insideHud').hidden,true);assert.equal(g.element('driveHud').hidden,false);
 assert.equal(g.element('worldArrows').hidden,false,'with the arrows to drive on');assert.equal(g.spoken.at(-1),'Ha det, Ludvig! Takk for maten.');g.tick(5);assert.equal(g.element('visitLudvig').hidden,false);
 g.element('visitLudvig').onclick();g.element('goOut').onclick();assert.equal(g.spoken.at(-1),'Ha det, Ludvig!','without eating: just goodbye');
 g.element('visitLudvig').onclick();g.element('restart').onclick();assert.equal(g.test.state(),'intro','starting over from his house');assert.equal(g.element('visitLudvig').hidden,true);
 g.element('goInside').onclick();e=g.inside.enters.at(-1).o;assert.equal(e.place,'home','at home it is Sofia\'s house again');assert.deepEqual({...e.friends},{ludvig:true,duckling:false},'and Ludvig comes along, since the visit put him behind the car');g.element('goOut').onclick();
 // in free driving: by his place the button shows; inside, the car waits; out again, it drives on
 const [px,pz]=data.nodes['ludvig-parkering'];g.test.freeDrive(px,pz,0);g.tick(4);assert.equal(g.test.state(),'free');assert.equal(g.element('visitLudvig').hidden,false,'free driving by his place');
 g.element('visitLudvig').onclick();assert.equal(g.test.state(),'inside');assert.equal(g.element('freeControls').hidden,true);g.tick(10);g.element('goOut').onclick();assert.equal(g.test.state(),'free');assert.equal(g.element('freeControls').hidden,false);
 g.test.freeDrive(px+60,pz,0);g.tick(4);assert.equal(g.element('visitLudvig').hidden,true,'and not away from it');
 // with the duckling following Ludvig, it comes along to his place
 save({arrivals:13,model:'duck',duck:'on',behind:'duck',ludvig:'on'});const h=await launch(()=>storage);h.test.visit('lake');h.test.honkKey();h.test.visit('ludvig');h.tick(5);h.element('visitLudvig').onclick();
 assert.deepEqual({...h.inside.enters.at(-1).o.friends},{ludvig:true,duckling:true},'the duckling comes along to Ludvig\'s');}
console.log('Friends: parked at Ludvig\'s (or by his place in free driving) «Spise hos Ludvig» opens his house, always jumping there, and «Gå ut» goes back to the car: OK');

// Every line the game said in these tests has a clip in the new voice (dist/tts/voice/, made by node tts/make-voice.mjs): nothing said here
// would fall back to the iPad's own voice.
{const {sentences}=await import('./dist/tts/clips.mjs'),index=JSON.parse(fs.readFileSync('dist/tts/voice/talesyntese.json','utf8'));
 const missing=[...everySpoken].flatMap(t=>sentences(t)).filter(s=>!index.clips[s]);
 assert.deepEqual([...new Set(missing)],[],'said without a clip (run node tts/make-voice.mjs)');
 console.log(`Every one of the ${everySpoken.size} lines said in these tests has clips in the new voice: OK`);}
