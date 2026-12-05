// The NIO EL6 (5 December 2026): a secret. Driving the white NIO (the ET5 in white) 60 m in one trip, on a planned trip or in free driving,
// turns it into a big NIO EL6 SUV: it swells, sparkles and grows (world.morph), is saved, chosen on the start card, on the podium and in the hints.
// Also the model itself: the EL6's real size beside the ET5, the wheels on the ground, folding them for the hover car, and the morph in the real world.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.js';
import {roundaboutChoices} from './dist/roundabouts.js';
import {createDrivingLines} from './dist/driving-line.js';
import {createFreeDrive} from './dist/free-drive.js';
import {createMusic} from './dist/music.js';
const data=JSON.parse(fs.readFileSync('dist/map.json','utf8')),terrain=data.terrain;
const code=fs.readFileSync('dist/game.js','utf8').replace(/^import .*?;\n/gm,'');
function height(x,z){let a=Math.max(0,Math.min(terrain.nx-1.001,(x-terrain.x0)/40)),b=Math.max(0,Math.min(terrain.nz-1.001,(z-terrain.z0)/40)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,h=terrain.heights;return(h[j*terrain.nx+i]*(1-u)+h[j*terrain.nx+i+1]*u)*(1-v)+(h[(j+1)*terrain.nx+i]*(1-u)+h[(j+1)*terrain.nx+i+1]*u)*v;}
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
const KEY='sofiatur.fremgang',save=o=>store.set(KEY,JSON.stringify(o)),saved=()=>JSON.parse(store.get(KEY));
const WHITE='#eef0ef',BLACK='#14171c',GROW='Wow, se! Den hvite NIO-bilen vokser! Nå er den en stor NIO EL6! Du kan velge den på startskjermen.';
async function launch(){
 const els=new Map(),world={colour:null,model:null,hover:null,morphs:[],honks:0},tools=new Map(),spoken=[],inside={last:null,picks:[]};let callbacks=[],now=0;const canvasContext=new Proxy({},{get:()=>()=>{}});
 const element=id=>{if(!els.has(id)){const el={hidden:false,textContent:'',value:'',checked:false,style:{},children:[],attrs:{},classes:new Set(),classList:{add(c){el.classes.add(c)},remove(c){el.classes.delete(c)},toggle(c,on){on?el.classes.add(c):el.classes.delete(c);}},setAttribute(k,v){el.attrs[k]=v;},append(...v){el.children.push(...v)},replaceChildren(){el.children=[]},addEventListener(type,fn){el.listeners[type]=fn;},listeners:{},getContext:()=>canvasContext,focus(){},blur(){},close(){},showModal(){},closest:()=>null};els.set(id,el);}return els.get(id);};
 const listeners=new Map(),tts={cancel(){},speak:u=>spoken.push(u.text),getVoices:()=>[]};
 const env={T,roundaboutChoices,createDrivingLines,createFreeDrive,createMusic,console,performance:{now:()=>now},document:{getElementById:element,createElement:()=>element(Symbol()),body:element('body'),addEventListener(){},modelContext:{registerTool:t=>tools.set(t.name,t)}},window:{addEventListener:(type,fn)=>listeners.set(type,fn),speechSynthesis:tts},speechSynthesis:tts,SpeechSynthesisUtterance:function(text){this.text=text;},navigator:{},location:{search:''},
  createInside:()=>({enter:(items,o)=>inside.last={items,o},refresh:(items,o)=>inside.last={items,o},update(){},pick:()=>inside.picks.length?inside.picks.shift():null,get asleep(){return false},get jumping(){return false}}),setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:cb=>callbacks.push(cb),fetch:async()=>({ok:true,json:async()=>data}),
  createWorld:()=>({height,resetCamera(){},setTurnArrow(){},update(){},hop(){},cameraYaw:()=>0,setCarColour:c=>world.colour=c,setCarModel:m=>world.model=m,setHover:on=>world.hover=on,honk(){world.honks++;},morph:from=>world.morphs.push({from,model:world.model})})};
 Object.defineProperty(env,'localStorage',{get:()=>storage});
 const ctx=vm.createContext(env);
 const init=vm.runInContext(`(async()=>{${code}\n globalThis.test={freeDrive(x,z,v,yaw=0){if(state!=='free'){freeMode=true;start();}free.reset(x,z,yaw,v);},honkKey(){honk();},snap:()=>snapshot(),state:()=>state,whiteRun:()=>whiteRun,travelled:()=>travelled};})()`,ctx);
 for(let i=0;i<12;i++){await Promise.resolve();callbacks.splice(0).forEach(cb=>cb(now+=45));}await init;
 const read=()=>tools.get('read_drive_state').execute(),step=()=>callbacks.splice(0).forEach(cb=>cb(now+=45));
 // a trip from home (or on with the one under way), always taking the recommended road; until(): stop as soon as it is true
 function trip(until=()=>false){if(read().state==='intro')tools.get('start_drive').execute();for(let i=0;i<200000&&read().state!=='finished';i++){if(until())return;const s=read();if(s.state==='decision')tools.get('choose_road').execute({edgeId:s.choices.find(c=>c.recommended).id});step();}assert.equal(read().state,'finished');}
 const frames=n=>{for(let i=0;i<n;i++)step();};
 const swatch=hex=>element('carColours').children.find(b=>b.style.background===hex);
 return {element,test:env.test,world,spoken,inside,trip,read,frames,swatch,items:()=>inside.last.items};
}
const base={arrivals:13,kiwi:'on',ludvig:'on',duck:'on',ishall:'on',rema:'on',taxi:'on',inside:'on',hoverSeen:'off',hover:'on',pig:'on',spider:'on'};
// free driving starts on a long straight road, heading along it, where nothing stops the car for 150 m (tried with the game's own free driving)
const straight=(()=>{const segs=[];for(const r of data.roads)for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];segs.push({l:Math.hypot(b[0]-a[0],b[1]-a[1]),a,b});}segs.sort((p,q)=>q.l-p.l);
 const free=createFreeDrive(data,height);for(const s of segs){free.reset(s.a[0],s.a[1],Math.atan2(s.b[0]-s.a[0],-(s.b[1]-s.a[1])),10);let d=0;for(let i=0;i<400&&d<150;i++){const step=free.step(.045,{});if(!step)break;d+=step;}if(d>=150)return s;}})();
const freeAt=()=>{const {a,b}=straight;return [a[0],a[1],Math.atan2(b[0]-a[0],-(b[1]-a[1]))];};

// 1. A planned trip in the white NIO: after 60 m (not before) it grows into the EL6, the trip goes on to its end in the EL6.
{save({...base,colour:WHITE,model:'car',el6:'off'});let g=await launch();
 assert.equal(g.element('model-el6').hidden,true,'not on the start card before');assert.equal(g.element('rewardTeaser').textContent,'🔎 1 hemmelighet mangler fortsatt','the EL6 is the one missing');
 assert.equal(g.element('secretHint').textContent,'💡 Når bilen er hvit som snø og kjører en tur, kan den vokse seg stor.','and its hint is shown');
 g.trip(()=>g.test.travelled()>=40);assert.equal(saved().el6,'off','not after 40 m');assert.equal(g.world.morphs.length,0);assert.ok(g.test.whiteRun()>=40&&g.test.whiteRun()<60,'the metres are counted: '+g.test.whiteRun());
 g.trip(()=>saved().el6==='on');const at=g.test.travelled();assert.ok(at>=60&&at<62,'it grows at 60 m: '+at.toFixed(2));
 assert.deepEqual(g.world.morphs,[{from:'car',model:'car'}],'world.morph is played once, from the ET5, before the world gets the new model');
 assert.equal(g.world.model,'el6','then the ride is the EL6');assert.equal(g.world.colour,WHITE,'white');assert.equal(saved().model,'el6');assert.equal(saved().colour,WHITE);
 assert.equal(g.element('toast').textContent,'🚙 Hemmelighet! Den hvite NIO-bilen ble til en NIO EL6!');assert.equal(g.spoken.at(-1),GROW,'the voice says it');
 assert.equal(g.test.state(),'driving','the trip goes on');g.trip();assert.equal(g.read().state,'finished','to its end');assert.equal(g.world.morphs.length,1,'only once');assert.equal(g.world.model,'el6');
 g.element('again').onclick();assert.equal(g.element('model-el6').hidden,false,'on the start card');assert.ok(g.element('model-el6').classes.has('on'),'chosen');assert.equal(g.element('modelRow').hidden,false);
 assert.equal(g.element('rewardTeaser').hidden,true,'no secret is missing now');assert.equal(g.element('secretHint').hidden,true,'and no hint');
 // the horn: the world flashes the headlights, the voice says the car's word while the car's recording is not loaded
 const honks=g.world.honks;g.test.honkKey();assert.equal(g.world.honks,honks+1);assert.equal(g.spoken.at(-1),'Tut tut!');
 // the podium: last of 21
 g.element('goInside').onclick();const it=g.items();assert.equal(it.length,21);const el6=it.at(-1);assert.equal(el6.id,'el6');assert.equal(el6.unlocked,true);assert.equal(el6.title,'NIO EL6');assert.equal(el6.icon,'🚙');
 assert.equal(el6.text,'Du kjørte den hvite NIO-bilen, og den vokste og ble en stor NIO EL6.');assert.ok(it.every(i=>i.unlocked),'everything unlocked');g.element('goOut').onclick();
 // remembered after a reload; the buttons switch between the ET5 and the EL6, and the EL6 can be any colour
 g=await launch();assert.equal(g.world.model,'el6');assert.equal(g.world.colour,WHITE);assert.equal(g.test.snap().el6,'on');assert.equal(g.element('model-el6').hidden,false);
 g.element('model-car').onclick();assert.equal(g.world.model,'car');g.element('model-el6').onclick();assert.equal(g.world.model,'el6','the button picks it');assert.equal(g.world.colour,WHITE,'white when chosen');
 g.swatch('#c62828').onclick();assert.equal(g.world.colour,'#c62828','a red EL6');assert.equal(g.world.model,'el6');
 g.trip();assert.equal(g.world.morphs.length,0,'no morph on later trips');}
console.log('NIO EL6: the white NIO grows into it after 60 m of a trip, once; saved, on the start card, the podium, the horn: OK');

// 2. Not in another colour, not in another ride, not in the white taxi's... only the white NIO (the ET5) itself.
{for(const [colour,model,why] of [[BLACK,'car','the black NIO'],['#9a9186','car','the grey one (close to white, but not white)'],['rainbow','car','the rainbow NIO'],['kiwi','car','the KIWI car'],[WHITE,'taxi','a white taxi'],[WHITE,'trex','white paint on the T. rex'],[WHITE,'firetruck','a white fire truck']]){
  save({...base,colour,model,el6:'off'});const g=await launch();g.trip();assert.equal(saved().el6,'off',why+' does not grow');assert.equal(g.world.morphs.length,0,why);assert.equal(g.test.whiteRun(),0,why+': nothing counted');}}
console.log('NIO EL6: only the white NIO grows (not black, grey, rainbow, KIWI, taxi, T. rex or fire truck): OK');

// 3. Free driving: the same 60 m. Changing colour on the way starts the count again; so does a new trip.
{save({...base,colour:WHITE,model:'car',el6:'off'});const g=await launch();const [x,z,yaw]=freeAt();assert.ok(straight,'a free straight');
 g.test.freeDrive(x,z,10,yaw);assert.equal(g.test.state(),'free');let t0=g.test.travelled();
 for(let i=0;i<400&&g.test.travelled()-t0<35;i++)g.frames(1);assert.equal(saved().el6,'off');assert.ok(g.test.whiteRun()>=35,'counted in free driving: '+g.test.whiteRun());
 g.swatch(BLACK).onclick();g.frames(3);assert.equal(g.test.whiteRun(),0,'another colour: the count is gone');g.swatch(WHITE).onclick();
 t0=g.test.travelled();for(let i=0;i<400&&g.test.travelled()-t0<35;i++)g.frames(1);assert.equal(saved().el6,'off','35 + 35 m with a black stretch between is not 60 m');
 for(let i=0;i<400&&saved().el6!=='on';i++)g.frames(1);assert.equal(saved().el6,'on','60 m white in a row grows it');assert.ok(g.test.travelled()-t0>=60&&g.test.travelled()-t0<61,'at 60 m');
 assert.deepEqual(g.world.morphs.map(m=>m.from),['car']);assert.equal(g.world.model,'el6');assert.equal(g.test.state(),'free','free driving goes on in the EL6');assert.equal(g.spoken.at(-1),GROW);}
{save({...base,colour:WHITE,model:'car',el6:'off'});const g=await launch();g.trip(()=>g.test.travelled()>=45);assert.ok(g.test.whiteRun()>=45);
 g.element('driveMode').onchange({target:{value:'free'}});assert.equal(g.test.state(),'free','the menu: on to free driving');assert.equal(g.test.whiteRun(),0,'a new trip (here free driving) starts from 0');const [x,z,yaw]=freeAt();g.test.freeDrive(x,z,10,yaw);for(let i=0;i<40;i++)g.frames(1);assert.equal(saved().el6,'off');}
console.log('NIO EL6: free driving counts too; another colour or a new trip starts the 60 m again: OK');

// 4. The hint, the debug keys and an old save without el6.
{save({...base,colour:BLACK,model:'car'});let g=await launch();assert.equal(g.test.snap().el6,'off','an old save: locked');
 const hints=new Set();for(let i=0;i<4;i++){g=await launch();hints.add(g.element('secretHint').textContent);}assert.deepEqual([...hints],['💡 Når bilen er hvit som snø og kjører en tur, kan den vokse seg stor.'],'with only the EL6 missing, its hint every time');
 g.element('goInside').onclick();const locked=g.items().at(-1);assert.equal(locked.id,'el6');assert.equal(locked.unlocked,false);assert.match(locked.text,/^Hint: Hva skjer hvis NIO-bilen er hvit som snø når du kjører\?/);}
{const src=fs.readFileSync('dist/game.js','utf8');
 assert.ok(src.includes("el6:()=>unlockEl6(false)"),'X unlocks it (without the morph)');assert.ok(src.includes("if(id==='el6'){el6Unlocked=false;if(model==='el6')switchRide('car');}"),'Z locks it again and goes back to the ET5');
 assert.ok(src.includes("const travelledBefore=travelled;")&&src.includes("whiteDrive(travelled-travelledBefore);"),'animate() counts the metres of each frame');}
console.log('NIO EL6: its hint, X/Z, old saves: OK');

// 5. The model: an EL6's real size (4 854 × 1 995 × 1 703 mm, wheelbase 2 915 mm), clearly bigger than the ET5, the wheels on the ground,
// the wheels fold for the hover car, and it follows the paint it shares with the ET5.
globalThis.document={createElement:()=>({width:0,height:0,style:{},getContext:()=>new Proxy({},{get:(o,p)=>/Gradient$/.test(p)?()=>({addColorStop(){}}):()=>{}})})};
{const {createEL6,EL6_WHITE}=await import('./dist/el6-model.js');assert.equal(EL6_WHITE,WHITE,'the white is the game\'s white');
 const paint=new T.MeshStandardMaterial({color:'#123456'}),el6=createEL6(T,{paint});el6.group.updateMatrixWorld(true);
 const box=new T.Box3();el6.body.traverse(o=>{if(o.isMesh&&o.visible&&!o.isSprite)box.expandByObject(o);});const size=box.getSize(new T.Vector3());
 const shell=new T.Box3();el6.body.traverse(o=>{if(o.isMesh&&o.material===paint)shell.expandByObject(o);});const painted=shell.getSize(new T.Vector3());
 assert.ok(Math.abs(painted.z-4.854)<.02,'the painted body is 4.854 m long: '+painted.z.toFixed(3));assert.ok(size.z<4.95,'lamps and plates stand a few cm proud of it: '+size.z.toFixed(3));assert.ok(size.x>2.15&&size.x<2.24,'2.2 m wide over the mirrors: '+size.x.toFixed(3));assert.ok(box.max.y>1.69&&box.max.y<1.8,'1.70 m tall, a little more on the LiDAR: '+box.max.y.toFixed(3));
 assert.equal(el6.wheels.length,4);const zs=el6.hinges.map(h=>h.position.z).sort((a,b)=>a-b);assert.ok(Math.abs(zs[3]-zs[0]-2.915)<.01,'wheelbase 2.915 m');
 for(const w of el6.wheels){const b=new T.Box3().setFromObject(w);assert.ok(Math.abs(b.min.y)<.02,'a tyre on the ground: '+b.min.y.toFixed(3));assert.ok(b.max.y>.74&&b.max.y<.8,'20-inch wheels: '+b.max.y.toFixed(3));}
 const x0=el6.hinges.map(h=>Math.abs(h.position.x));el6.hover(1,0);assert.ok(el6.hinges.every((h,i)=>Math.abs(Math.abs(h.rotation.z)-Math.PI/2)<.01&&Math.abs(h.position.x)>x0[i]),'hovering: the wheels fold out flat');
 assert.ok(el6.glow.visible,'and the glow is under it');el6.hover(0,0);assert.ok(el6.hinges.every(h=>Math.abs(h.rotation.z)<1e-9),'and back');
 el6.update(.016,0,0,new T.Color('#ff0000'));assert.equal('#'+paint.color.getHexString(),'#123456','the shared paint is the world\'s to set, not the EL6\'s');
 const own=createEL6(T);own.update(.016,0,0,new T.Color(WHITE));assert.equal('#'+own.paint.color.getHexString(),WHITE,'with its own paint (the podium), update colours it');
 let ok=true;el6.group.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position){const a=o.geometry.attributes.position.array;for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i])){ok=false;break;}}});assert.ok(ok,'no NaN in the geometry');
 let tris=0;el6.group.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;});assert.ok(tris<60000,'a light model: '+Math.round(tris)+' triangles');
 console.log(`NIO EL6 model: ${painted.z.toFixed(2)} × ${size.x.toFixed(2)} × ${box.max.y.toFixed(2)} m, ${Math.round(tris)} triangles, wheels on the ground, folding for the hover car: OK`);}

// 6. The morph in the real world: the ET5 swells for 0.6 s, then the EL6 takes its place in a burst of sparkles, grows to its size, and all is back to normal at 1.7 s.
{const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:(k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}),set:(t,k,v)=>{t[k]=v;return true;}});
 const canvas=()=>({width:0,height:0,style:{},getContext:k=>k==='2d'?ctx:null,addEventListener(){},clientWidth:1280,clientHeight:800});
 globalThis.document={createElement:canvas};globalThis.window={addEventListener(){}};globalThis.devicePixelRatio=2;
 const {createWorld}=await import('./dist/world.js');const world=createWorld(canvas(),data);world.renderer.render=()=>{};
 const car=world.car,el6=car.getObjectByName('NIO EL6'),et5=car.children[0],sparks=world.scene.getObjectByName('Gnister');assert.ok(el6&&sparks,'the EL6 hangs on the car, the sparkles in the scene');
 const pos=new T.Vector3(900,230,120),tan=new T.Vector3(1,0,0);let time=0;const frame=dt=>{time+=dt;world.update(dt,pos,tan,8,'follow',false,time,tan);};
 world.setCarColour(WHITE);world.setCarModel('car');frame(1/30);assert.ok(et5.visible&&!el6.visible);
 world.morph('car');world.setCarModel('el6');frame(1/30);assert.ok(et5.visible&&!el6.visible,'at first the ET5 still shows');assert.ok(sparks.visible,'the sparkles');
 for(let t=0;t<.5;t+=1/30)frame(1/30);assert.ok(car.scale.y>1.12,'and swells, taller: '+car.scale.y.toFixed(2));assert.ok(et5.visible&&!el6.visible);
 frame(.12);assert.ok(!et5.visible&&el6.visible,'then the EL6 takes its place');assert.ok(car.scale.x<1,'small at first: '+car.scale.x.toFixed(2));
 let peak=0;for(let t=0;t<.8;t+=1/30){frame(1/30);peak=Math.max(peak,car.scale.x);}assert.ok(peak>1.02,'growing a little past its size: '+peak.toFixed(3));
 for(let t=0;t<.5;t+=1/30)frame(1/30);assert.equal(car.scale.x,1);assert.equal(car.scale.y,1);assert.equal(sparks.visible,false,'the sparkles are gone');assert.ok(!et5.visible&&el6.visible,'the EL6 stays');
 world.setHover(true);for(let i=0;i<90;i++)frame(1/30);const hinge=el6.children.find(o=>o.isGroup&&Math.abs(o.rotation.z)>1.4);assert.ok(hinge,'the hover car: the EL6\'s wheels fold');
 console.log('NIO EL6 morph in the world: the ET5 swells, the EL6 pops in with sparkles and settles at its size: OK');}
console.log('verify-el6: all checks passed');
