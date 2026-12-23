import {createFreeDrive} from './free-drive.js';
import {createWorld,T} from './world.js';
import {roundaboutChoices} from './roundabouts.js';
import {createDrivingLines} from './driving-line.js';
import {createMusic} from './music.js';
import {createInside} from './inside.js';
import {createToothGame} from './teeth.js';
import {FOODS,BITES,PUMP} from './meal.js';
import {DISHES,FOOD_CART,cleanFood,foodSlot,orderFood,eatFood,foodCount,clearFloor,foodChoices,dishById} from './food.js';
import {createVoice,spoken} from './voice.js';
const $=id=>document.getElementById(id);
let world,data,state='loading',sound=true,current,previous=null,active=null,distance=0,speed=0,travelled=0,turns=0,heading=new T.Vector3(0,0,1),position=new T.Vector3(),choices=[],best=null,totalInitial=0,maxKmh=200,camMode='follow',lastTime=performance.now(),time=0,mapClock=0,leavingHome=false,lastEdge=null,lines=null;
let roundaboutUndo=null,freeMode=false,free=null,carHeight,showDeadEnds=false,choicesStale=false,musicOn=true,queue=[],preview=null,picked=null,pickedUntil=-9,aheadShown=false,planKey='';
let arrivals=0,carColour='#14171c',behind='trail',ludvigUnlocked=false,duckUnlocked=false,model='car',newReward=null,homeAt=0; // behind: what follows the car, 'trail' (the rainbow trail), 'ludvig', 'duck' (a running duck) or 'none'
let ducklingOn=false,ducklingFound=false; // the duckling of the double duck (7 October 2026): an easter egg for this visit to the game only, never saved (see ducklingHeard); found: honked for this visit, on: wanted behind the small duck (or Ludvig)
// The duckling follows a friend that runs after the car: the small duck, or Ludvig (25 November 2026, so it can come into the house with him).
const ducklingFollows=()=>ducklingOn&&duckUnlocked&&(behind==='duck'||behind==='ludvig'&&ludvigUnlocked);
let ishallVisited=false,remaVisited=false,taxiSeen=false,pigUnlocked=false,beenInside=false,hoverSeen=false,hoverOn=true,spiderUnlocked=false; // the new unlocks (5 October 2026): places visited, the taxi and the hover car announced, the pig found, Sofia been inside, the hover mode on or off
const roundaboutKmh=45; // speed round the circle and into it
// The car speeds up by ACCEL, brakes ahead of a slower stretch (a turn, a junction where it must stop) by DECEL, and by BRAKE at most when a new plan needs it at once.
// Strong, like a toy car (30 September 2026; 7, 4.5 and 8 before), so it reaches 200 km/h on the longest stretches of the trip again; turns keep their gentle arcs (driving-line.js A_LAT).
const ACCEL=20,DECEL=12,BRAKE=16,STOP=2.4;
// Junctions where every road is offered, also with blindveier off: the Palermo traffic lights (left, straight on, right).
const everyRoadAt=new Set(['91783986']);
let chooseAhead=false; // Menu option: arrows for the next junction while driving, to queue up to two roads. Off by default.
const music=createMusic();
// The Norwegian voice (voice.js, 26 November 2026): Piper «talesyntese», read in advance at the model's own pitch, the same as in the space game. Until it is ready,
// when "Stemme" in the menu is set to «iPadens egen stemme», and whenever it fails, the iPad's (or the browser's) own voice reads (sayDevice). On from the start.
let voiceOn=true;
const voice=typeof createVoice==='function'?createVoice({on:()=>sound&&voiceOn,switchOn:()=>voiceOn,duck:on=>music.duck(on),fallback:t=>sayDevice(t),onChange:()=>voiceNote()}):null;
function voiceNote(){const el=$('voiceNote');if(el)el.textContent=voice?voice.note(voiceOn):'';}
function hush(){voice?.stop();sayNow=null;window.speechSynthesis?.cancel?.();} // stops whichever voice is speaking
const keys=new Set(),touch=new Set(),heldPointers=new Map(),cameraHeading=new T.Vector3();
function clearInputs(){keys.clear();touch.clear();heldPointers.clear();for(const id of ['freeLeft','freeRight','freeBrake','freeDrift'])$(id).classList.remove('held');}
function freeInput(){return {left:keys.has('ArrowLeft')||keys.has('KeyA')||touch.has('left'),right:keys.has('ArrowRight')||keys.has('KeyD')||touch.has('right'),brake:keys.has('ArrowDown')||keys.has('KeyS')||touch.has('brake'),drift:keys.has('Space')||touch.has('drift')};}
function startFree(){tripBar(null);state='free';freeAt=data.start;freeHint=null;active=null;choices=[];queue=[];preview=null;roundaboutUndo=null;clearInputs();free.reset(position.x,position.z,Math.atan2(heading.x,-heading.z));ui.welcome.hidden=true;ui.drive.hidden=false;ui.finish.hidden=true;clearWorldChoices();document.body.classList.remove('choosing');$('freeControls').hidden=false;$('undoRoundabout').hidden=true;$('street').textContent='Frikjøring';updateHud();}
function recoverFree(){if(state!=='free')return;clearInputs();free.recover();position.set(free.car.x,free.altitude,free.car.z);speed=0;heading.set(Math.sin(free.car.yaw),0,-Math.cos(free.car.yaw));world.resetCamera();}

let adjacency=new Map(),incoming=new Map(),distances=new Map(),optimal=new Map(),openRoads=new Set();
const ui={welcome:$('welcome'),decision:$('decision'),drive:$('driveHud'),finish:$('finish')};
let sayNow; // the utterance being spoken: only its end/error may un-duck the music (11 November 2026; a cancelled one used to fire late and un-duck while the next sentence played)
const fx=n=>{if(sound)music.effect?.(n);};
// Writes a text only when it is another one (22 December 2026): the drive screen is refreshed six times a second, and each write made the browser lay the page out again.
function write(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text;}
// The arrows are drawn, not typed (22 December 2026): the characters ↑ ← → ↶ sat unevenly in their buttons and looked different on every device. Left and right are the
// same arrow turned by the style sheet.
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5V4.5M5 11.2l7-7 7 7"/></svg>',UTURN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 20V10.2a5.6 5.6 0 0 0-11.2 0V15M2.3 11.4l4 4.1 4-4.1"/></svg>';
// The stars Sofia has swept up on this trip (road-stars.js, 22 December 2026): a chip counts them, and each plays the next note of a rising tune (music.js star0-7).
let starCount=0,starRun=0,starAt=-9;
function showStars(){write('starCount',String(starCount));$('stars').hidden=!starCount;$('stars').setAttribute('aria-label',starCount+(starCount===1?' stjerne':' stjerner')+' på turen');}
function starTaken(){starRun=time-starAt<2.6?starRun+1:0;starAt=time;starCount++;fx('star'+starRun%8);if(starCount%10===0)fx('sparkle');showStars();const chip=$('stars');chip.getAnimations?.().forEach(a=>a.cancel());
 if(!calm())chip.animate?.([{transform:'scale(1)'},{transform:`scale(${starCount%10?1.16:1.42})`},{transform:'scale(1)'}],{duration:starCount%10?260:520,easing:'ease-out'});}
const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
function say(text){if(!sound)return;if(voice){sayNow=null;window.speechSynthesis?.cancel?.();if(voice.speak(text))return;}sayDevice(text);}
function sayDevice(text){if(!sound||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const s=sayNow=new SpeechSynthesisUtterance(typeof spoken==='function'?spoken(text):text);s.lang='nb-NO';s.rate=.88;s.pitch=1.1;const v=speechSynthesis.getVoices().find(x=>/^nb|^no/.test(x.lang));if(v)s.voice=v;s.onstart=()=>music.duck(true);s.onend=s.onerror=()=>{if(sayNow===s)music.duck(false);};speechSynthesis.speak(s);}catch{}}
let toastTimer;function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3100);}
function point(n){const p=data.nodes[n];return new T.Vector3(p[0],carHeight(...p),p[1]);}
// The car follows the drawn road's smoothed centre line (world.roadLine: samples 2 m apart, level and bends as drawn); without it, sample the road every 2 m between map nodes.
function roadPoints(path){if(world.roadLine)return world.roadLine(path);const pts=[];for(const n of path){const [x,z]=data.nodes[n],last=pts.at(-1);if(last){const len=Math.hypot(x-last[0],z-last[1]);if(len<.05)continue;const steps=Math.ceil(len/2);for(let k=1;k<steps;k++){const px=last[0]+(x-last[0])*k/steps,pz=last[1]+(z-last[1])*k/steps;pts.push([px,pz,carHeight(px,pz)]);}}pts.push([x,z,carHeight(x,z)]);}return pts;}
// The car's line: right-hand lane, an arc through every junction, and a speed limit from its curvature (dist/driving-line.js).
// A line runs from the stop line before one junction to the stop line before the next; lines(a,b) is the line of road b driven after road a (null after a standing start).
const drivingLines=()=>lines||(lines=createDrivingLines({data,roadLine:roadPoints,carHeight:(x,z)=>carHeight(x,z),surfaceTop:world.surfaceTop||null,adjacency,centred:n=>n===data.goal||n===data.start||parkingPlaces.has(n)}));
// The road the car arrived on. Tests and undo put the car on a node without it, then the road from the previous node that most closely ends in the heading.
function incomingEdge(){if(lastEdge&&lastEdge.to===current)return lastEdge;if(previous==null)return null;let best=null,bestDot=-2;for(const x of adjacency.get(previous)||[]){if(x.to!==current)continue;const d=endDirection(x,false),dot=d.x*heading.x+d.z*heading.z;if(dot>bestDot){bestDot=dot;best=x;}}return best;}
function endDirection(e,start=true){const p=e.path.map(n=>data.nodes[n]),i=start?e.stub||0:p.length-2;const a=p[i],b=p[i+1];return new T.Vector3(b[0]-a[0],0,b[1]-a[1]).normalize();}
function routeFrom(n){const route=[];const visited=new Set();while(n!==data.goal&&!visited.has(n)){visited.add(n);const e=optimal.get(n);if(!e)break;route.push(e);n=e.to;}return route;}
function computeRoutes(){const reverse=incoming;for(const e of data.edges){if(!adjacency.has(e.from))adjacency.set(e.from,[]);adjacency.get(e.from).push(e);if(!reverse.has(e.to))reverse.set(e.to,[]);reverse.get(e.to).push(e);}distances.set(data.goal,0);const todo=[data.goal];while(todo.length){todo.sort((a,b)=>distances.get(b)-distances.get(a));const n=todo.pop(),d=distances.get(n);for(const e of reverse.get(n)||[]){const nd=d+(e.cost||e.length);if(nd<(distances.get(e.from)??Infinity)){distances.set(e.from,nd);optimal.set(e.from,e);if(!todo.includes(e.from))todo.push(e.from);}}}}
function reset(){starCount=0;starAt=-9;showStars();world.refillStars?.();if(brushing)stopBrushing(true);clearInputs();tripBar(null);homeAt=0;$('freeControls').hidden=true;roundaboutUndo=null;queue=[];preview=null;picked=null;$('undoRoundabout').hidden=true;maxKmh=200;current=data.start;previous=null;lastEdge=null;active=null;distance=0;speed=0;travelled=0;turns=0;state='intro';position.copy(point(current));heading.copy(endDirection(optimal.get(current)));totalInitial=routeFrom(current).reduce((n,e)=>n+e.length,0);ui.welcome.hidden=false;ui.drive.hidden=true;ui.decision.hidden=true;ui.finish.hidden=true;document.body.classList.remove('choosing');document.body.classList.remove('arrived');world.resetCamera();clearWorldChoices();world.setTurnArrow(null);$('remaining').textContent='Herlofsons veg → Skjermvegen';newReward=null;place='home';visit=null;company={ludvig:false,duckling:false};$('visitLudvig').hidden=true;$('insideHud').hidden=true;sleepHud(false);$('goInside').hidden=false;hintTurn++;showRewards();}
// The ride this trip may unlock is built as the trip sets off, so the arrival itself does not stutter (world.js prepareRide, 22 December 2026).
function prepareReward(){const next=MODELS.find(m=>MODEL_AT[m]===arrivals+1)||(hoverReady()&&hoverSeen&&!spiderUnlocked?'spider':null);if(next)world.prepareRide?.(next);}
function start(){if(state!=='intro')return;prepareReward();$('goInside').hidden=true;$('hornHome').hidden=true;lakeVisit=false;if(sound&&musicOn)music.play();if(sound&&arrivals>=HORN_AT)music.preloadHorns?.();if(freeMode){startFree();return;}tripBar(0);ui.welcome.hidden=true;ui.drive.hidden=false;state='decision';const rexCarries=model==='trex'&&arrivals>=MODEL_AT.trex&&ludvigUnlocked&&behind==='ludvig'; // the easter egg (world.js)
 if(rexCarries)toast('🦖 Oi! T-rexen har tatt Ludvig i munnen!');say('Hei Sofia! Nå kjører vi til barnehagen. Ved hvert kryss velger du vei med en pil.'+(rexCarries?' Oi! T-rexen har tatt Ludvig i munnen!':''));leavingHome=true;showDecision();}
// A roundabout exit's arrow shows where its road goes, seen from the circle (roundaboutLabels); without that, where its
// road leaves the circle, seen from the car as it comes in. An exit that leads back to the junction the car came from
// is a U-turn, however the roads meet (at Stavset, Byåsveien's lanes part before the circle).
function roundaboutDirection(e,h){const d=endDirection(e.segments.find(s=>!s.roundabout)),angle=e.turn??Math.atan2(h.x*d.z-h.z*d.x,T.MathUtils.clamp(h.x*d.x+h.z*d.z,-1,1)),deg=Math.abs(angle)*180/Math.PI;
 const label=e.label||(deg>150||e.uTurn?'Snu':deg<55?'Rett frem':angle>0?'Høyre':'Venstre');return {label,symbol:{Høyre:'↱','Rett frem':'↑',Venstre:'↰',Snu:'↶'}[label],angle};}
function directionInfo(e,h=heading){if(e.roundaboutPlan)return roundaboutDirection(e,h);const dir=endDirection(e);const dot=T.MathUtils.clamp(h.x*dir.x+h.z*dir.z,-1,1);const cross=h.x*dir.z-h.z*dir.x;const angle=Math.atan2(cross,dot);if(e.label)return {label:e.label,symbol:e.label==='Høyre'?'↱':'↰',angle};if(Math.abs(angle)>2.5)return {label:'Snu',symbol:'↶',angle};if(angle>.42)return {label:'Høyre',symbol:'↱',angle};if(angle<-.42)return {label:'Venstre',symbol:'↰',angle};return {label:'Rett frem',symbol:'↑',angle};}
// The name on an arrow: "Hjem" for the road into home's parking place (it is the end of Herlofsons veg, 3 October 2026), "Innkjøring" for a local road.
function choiceName(e){return e.to===data.start?'Hjem':e.name==='Lokalvei'?'Innkjøring':e.name;}
// A little picture on an arrow whose road ends at a place she knows (22 December 2026), for someone who cannot read the street's name yet. The secrets are not given away: nothing on the road to Ludvig.
const PLACE_ICONS={'kiwi-parkering':'🛒','rema-parkering':'🛒','bunnpris-parkering':'🛒','ishall-parkering':'🏒'};
function placeBadge(e){const to=e.to;return to===data.goal?'⭐':to===data.start?'🏠':to===data.lakeside?'🌊':PLACE_ICONS[to]||'';}
function clearWorldChoices(){planKey='';aheadShown=false;worldLayout=null;const wrap=$('worldArrows');wrap.replaceChildren();wrap.hidden=true;$('turnHint').hidden=true;}
function renderWorldChoices(list=choices,h=heading,pick=e=>choose(e.id,true),ahead=false){
 const wrap=$('worldArrows');wrap.replaceChildren();const groups=new Map();
 for(const e of list){const info=directionInfo(e,h),key=info.label==='Rett frem'?'straight':info.label==='Venstre'?'left':info.label==='Høyre'?'right':'reverse';if(!groups.has(key))groups.set(key,[]);groups.get(key).push({e,info});}
 // Arrows ahead sit higher while the car drives on.
 const centre=ahead?52:66,ry=ahead?14:18;
 const positions=ahead?{straight:[50,38],left:[27,52],right:[73,52],reverse:[50,62]}:{straight:[50,48],left:[27,66],right:[73,66],reverse:[50,76]};
 // On each side the gentlest turn sits highest, as its road runs furthest ahead, and the sharpest lowest.
 const layout=[];for(const [key,items] of groups){if(key==='left'||key==='right')items.sort((a,b)=>Math.abs(a.info.angle)-Math.abs(b.info.angle));items.forEach(({e,info},i)=>{
  const b=document.createElement('button');b.type='button';b.className=`world-choice ${key}${e.roundaboutPlan?' roundabout-choice':''}${ahead?' ahead':''}`;
  const x=positions[key][0]+(key==='straight'||key==='reverse'?(i-(items.length-1)/2)*19:0),y=positions[key][1]+(key==='left'||key==='right'?(i-(items.length-1)/2)*17:0);
  b.setAttribute('aria-label',`${e.roundaboutPlan?e.exitNumber+'. avkjørsel, ':''}${info.label}: ${choiceName(e)}`);
  const g=document.createElement('span');g.className='choice-glyph';g.innerHTML=key==='reverse'?UTURN:ARROW;
  const n=document.createElement('span');n.className='choice-name';n.textContent=choiceName(e);b.append(g,n);
  if(e.roundaboutPlan){const badge=document.createElement('span');badge.className='exit-number';badge.textContent=e.exitNumber;b.append(badge);}
  const goes=placeBadge(e);if(goes){const icon=document.createElement('span');icon.className='choice-place';icon.textContent=goes;icon.setAttribute('aria-hidden','true');b.append(icon);}
  b.onclick=()=>pick(e);wrap.append(b);layout.push({b,g,id:e.id,r:Math.hypot((x-50)/23,(y-centre)/ry),a:Math.atan2((x-50)/23,(centre-y)/ry)});
 });}
 worldLayout={centre,ry,items:layout};layoutWorldChoices();wrap.hidden=false;$('turnHint').textContent=list.some(e=>e.roundaboutPlan)?'Rundkjøring · velg avkjørsel':'Trykk på en pil for å velge vei';$('turnHint').hidden=false;
}
// The arrows turn with the camera (3 October 2026): with the camera turned round the car (a swipe), each arrow moves round the middle by as much
// and its glyph turns with it, so it points where its road is on the screen; with the camera behind the car they sit as before.
let worldLayout=null,layoutYaw=0,decisionAt=0,nudged=false;
// Nobody has chosen for a while: the arrow towards the kindergarten waves a little (22 December 2026). Only a nudge; every road is as good to take.
const NUDGE_AFTER=9;function nudge(){if(nudged||state!=='decision'||!worldLayout||!best||time-decisionAt<NUDGE_AFTER)return;nudged=true;worldLayout.items.find(i=>i.id===best.id)?.b.classList.add('nudge');}

function layoutWorldChoices(){if(!worldLayout)return;const yaw=world?.cameraYaw?.()||0;layoutYaw=yaw;const {centre,ry,items}=worldLayout;
 for(const {b,g,r,a} of items){b.style.left=(50+r*Math.sin(a+yaw)*23)+'%';b.style.top=(centre-r*Math.cos(a+yaw)*ry)+'%';g.style.transform=Math.abs(yaw)>.02?`rotate(${yaw.toFixed(3)}rad)`:'';}}
function ringNodes(n){const ring=new Set();while(n!==undefined&&!ring.has(n)){ring.add(n);n=(adjacency.get(n)||[]).find(e=>e.roundabout)?.to;}return ring;}
// Blindvei: a road from which neither the kindergarten nor home can be reached without driving back through the junction or turning around.
function computeOpenRoads(){
 const target=n=>n===data.goal||n===data.start||parkingPlaces.has(n); // car parks at KIWI, the ice rink, Rema 1000 Stavset and Bunnpris, and Lianvannet, are places to go, not blindveier
 const leadsOn=e=>{if(e.roundabout)return true;const seen=(adjacency.get(e.from)||[]).some(x=>x.roundabout)?ringNodes(e.from):new Set([e.from]);if(seen.has(e.to))return false;seen.add(e.to);const todo=[e.to];while(todo.length){const n=todo.pop();if(target(n))return true;for(const x of adjacency.get(n)||[])if(!seen.has(x.to)){seen.add(x.to);todo.push(x.to);}}return false;};
 const through=data.edges.filter(leadsOn),before=new Map();
 for(const x of through){const h=endDirection(x,false);for(const y of adjacency.get(x.to)||[])if(y.to!==x.from&&directionInfo(y,h).label!=='Snu'){if(!before.has(y))before.set(y,[]);before.get(y).push(x);}}
 const todo=through.filter(e=>target(e.to));todo.forEach(e=>openRoads.add(e));
 while(todo.length)for(const x of before.get(todo.pop())||[])if(!openRoads.has(x)){openRoads.add(x);todo.push(x);}
}
function roadChoices(node,prev,h){
 const outgoing=(adjacency.get(node)||[]).filter(e=>distances.has(e.to));let list,top;
 if(outgoing.some(e=>e.roundabout)){
  list=roundaboutChoices(node,prev,adjacency,distances);roundaboutLabels(list,node,prev,h);
  top=list.reduce((a,e)=>!a||e.cost+distances.get(e.to)<a.cost+distances.get(a.to)?e:a,null);
  if(!showDeadEnds)list=list.filter(e=>e===top||openRoads.has(e.segments.find(s=>!s.roundabout)));
 }else{
  top=optimal.get(node);
  const open=showDeadEnds||everyRoadAt.has(node)?outgoing:outgoing.filter(e=>e===top||openRoads.has(e));
  straightest(outgoing.filter(e=>e.to!==prev),h);
  let nonback=open.filter(e=>e.to!==prev&&directionInfo(e,h).label!=='Snu');
  if(!nonback.length)nonback=open;
  const seen=new Set();list=nonback.filter(e=>{if(seen.has(e.to))return false;seen.add(e.to);return true;}).sort((a,b)=>directionInfo(a,h).angle-directionInfo(b,h).angle);
  if(top&&!list.some(e=>e.id===top.id)&&outgoing.some(e=>e.id===top.id))list.push(top);
 }
 return {list,top};
}
// Where a roundabout's roads go, as a driver sees them from the circle: the bearing from the circle's centre to the road
// in, 35 m before the circle, and to each exit road, 35 m after it. Opposite the road in (within 45°) is straight on, a
// quarter turn round the circle right, three quarters left; only the exit back to the road in is Snu, a sharp turn onto
// another road is right or left. Measured on the map, so the car's heading as it reaches the circle does not matter:
// lanes at splitter islands curve in, which used to turn every arrow a little (coming down Munkvollvegen into the
// roundabout on Byåsveien by Midelfarts veg, Byåsveien straight ahead read as a right turn and Midelfarts veg, to the
// left, as straight on).
// Of two exits within 45°, only the straighter is straight on.
// The centre of a ring: the least-squares circle through its nodes. Their centroid is pulled off by up to half a metre where the arms hang on some of them.
function circleCentre(p){const n=p.length,mx=p.reduce((s,q)=>s+q[0],0)/n,mz=p.reduce((s,q)=>s+q[1],0)/n;let uu=0,uv=0,vv=0,uuu=0,vvv=0,uvv=0,vuu=0;for(const q of p){const u=q[0]-mx,v=q[1]-mz;uu+=u*u;uv+=u*v;vv+=v*v;uuu+=u**3;vvv+=v**3;uvv+=u*v*v;vuu+=v*u*u;}
 const det=uu*vv-uv*uv;if(Math.abs(det)<1e-9)return [mx,mz];return [mx+(.5*(uuu+uvv)*vv-.5*(vvv+vuu)*uv)/det,mz+(.5*(vvv+vuu)*uu-.5*(uuu+uvv)*uv)/det];}
function roundaboutLabels(list,node,prev,h){
 const entry=(adjacency.get(prev)||[]).find(e=>e.to===node&&!e.roundabout),ring=ringNodes(node);if(!entry){straightest(list,h);return;}
 const c=circleCentre([...ring].map(n=>data.nodes[n]));
 const a=alongRoad(entry,35,true,ring),inX=c[0]-a[0],inZ=c[1]-a[1];
 for(const e of list){const x=alongRoad(e.segments.find(s=>!s.roundabout),35,false,ring),dx=x[0]-c[0],dz=x[1]-c[1];e.turn=Math.atan2(inX*dz-inZ*dx,inX*dx+inZ*dz);
  e.label=e.uTurn?'Snu':Math.abs(e.turn)<Math.PI/4?'Rett frem':e.turn>0?'Høyre':'Venstre';}
 for(const e of list.filter(e=>e.label==='Rett frem').sort((a,b)=>Math.abs(a.turn)-Math.abs(b.turn)).slice(1))e.label=e.turn>0?'Høyre':'Venstre';
}
// The point `metres` along a road from the start of edge e (back: from its end, backwards), carrying on the straightest
// way at junctions and never into the circle `ring`; the road's end if it ends sooner.
function alongRoad(e,metres,back,ring){
 let edge=e,left=metres,last=data.nodes[back?e.to:e.from];const seen=new Set();
 while(edge&&!seen.has(edge)){seen.add(edge);const p=(back?[...edge.path].reverse():edge.path).map(n=>data.nodes[n]);
  for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(l>=left){const t=left/l;return [p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t];}left-=l;}
  last=p[p.length-1];const a=p[p.length-2],end=back?edge.from:edge.to,dx=last[0]-a[0],dz=last[1]-a[1];
  const next=((back?incoming:adjacency).get(end)||[]).filter(x=>!x.roundabout&&!ring.has(back?x.from:x.to)&&(back?x.from:x.to)!==(back?edge.to:edge.from));
  edge=next.map(x=>{const q=(back?[...x.path].reverse():x.path).map(n=>data.nodes[n]),vx=q[1][0]-q[0][0],vz=q[1][1]-q[0][1];return {x,c:(vx*dx+vz*dz)/(Math.hypot(vx,vz)||1)};}).sort((a,b)=>b.c-a.c)[0]?.x;}
 return last;
}
// Two roads that both read as straight on cannot both be: only the straighter one is, the other bends to its own side.
// At the Munkvoll roundabout, coming up Byåsveien, Bøckmans veg (47° right) is the right turn and Byåsveien (36° left) straight on.
// Counted over every road at the junction, blindveier included, so the arrows do not change with that setting.
function straightest(list,h){for(const e of list)delete e.label;const straight=list.map(e=>({e,i:directionInfo(e,h)})).filter(x=>x.i.label==='Rett frem').sort((a,b)=>Math.abs(a.i.angle)-Math.abs(b.i.angle));
 for(const {e,i} of straight.slice(1))e.label=i.angle>0?'Høyre':'Venstre';}
// With one road left (e.g. right, when straight ahead is a blindvei) the car drives on by itself.
function autoRoad(list,prev,h){return list.length===1&&prev&&directionInfo(list[0],h).label!=='Snu'?list[0]:null;}
// Look past the line of road e: junctions taken automatically or by a queued choice are driven through without stopping
// (with blindveier on, automatic junctions still slow the car to a crawl; parking places and the goal always stop it).
// Returns the lines driven on after e, the speed the car may have where each of them ends (STOP: it must stop or crawl;
// Infinity: it drives on) and the first junction still waiting for a choice, with its distance from the end of e.
function lookAhead(e,line){
 const items=[{e,line}],floors=[];let node=e.to,prev=e.arrivalFrom??e.from,h=line.tangent(line.len,new T.Vector3()),from=e,planned=0,ahead=0,junction=null;
 for(let step=0;step<40&&ahead<3000;step++){
  if(node===data.goal){floors.push(STOP);break;}
  const {list,top}=roadChoices(node,prev,h);let next=parkingPlaces.has(node)?null:autoRoad(list,prev,h);
  if(next)floors.push(showDeadEnds?STOP:Infinity);
  else if(queue[planned]?.node===node&&(next=list.find(c=>c.id===queue[planned].id))){planned++;floors.push(Infinity);}
  else{floors.push(STOP);junction={node,prev,h,list,top,ahead,key:node+':'+list.map(c=>c.id)};break;}
  const nl=drivingLines().line(from,next);items.push({e:next,line:nl});
  ahead+=nl.len;node=next.to;prev=next.arrivalFrom??next.from;h=nl.tangent(nl.len,new T.Vector3());from=next;
 }
 while(floors.length<items.length)floors.push(Infinity);
 return {items,floors,junction};
}
// Where a roundabout plan's line passes its exit node: the car keeps to roundaboutKmh until 4 m after it.
function ringStation(e,line){if(line.ring!==undefined)return line.ring;let ring=0;if(e.roundaboutPlan){const [ex,ez]=data.nodes[e.segments.find(s=>!s.roundabout).from];let nearest=Infinity;for(let i=0;i<line.n;i++){const d=(line.x[i]-ex)**2+(line.z[i]-ez)**2;if(d<nearest){nearest=d;ring=line.s[i];}}}return line.ring=ring;}
// Speed limits along the lines ahead, worked backwards from where the car must slow: the curvature limit of every stretch, the circle speed of a roundabout, and braking at DECEL to reach each limit in time.
function planAhead(){if(!active)return;const {items,floors,junction}=lookAhead(active.e,active.line),limits=[];
 for(let k=items.length-1;k>=0;k--){const {e,line}=items[k],endLimit=Math.min(floors[k],k+1<items.length?limits[k+1][0]:Infinity),ring=e.roundaboutPlan?ringStation(e,line)+4:0;
  limits[k]=drivingLines().profile(line,endLimit,DECEL,e.roundaboutPlan?s=>s<ring?roundaboutKmh/3.6:Infinity:null);}
 active.limits=limits[0];active.hold=floors[0]<=STOP;preview=junction;renderPlan();}
// While driving: a picked arrow lights up briefly, then arrows for the next open junction appear once it is within 250 m.
// Queued roads show in the hint and as the floating cue over the car.
function renderPlan(){
 if(state!=='driving')return;
 const confirming=!!picked&&time<pickedUntil,show=chooseAhead&&!confirming&&!!preview&&!!active&&active.len-distance+preview.ahead<=250&&queue.length<2;
 // Rebuild only when something visible changes, so a tap is not lost while passing automatic junctions.
 const key=`${confirming}|${show?preview.key:''}|${queue.map(q=>q.id)}`;if(key===planKey)return;
 const next=queue[0];world.setTurnArrow(next?{symbol:next.symbol,label:next.label}:null);
 if(confirming){renderWorldChoices([picked.e],picked.h,()=>{},true);$('worldArrows').children[0]?.classList.add('picked');}
 else if(show)renderWorldChoices(preview.list,preview.h,queueChoice,true);else clearWorldChoices();
 planKey=key;aheadShown=show;
 const planned=queue.map(q=>`${q.glyph} ${q.name}`).join(' · så ');
 $('turnHint').textContent=planned?`Neste: ${planned}`:show&&preview.list.some(e=>e.roundaboutPlan)?'Neste rundkjøring · velg avkjørsel':'Velg neste vei';$('turnHint').hidden=!planned&&!show;
}
// Tapping an arrow before the junction queues it, at most two junctions ahead. Roundabout plans are rebuilt while
// driving, so the tapped road is matched by id.
function queueChoice(tapped){
 const e=aheadShown&&tapped&&preview.list.find(c=>c.id===tapped.id);if(state!=='driving'||!e||queue.length>=2)return false;
 const info=directionInfo(e,preview.h),glyph={Venstre:'←',Høyre:'→','Rett frem':'↑',Snu:'↶'}[info.label];
 queue.push({node:preview.node,id:e.id,name:choiceName(e),label:e.roundaboutPlan?`Avkjørsel ${e.exitNumber}`:info.label,symbol:e.roundaboutPlan?String(e.exitNumber):info.symbol,glyph:e.roundaboutPlan?`${e.exitNumber}.`:glyph});
 picked={e,h:preview.h};pickedUntil=time+.8;fx('tap');say(e.roundaboutPlan?`Så tar vi avkjørsel ${e.exitNumber}.`:{Venstre:'Så svinger vi til venstre!',Høyre:'Så svinger vi til høyre!','Rett frem':'Så kjører vi rett frem!',Snu:'Så snur vi!'}[info.label]);
 planAhead();return true;
}
function showDecision(){
 if(current===data.goal){finish();return;}
 choicesStale=false;({list:choices,top:best}=roadChoices(current,previous,heading));
 // Leaving the parking place there is only one road: the start button already said go, so no arrow is shown for it.
 const next=parkingPlaces.has(current)&&!leavingHome?null:autoRoad(choices,previous,heading)||(leavingHome&&choices.length===1?choices[0]:null);leavingHome=false;if(next){choose(next.id,false);return;}
 const planned=queue[0]?.node===current?choices.find(e=>e.id===queue[0].id):null;if(planned){queue.shift();choose(planned.id,true,true);return;}
 queue=[];preview=null;world.setTurnArrow(null);
 state='decision';speed=0;decisionAt=time;nudged=false;ui.decision.hidden=true;document.body.classList.add('choosing');
 clearWorldChoices();renderWorldChoices();updateHud();
}
function choose(edgeId,manual=true,planned=false){if(state!=='decision')return false;const e=(manual?choices:[...choices,...(adjacency.get(current)||[])]).find(e=>e.id===Number(edgeId));if(!e)return false;if(manual&&!choices.some(x=>x.id===e.id))return false;
 if(manual&&e.roundaboutPlan){roundaboutUndo={current,previous,lastEdge,position:position.clone(),heading:heading.clone(),travelled,turns};$('undoRoundabout').hidden=false;}
 const line=drivingLines().line(incomingEdge(),e);if(line.n<2)return false;const info=directionInfo(e);active={e,line,len:line.len,limits:null,hold:true};distance=0;state='driving';ui.decision.hidden=true;document.body.classList.remove('choosing');$('street').textContent=e.name==='Lokalvei'?'Innkjøringen':e.name;
 if(manual){turns++;if(!planned){picked={e,h:heading.clone()};pickedUntil=time+.8;fx('tap');say(e.roundaboutPlan?`Vi tar avkjørsel ${e.exitNumber}.`:(info.label==='Snu'?'Vi snur!':info.label+'. Da kjører vi!'));}}
 planAhead();return true;
}
function undoRoundabout(){
 if(!roundaboutUndo)return;
 const saved=roundaboutUndo;roundaboutUndo=null;$('undoRoundabout').hidden=true;
 queue=[];preview=null;current=saved.current;previous=saved.previous;lastEdge=saved.lastEdge;position.copy(saved.position);heading.copy(saved.heading);travelled=saved.travelled;turns=saved.turns;
 active=null;distance=0;speed=0;state='decision';world.resetCamera();$('street').textContent='Rundkjøring';showDecision();say('Prøv en annen avkjørsel!');
}
$('undoRoundabout').onclick=undoRoundabout;
function arrive(){if(!active)return;previous=active.e.arrivalFrom??active.e.from;current=active.e.to;if(current===kiwiParking)parkAtKiwi();if(current===ishallParking)parkAtIshall();if(current===remaParking)parkAtRema();if(current===bunnprisParking)parkAtBunnpris();if(current===ludvigParking)parkAtLudvig();if(current===data.start)parkAtHome();if(current===data.lakeside)parkAtLake();active.line.at(active.len,position);active.line.tangent(active.len,heading);lastEdge=active.e;if(active.hold)speed=0;active=null;state='decision';showDecision();}
// One sticker per trip reward on the finish card (11 November 2026): earned ones show the emoji, this trip's gets 'new', the rest stay empty dots so the surprise is kept secret.
function fillStickers(){const row=$('stickers');if(!row)return;const items=podiumItems().slice(0,13);row.replaceChildren();row.append(...items.map(it=>{const b=document.createElement('span');b.className='sticker'+(it.unlocked?it.id===newReward?' new':'':' locked');b.textContent=it.unlocked?it.icon:'';return b;}));row.setAttribute('aria-label',`${items.filter(i=>i.unlocked).length} av 13 overraskelser fra turene`);row.hidden=false;}
function finish(){state='finished';tripBar(1);$('freeControls').hidden=true;roundaboutUndo=null;queue=[];preview=null;$('undoRoundabout').hidden=true;clearWorldChoices();world.setTurnArrow(null);speed=0;ui.decision.hidden=true;ui.finish.hidden=false;document.body.classList.remove('choosing');document.body.classList.add('arrived');guardTap($('again'),900);$('finishStars').hidden=!starCount;write('finishStarCount',String(starCount));$('finishStars').setAttribute('aria-label',starCount+' stjerner på turen');fx('fanfare');world.hop?.();setTimeout(()=>{if(state==='finished')world.hop?.();},1050);$('remaining').textContent='Fremme!';$('speed').textContent='0';$('slope').textContent='Fremme!'; // the HUD is not refreshed once arrived (11 November 2026), so it must not keep the last speed
 $('finishSummary').textContent=`${(travelled/1000).toLocaleString('nb-NO',{maximumFractionDigits:1})} km gjennom nabolaget · ${freeMode?'frikjøring':turns+' veivalg'}`;
 const spiderNow=hoverReady()&&hoverSeen&&!spiderUnlocked; // decided before this arrival (11 November 2026): the spider needs the hover car already unlocked and announced, so an arrival that unlocks the hover car itself (newUnlocks below) leaves the spider for the next one
 arrivals++;newReward=['colour','cat','trail','horn','dog','duck','rocket','unicorn','bubbles','firetruck','rainbow','balloon','trex'][arrivals-1]||null;if(newReward==='trail')behind='trail';if(newReward==='bubbles')behind='bubbles';if(newReward==='rainbow')carColour='rainbow';if(MODEL_AT[newReward])switchRide(newReward);saveProgress();if(newReward&&newReward!=='colour')applyRewards();fillStickers();
 const B=rideWord(); // «bilen», or «anda» on the duck
 let reward={colour:[`🎨 Ny overraskelse! Nå kan du velge farge på ${B}. Fargene finner du på startskjermen.`,`Velg farge på ${B} 🎨`,` Nå kan du velge farge på ${B}!`],trail:[`🌈 Ny overraskelse! ${capital(B)} har fått et regnbuespor. Du kan slå det av og på på startskjermen.`,'Prøv regnbuesporet 🌈',` Og nå har ${B} fått et regnbuespor!`],
  rainbow:['🌈 Ny overraskelse! Du har fått en regnbuebil som skifter farge. Du finner den blant fargene på startskjermen.','Se regnbuebilen 🌈',' Nå har du fått en regnbuebil som skifter farge!'],
  cat:['🐱 Ny overraskelse! Nå kan du kjøre som en katt som løper. Du kan bytte mellom bil og katt på startskjermen.','Møt katten 🐱',' Og nå kan du løpe som en katt!'],
  dog:['🐶 Ny overraskelse! Nå kan du løpe som en hund. Du velger hva du kjører som på startskjermen.','Møt hunden 🐶',' Og nå kan du løpe som en hund!'],
  duck:['🦆 Ny overraskelse! Nå kan du vralte som en and. Du velger hva du kjører som på startskjermen.','Møt anda 🦆',' Og nå kan du vralte som en and!'],
  rocket:['🚀 Ny overraskelse! Nå kan du fly som en rakett. Du velger hva du kjører som på startskjermen.','Prøv raketten 🚀',' Og nå kan du fly som en rakett!'],
  unicorn:['🦄 Ny overraskelse! Nå kan du galoppere som en enhjørning med regnbuemanke. Du velger hva du kjører som på startskjermen.','Møt enhjørningen 🦄',' Og nå kan du være en enhjørning!'],
  bubbles:[`🫧 Ny overraskelse! Nå blåser ${B} såpebobler. Du slår dem av og på på startskjermen.`,'Se såpeboblene 🫧',` Og nå blåser ${B} såpebobler!`],
  firetruck:['🚒 Ny overraskelse! Nå kan du kjøre brannbil med blålys. Velger du en annen farge på startskjermen, får brannbilen den fargen og andre farger på lysene.','Kjør brannbilen 🚒',' Og nå kan du kjøre brannbil!'],
  horn:['📯 Ny overraskelse! Nå kan du tute! Trykk på tuteknappen mens du kjører.','Prøv å tute 📯',' Og nå kan du tute!'],
  balloon:['🎈 Ny overraskelse! Nå kan du fly i luftballong. Du velger hva du kjører som på startskjermen.','Fly luftballongen 🎈',' Og nå kan du fly luftballong!'],
  trex:['🦖 Den største overraskelsen! Nå kan du være en T-rex. Du har funnet alle overraskelsene fra turene!','Bli en T-rex 🦖',' Og nå kan du være en T-rex! RAAAWR! Du har funnet alle overraskelsene fra turene!']}[newReward];
 // What the trip adds to the others (5 October 2026): the kindergarten can be the last of the five places for the taxi, and the last unlock of all for the hover car.
 const x=newUnlocks(),news=[x.taxi&&['🚕 Ny overraskelse! Du har besøkt alle stedene. Nå kan du kjøre taxi! Du velger hva du kjører som på startskjermen.','🚕 Og nå kan du kjøre taxi!','Kjør taxien 🚕'],x.hover&&['⚡ Den aller siste overraskelsen! Bilene kan sveve med hjulene under seg. Du slår det av og på på startskjermen.','⚡ Og bilene kan sveve!','Prøv svevebilen ⚡'],spiderNow&&['🕷️ Den aller siste overraskelsen! En stor, snill edderkopp har kommet til barnehagen, og du kan ri på den! Du velger den på startskjermen.','🕷️ Og nå kan du ri på en edderkopp!','Ri på edderkoppen 🕷️']].filter(Boolean);
 if(spiderNow){unlockSpider();setTimeout(()=>{if(state==='finished')world.honk?.();},1700);} // the spider says hello: it rears up and waves its front legs just after the fanfare (spider.js)
 if(news.length){if(reward)reward=[reward[0]+' '+news.map(n=>n[1]).join(' '),reward[1],reward[2]];else{reward=[news.map(n=>n[0]).join(' '),news[0][2],''];newReward=x.taxi?'taxi':x.hover?'hover':'spider';}}
 $('unlock').hidden=!reward;if(reward)$('unlock').textContent=reward[0];$('again').textContent=reward?reward[1]:'Kjør en gang til';
 say('Hurra Sofia! Du fant barnehagen! Så flink du er!'+(reward?reward[2]:'')+x.say+(spiderNow?' Og se! En stor, snill edderkopp! Nå kan du ri på den!':''));} // no fx('reward') for the spider: the fanfare of this arrival is already playing, a second sound would sit on top of it
function remaining(){let rem=0;if(active){rem=active.len-distance;for(const e of routeFrom(active.e.to))rem+=e.length;}else for(const e of routeFrom(current))rem+=e.length;return rem;}
let tripMax=0;function tripBar(f){const t=$('tripTrack');if(!t)return;t.hidden=f===null;if(f===null||f===0)tripMax=0;if(f!==null){tripMax=Math.max(tripMax,f);$('tripFill').style.width=Math.round(100*tripMax)+'%';}} // progress track in the header pill (11 November 2026): null hides it (start screen, free driving); f is 0..1, and the marker never steps back (remaining() can grow by a few tens of metres when the route is re-planned, e.g. at roundabouts)
function updateHud(){const rem=remaining();if(!freeMode&&(state==='decision'||state==='driving'))tripBar(Math.max(0,Math.min(1,1-rem/Math.max(1,totalInitial))));write('remaining',freeMode?'Frikjøring · automatisk gass':rem>1000?`${(rem/1000).toLocaleString('nb-NO',{maximumFractionDigits:1})} km igjen`:`${Math.round(rem/10)*10} m igjen`);write('speed',String(Math.round(speed*3.6)));const horizontal=Math.max(.01,Math.hypot(heading.x,heading.z));let slope=Math.round(100*heading.y/horizontal);if(world?.rawHeight){const hx=heading.x/horizontal,hz=heading.z/horizontal;const ahead=world.rawHeight(position.x+hx*2,position.z+hz*2),behind=world.rawHeight(position.x-hx*2,position.z-hz*2);slope=Math.round(100*(ahead-behind)/4);} write('slope',(state==='free'&&free.car.drifting?'Drifter!':state==='decision'?'Vi velger vei':Math.abs(slope)<2?'Langs veien':slope>0?'↗ Oppoverbakke':'↘ Nedoverbakke').replace(/^[↗↘]/,'$&\uFE0E'));const realAltitude=world?.rawHeight?world.rawHeight(position.x,position.z):position.y;write('altitude',`${Math.round(realAltitude)} moh.${Math.abs(slope)>=2?' · '+Math.abs(slope)+' %':''}`);} // \uFE0E: iOS otherwise draws ↗ and ↘ as blue emoji squares
// The game never pauses. The settings menu is a modal box over the running game; changes to the road choices apply when it closes.
function openMenu(){voiceNote();$('menu').showModal();}
$('closeMenu').onclick=()=>$('menu').close();
// Keep Safari's viewport fixed without interfering with one-finger scrolling, camera drags or pointer-based driving controls.
const noPageZoom={capture:true,passive:false};
for(const t of ['gesturestart','gesturechange','gestureend'])document.addEventListener(t,e=>{if(e.cancelable)e.preventDefault();},noPageZoom);
for(const t of ['touchstart','touchmove'])document.addEventListener(t,e=>{if(e.touches?.length>1&&e.cancelable)e.preventDefault();},noPageZoom);
// Keep the viewport declaration intact even if Safari reports a zoom from a browser gesture.
{const vv=window.visualViewport,meta=document.querySelector?.('meta[name="viewport"]');let flip=false;
 if(vv&&meta)vv.addEventListener('resize',()=>{if(vv.scale>1.01){flip=!flip;meta.setAttribute('content',`width=device-width, initial-scale=1, maximum-scale=${flip?'1.0':'1'}, user-scalable=no, viewport-fit=cover`);}});}

// A tap outside the menu (on its backdrop) closes it (3 October 2026): the press and the release both outside the dialog's box, so dragging out of a
// list in it does not.
{const menu=$('menu'),outside=e=>{const r=menu.getBoundingClientRect?.();return e.target===menu&&!!r&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};let downOutside=false;
 menu.addEventListener('pointerdown',e=>{downOutside=outside(e);});menu.addEventListener('click',e=>{if(downOutside&&outside(e))menu.close();downOutside=false;});}
$('menu').addEventListener('close',()=>{disarm();if(choicesStale&&state==='decision')showDecision();});// Fullscreen (the Fullscreen API, with Safari's webkit names): the button shows where the browser allows it (not on an
// iPhone) and turns into "exit fullscreen" while the game fills the screen; the world follows the resize by itself.
const fsElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
function toggleFullscreen(){const root=document.documentElement;try{if(fsElement())(document.exitFullscreen||document.webkitExitFullscreen).call(document);else (root.requestFullscreen||root.webkitRequestFullscreen).call(root,{navigationUI:'hide'})?.catch?.(()=>{});}catch{}}
function showFullscreen(){const on=!!fsElement(),b=$('fullscreen');b.classList.toggle('on',on);b.setAttribute('aria-label',on?'Avslutt fullskjerm':'Fullskjerm');b.title=on?'Avslutt fullskjerm':'Fullskjerm';}
$('fullscreen').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);$('fullscreen').onclick=toggleFullscreen;
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,showFullscreen);
$('settings').onclick=openMenu;$('sound').onclick=()=>{sound=!sound;$('sound').classList.toggle('active',!sound);$('sound').setAttribute('aria-label',sound?'Slå av lyden':'Slå på lyden');if(!sound)hush();if(sound&&musicOn)music.play();else music.stop();if(sound)say('Hei Sofia!');};
// Music and blindvei choices are remembered on this device (browser storage may be unavailable, e.g. in private mode).
function saveSettings(){try{localStorage.setItem('sofiatur.innstillinger',JSON.stringify({v:3,music:musicOn?'on':'off',deadEnds:showDeadEnds?'on':'off',ahead:chooseAhead?'on':'off',voice:voiceOn?'on':'off',voiceV:3}));}catch{}}
try{const saved=JSON.parse(localStorage.getItem('sofiatur.innstillinger'))||{};musicOn=saved.music!=='off';showDeadEnds=saved.v===3&&saved.deadEnds==='on';chooseAhead=saved.ahead==='on';voiceOn=saved.voiceV!==3||saved.voice!=='off';}catch{} // blindveier are off unless chosen on since 11 October 2026 (v:3); older saved values do not count; the voice is on for everyone once with the new voice «ingrid» (voiceV:2, 25 November 2026) and once more with Piper «talesyntese» (voiceV:3, 26 November 2026), whatever was saved before
$('music').value=musicOn?'on':'off';$('deadEnds').value=showDeadEnds?'on':'off';$('chooseAhead').value=chooseAhead?'on':'off';$('voice').value=voiceOn?'on':'off';voice?.start();voiceNote();
// Rewards: after the first trip to the kindergarten Sofia can pick the car's colour on the start screen, after the second
// the car can be a running cat, after the third it gets a rainbow trail, after the fourth the horn, after the fifth, sixth and seventh
// it can be a dog, a duck or a rocket (rides.js); then a unicorn, soap bubbles, a fire engine, the rainbow colour, a hot-air balloon and last a T. rex (trips 8 to 13). Visiting Ludvig at Bøckmans veg 102 lets him run after
// the car instead of the trail (since 2 October 2026). Trips and
// choices are remembered on this device.
// What the car can be, and after how many trips to the kindergarten (3 October 2026: the dog, the duck and the rocket after the fifth, sixth and seventh).
const MODELS=['car','cat','dog','duck','rocket','unicorn','firetruck','balloon','trex','taxi','pig','spider'],MODEL_AT={car:0,cat:2,dog:5,duck:6,rocket:7,unicorn:8,firetruck:10,balloon:12,trex:13};
// Trips 8 to 13 (3 October 2026): the unicorn, soap bubbles behind the car (ninth), the fire engine, the rainbow car (eleventh), the hot-air balloon and last the T. rex.
const BUBBLES_AT=9,HORN_AT=4,RAINBOW_AT=11,LAST_REWARD=13; // the horn and the rainbow car swapped places on 11 October 2026 (before: the rainbow car at 4, the horn at 11)
const carColours=[['Svart','#14171c'],['Rød','#c62828'],['Rosa','#ec6aa8'],['Lilla','#7b4cc2'],['Blå','#1f63c6'],['Turkis','#17a2a0'],['Grønn','#3b9a43'],['Gul','#f3c531'],['Oransje','#f07b22'],['Hvit','#eef0ef'],['Grå','#9a9186'],['Brun','#80694e']];const CAT_BROWN='#80694e'; // brown (22 December 2026) is the tabby cat's own colour (CAT_TABBY in cat-model.js)
// A secret: parking at KIWI Dalgård unlocks a KIWI-green car with the shop's logo on the doors (colour 'kiwi').
const kiwiParking='kiwi-parkering';let kiwiUnlocked=false;
// Dalgårdvegen ends at Dalgård ishall and the sports grounds; the car park beside the hall is a place to drive to.
const ishallParking='ishall-parkering';
// Rema 1000 at Stavset senter, at the far end of the detour down Odd Husbys veg, and Bunnpris Ugla on the way there.
const remaParking='rema-parkering',bunnprisParking='bunnpris-parkering',ludvigParking='ludvig-parkering';
// The car stops at a parking place and waits for a choice, even where a road leads on (Bunnpris has two ways in).
const parkingPlaces=new Set([kiwiParking,ishallParking,remaParking,bunnprisParking,ludvigParking]);
// Rewards by trips to the kindergarten (the order since 30 September 2026): 1 the colour picker, 2 the running cat, 3 the rainbow trail, 4 the horn, 11 the rainbow car
// that changes colour (colour 'rainbow'); the horn and the rainbow car swapped places on 11 October 2026.
// A colour saved from the old colour wheel becomes the nearest of the twelve.
function nearestColour(hex){const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),c=rgb(hex.toLowerCase());let best=carColours[0][1],d=Infinity;for(const [,h] of carColours){const q=rgb(h),e=(q[0]-c[0])**2+(q[1]-c[1])**2+(q[2]-c[2])**2;if(e<d){d=e;best=h;}}return best;}
// Unlocks that follow from others (5 October 2026), computed from what is saved so the debug keys (X, Z) stay consistent: the taxi once KIWI, Ludvig, Dalgård
// ishall, Rema 1000 and the kindergarten are all visited, the hover car once everything else on the podium (inside.js) is unlocked, and the pig, found inside the house.
const taxiReady=()=>arrivals>=1&&kiwiUnlocked&&ludvigUnlocked&&ishallVisited&&remaVisited;
const hoverReady=()=>arrivals>=LAST_REWARD&&kiwiUnlocked&&ludvigUnlocked&&duckUnlocked&&taxiReady()&&pigUnlocked;
// The secrets (6 October 2026) are what is found by exploring, not by trips: the KIWI car, Ludvig, the running duck, the taxi, the pig and the hover car (the podium's last six, inside.js).
// Once all 13 trips are made, the start card says how many are still missing.
// Each has a hint for the start card (7 October 2026): a riddle about where or who, never what to do. The card shows one of the missing at a time and moves on to the next
// each time Sofia comes home (hintTurn, counted at the start of reset(), so a redraw of the card keeps the hint).
const SECRETS=[[()=>kiwiUnlocked,'En hemmelig bil gjemmer seg hos en grønn butikk i nabolaget.'],[()=>ludvigUnlocked,'En venn bor like ved barnehagen, litt bortgjemt. Han savner deg!'],
 [()=>duckUnlocked,'Ved et vann bor en kjempestor and. Den liker å høre fra en av sine egne.'],[taxiReady,'Taxien kommer til dem som har vært på mange andre steder enn barnehagen.'],
 [()=>pigUnlocked,'Noe rosa gjemmer seg inne i huset ditt. Se etter en krøllete hale!'],[hoverReady,'Noe fra fremtiden venter helt til slutt.'],[()=>spiderUnlocked,'Når bilen kan sveve, venter en venn med åtte bein ved barnehagen.']];
const missingSecrets=()=>SECRETS.filter(([found])=>!found());let hintTurn=-1;
function rideOK(m){return m==='taxi'?taxiReady():m==='pig'?pigUnlocked:m==='spider'?spiderUnlocked:arrivals>=(MODEL_AT[m]||0);}
function snapshot(){return {arrivals,colour:carColour,trail:behind==='trail'?'on':'off',behind,kiwi:kiwiUnlocked?'on':'off',ludvig:ludvigUnlocked?'on':'off',duck:duckUnlocked?'on':'off',model,ishall:ishallVisited?'on':'off',rema:remaVisited?'on':'off',taxi:taxiSeen?'on':'off',pig:pigUnlocked?'on':'off',inside:beenInside?'on':'off',hoverSeen:hoverSeen?'on':'off',hover:hoverOn?'on':'off',spider:spiderUnlocked?'on':'off',tabby:'on'};}
function saveProgress(){try{localStorage.setItem('sofiatur.fremgang',JSON.stringify(snapshot()));}catch{}}
// Sets the progress from a saved one (what snapshot() gives): anything missing or wrong is as in a new game. Used when the game starts and by RE-ward (and so by the rollback).
function applySaved(saved){saved=saved&&typeof saved==='object'?saved:{};ducklingOn=ducklingFound=false;carColour='#14171c';arrivals=Math.max(0,Math.floor(Number(saved.arrivals))||0);kiwiUnlocked=saved.kiwi==='on';if(/^#[0-9a-f]{6}$/i.test(saved.colour))carColour=nearestColour(saved.colour);else if(saved.colour==='kiwi'&&kiwiUnlocked||saved.colour==='rainbow'&&arrivals>=RAINBOW_AT)carColour=saved.colour;ludvigUnlocked=saved.ludvig==='on';duckUnlocked=saved.duck==='on';ishallVisited=saved.ishall==='on';remaVisited=saved.rema==='on';taxiSeen=saved.taxi==='on';pigUnlocked=saved.pig==='on';beenInside=saved.inside==='on';hoverSeen=saved.hoverSeen==='on';hoverOn=saved.hover!=='off';spiderUnlocked=saved.spider==='on';behind=['trail','ludvig','duck','bubbles','none'].includes(saved.behind)?saved.behind:saved.trail==='off'?'none':'trail';if(behind==='ludvig'&&!ludvigUnlocked||behind==='duck'&&!duckUnlocked||behind==='bubbles'&&arrivals<BUBBLES_AT)behind='trail';model=MODELS.includes(saved.model)&&rideOK(saved.model)?saved.model:'car';if(model==='cat'&&carColour==='#14171c'&&!saved.tabby)carColour=CAT_BROWN;} // black was the cat's own colour until 22 December 2026
try{applySaved(JSON.parse(localStorage.getItem('sofiatur.fremgang')));}catch{}
const swatches=carColours.map(([name,hex])=>{const b=document.createElement('button');b.type='button';b.className='swatch';b.title=name;b.setAttribute('aria-label',name);b.style.background=hex;b.onclick=()=>pickColour(hex);return b;});
const kiwiSwatch=document.createElement('button');kiwiSwatch.type='button';kiwiSwatch.className='swatch kiwi';kiwiSwatch.title='KIWI';kiwiSwatch.setAttribute('aria-label','Hemmelig KIWI-bil');kiwiSwatch.textContent='K';kiwiSwatch.onclick=()=>pickColour('kiwi');
const rainbowSwatch=document.createElement('button');rainbowSwatch.type='button';rainbowSwatch.className='swatch rainbow';rainbowSwatch.title='Regnbue';rainbowSwatch.setAttribute('aria-label','Regnbuebil som skifter farge');rainbowSwatch.onclick=()=>pickColour('rainbow');
// The twelve colours (the grey was added on 11 October 2026 for the duck, the brown on 22 December 2026 for the cat), then the rainbow and KIWI (the free colour wheel was taken out on 3 October 2026, the user's wish).
$('carColours').append(...swatches,rainbowSwatch,kiwiSwatch);
function pickColour(hex){fx('pick');carColour=hex.toLowerCase();saveProgress();applyRewards();showRewards();}
function applyRewards(){if(!world)return;const kiwi=carColour==='kiwi'&&kiwiUnlocked,ride=rideOK(model)?model:'car';
 world.setCarColour?.(kiwi?'#5fae36':arrivals>=1&&carColour!=='kiwi'?carColour:ride==='pig'?PIG_PINK:'#14171c'); // a pig found before the first trip (no colour picker yet) is pink
 world.setCarSkin?.(kiwi?'kiwi':null);world.setTrail?.(arrivals>=3&&behind==='trail');world.setBoy?.(ludvigUnlocked&&behind==='ludvig');world.setDuckRunner?.(duckUnlocked&&behind==='duck');world.setDuckling?.(ducklingFollows());world.setBubbles?.(arrivals>=BUBBLES_AT&&behind==='bubbles');$('horn').hidden=arrivals<HORN_AT;world.setCarModel?.(ride);world.setHover?.(hoverReady()&&hoverOn);world.setBalloonGirl?.(beenInside);}
// Before the first trip to the kindergarten, a KIWI unlock shows only black and the KIWI car.
function showRewards(){rideWords();$('rewards').hidden=arrivals<1&&!kiwiUnlocked&&!ludvigUnlocked&&!duckUnlocked&&!pigUnlocked;$('trailRow').hidden=arrivals<3;$('trail').checked=behind==='trail';$('ludvigRow').hidden=!ludvigUnlocked;$('ludvig').checked=behind==='ludvig';$('duckRunnerRow').hidden=!duckUnlocked;$('duckRunner').checked=behind==='duck';$('ducklingRow').hidden=!(ducklingFound&&duckUnlocked);$('duckling').checked=ducklingFollows();$('ducklingText').textContent=behind==='ludvig'&&ludvigUnlocked?'🐥 Gul andunge følger Ludvig':'🐥 Gul andunge følger anda';$('bubblesRow').hidden=arrivals<BUBBLES_AT;$('bubbles').checked=behind==='bubbles';$('modelRow').hidden=arrivals<2&&!taxiReady()&&!pigUnlocked;$('hoverRow').hidden=!hoverReady();$('hover').checked=hoverOn;for(const m of MODELS){$('model-'+m).hidden=!rideOK(m);$('model-'+m).classList.toggle('on',m===model);}
 swatches.forEach((b,i)=>{const on=carColours[i][1]===carColour||i===0&&carColour!=='kiwi'&&arrivals<1&&model!=='pig';b.hidden=arrivals<1&&i>0;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
 rainbowSwatch.hidden=arrivals<RAINBOW_AT;rainbowSwatch.classList.toggle('on',carColour==='rainbow');rainbowSwatch.setAttribute('aria-pressed',carColour==='rainbow'?'true':'false');kiwiSwatch.hidden=!kiwiUnlocked;kiwiSwatch.classList.toggle('on',carColour==='kiwi');kiwiSwatch.setAttribute('aria-pressed',carColour==='kiwi'?'true':'false');
 const hints=missingSecrets(),missing=hints.length;$('rewardTeaser').hidden=arrivals>=LAST_REWARD&&!missing;$('rewardTeaser').textContent=arrivals>=LAST_REWARD?`🔎 ${missing} ${missing===1?'hemmelighet':'hemmeligheter'} mangler fortsatt`:arrivals<1?'🎁 Kom frem til barnehagen, så får du en overraskelse!':'🎁 Kjør til barnehagen én gang til for en ny overraskelse!';
 $('secretHint').hidden=arrivals<LAST_REWARD||!missing;if(missing)$('secretHint').textContent='💡 '+hints[Math.max(0,hintTurn)%missing][1];
 $('hornHome').hidden=state!=='intro'||arrivals<HORN_AT;
 if(state==='inside')inside?.refresh(podiumItems(),{pigHidden:!pigUnlocked});showReAward();}
// Inside the house (5 October 2026): the "Gå inn" button on the start screen opens a room (inside.js, drawn with the world's renderer) with a podium for all 19 unlocks.
// Tapping one tells how it was unlocked, or gives a hint if it is still missing; the girl walks where you tap, and a pig hides behind the sofa.
// Going in for the first time is also what puts the girl in the hot-air balloon (applyRewards); that is no unlock, so it is never announced.
let inside=null; // the house, built the first time Sofia goes in
const ORD=['første','andre','tredje','fjerde','femte','sjette','sjuende','åttende','niende','tiende','ellevte','tolvte','trettende'];
// The 20 places on the podium, in order: 13 by trips to the kindergarten, then KIWI, Ludvig, the running duck, the taxi, the pig, the hover car and the spider.
// Locked ones show a question mark and a hint, unlocked ones the icon, the name and how they were unlocked.
function podiumItems(){
 const trip=(id,icon,title,n)=>{const ok=arrivals>=n,r=n-arrivals;return {id,icon,title,unlocked:ok,text:ok?`Denne fikk du da du kom fram til barnehagen for ${ORD[n-1]} gang.`:`Hint: Kjør til barnehagen ${r===1?'én gang til':r+' ganger til'}.`};};
 const other=(id,icon,title,ok,how,hint)=>({id,icon,title,unlocked:ok,text:ok?how:hint});
 const missing=[!kiwiUnlocked&&'KIWI',!ludvigUnlocked&&'Ludvig',!ishallVisited&&'Dalgård ishall',!remaVisited&&'Rema 1000',arrivals<1&&'barnehagen'].filter(Boolean),
  list=missing.length>1?missing.slice(0,-1).join(', ')+' og '+missing.at(-1):missing[0];
 const items=[trip('colour','🎨','Farger på bilen',1),trip('cat','🐱','Katten',2),trip('trail','🌈','Regnbuesporet',3),trip('horn','📯','Tuta',4),trip('dog','🐶','Hunden',5),trip('duck','🦆','Anda',6),trip('rocket','🚀','Raketten',7),
  trip('unicorn','🦄','Enhjørningen',8),trip('bubbles','🫧','Såpeboblene',9),trip('firetruck','🚒','Brannbilen',10),trip('rainbow','🚗','Regnbuebilen',11),trip('balloon','🎈','Luftballongen',12),trip('trex','🦖','T-rexen',13),
  other('kiwi','🥝','KIWI-bilen',kiwiUnlocked,'Du parkerte ved KIWI på Dalgård.','Hint: Den grønne butikken har en hemmelig bil. Prøv å parkere der!'),
  other('ludvig','🧒','Ludvig',ludvigUnlocked,'Du besøkte Ludvig i Bøckmans veg 102.','Hint: Vennen din Ludvig bor i Bøckmans veg. Kanskje du kan besøke ham?'),
  other('duckRunner','🦆','Anda som løper etter bilen',duckUnlocked,'Du kjørte som anda til Lianvannet og tutet til den store anda.','Hint: Den store anda i Lianvannet vil gjerne hilse på en annen and. Husk tuta!'),
  other('taxi','🚕','Taxien',taxiReady(),'Du besøkte KIWI, Ludvig, Dalgård ishall, Rema 1000 og barnehagen.',`Hint: Besøk alle stedene. Du mangler: ${list}.`),
  other('pig','🐷','Grisen',pigUnlocked,'Du fant grisen som gjemte seg bak sofaen.','Hint: Noe rosa gjemmer seg her i huset. Se etter en krøllete hale!'),
  other('hover','⚡','Svevebilen',hoverReady(),'Du låste opp alt sammen! Der vi skal, trenger vi ikke veier.','Hint: Lås opp alt det andre på pallen først, så nær som én. Da skjer det noe fra fremtiden!'),
  other('spider','🕷️','Edderkoppen',spiderUnlocked,'Du kjørte til barnehagen etter at du fikk svevebilen.','Hint: Når bilen kan sveve, kjører du til barnehagen én gang til. Da venter en venn med åtte bein!')];
 return items.map(i=>i.unlocked?i:{...i,icon:'❓',title:'Hemmelig overraskelse'});}
// Friends in the house (25 November 2026): whoever runs after the car comes in with Sofia, Ludvig and the little yellow duckling (inside.js, friends.js),
// and they copy what she does. With a friend in, the sofa is always for jumping (houseTap). Visiting Ludvig, the room is his, and he is always there.
let company={ludvig:false,duckling:false},place='home',visit=null; // who is in the house with her; whose house it is; visiting Ludvig: how to go back to the car
const houseFriends=()=>({ludvig:ludvigUnlocked&&behind==='ludvig',duckling:ducklingFollows()});
const withFriends=()=>state==='inside'&&(company.ludvig||company.duckling);
const COMPANY_IN={ludvig:'Ludvig ble med inn.',duckling:'Den lille gule anda ble med inn.',both:'Ludvig og den lille gule anda ble med inn.'};
const companyKey=()=>company.ludvig&&company.duckling?'both':company.ludvig?'ludvig':company.duckling?'duckling':null;
function openHouse(){if(!inside)inside=createInside({T,renderer:world.renderer,canvas:$('world'),on:bedEvent});closeFood();arriving.length=0;foodChanged();state='inside';ui.welcome.hidden=true;$('goInside').hidden=true;$('visitLudvig').hidden=true;$('hornHome').hidden=true;$('insideHud').hidden=false;$('unlockInfo').hidden=true;}
function goInside(){if(state!=='intro'||!world)return;fx('door');openHouse();place='home';company=houseFriends();
 const first=!beenInside;beenInside=true;saveProgress();applyRewards();inside.enter(podiumItems(),{pigHidden:!pigUnlocked,friends:company,place});inside.setBrushed?.(brushCount);sleepHud(false);
 let line=first?'Velkommen inn, Sofia! På pallen står alle overraskelsene dine. Trykk på dem!':'Velkommen hjem igjen, Sofia!';const k=companyKey();if(k)line+=' '+COMPANY_IN[k];
 if(cleanedAway){cleanedAway=false;line+=' Mens du var ute, har støvsugeren støvsuget opp all maten på gulvet.';}say(line);}
function goOutside(){if(state!=='inside')return;closeFood();vacuumAway();if(place==='ludvig'){leaveLudvig();return;}stopBrushing(true);fx('door');reset();}
// Eating at Ludvig's (25 November 2026): parked at Bøckmans veg 102 (with the arrows, or stopped there in free driving), «🍽️ Spise hos Ludvig» takes Sofia into
// his house, where they eat together (with the spoon or PEG; he has PEG too) and can jump on his sofa bed. «Gå ut» goes back to the car, parked where it was.
function atLudvig(){if(!world)return false;if(state==='decision')return current===ludvigParking;const p=data.nodes[ludvigParking];return state==='free'&&freeAt===ludvigParking&&!!p&&Math.hypot(free.car.x-p[0],free.car.z-p[1])<12;} // in free driving the car keeps going by itself: the button shows while it is by the place
function ludvigDoor(){$('visitLudvig').hidden=!atLudvig();}
function goInLudvig(){if(!atLudvig())return;fx('door');visit={state,undo:$('undoRoundabout').hidden,ate:false};
 if(state==='free'){free.car.speed=speed=0;clearInputs();$('freeControls').hidden=true;}
 ui.drive.hidden=true;ui.decision.hidden=true;clearWorldChoices();document.body.classList.remove('choosing');$('undoRoundabout').hidden=true;
 openHouse();place='ludvig';company={ludvig:true,duckling:ducklingFollows()};inside.enter([],{pigHidden:true,friends:company,place});inside.setBrushed?.(brushCount);sleepHud(false);
 say('Velkommen inn til Ludvig! Trykk på bordet eller sekken, så spiser dere sammen.');}
function leaveLudvig(){stopBrushing(true);fx('door');const v=visit||{state:'decision',undo:true};visit=null;place='home';company={ludvig:false,duckling:false};
 $('insideHud').hidden=true;$('unlockInfo').hidden=true;state=v.state;ui.drive.hidden=false;$('undoRoundabout').hidden=v.undo;
 if(state==='free')$('freeControls').hidden=false;else showDecision();ludvigDoor();say(v.ate?'Ha det, Ludvig! Takk for maten.':'Ha det, Ludvig!');}
$('visitLudvig').onclick=goInLudvig;
// The spider (11 November 2026): comes at an arrival at the kindergarten once the hover car is unlocked and announced (finish()), as the ride to choose on the start card.
function unlockSpider(){spiderUnlocked=true;switchRide('spider');saveProgress();applyRewards();showRewards();}
function findSpider(){if(spiderUnlocked)return;unlockSpider();fx('reward');toast('🕷️ En edderkopp! Nå kan du ri på en edderkopp');say('Se! En stor, snill edderkopp! Nå kan du ri på den. Du velger den på startskjermen.');} // the debug key (X) in the house; the real unlock is in finish()
// The pig that hides behind the sofa: finding it (a tap on it) unlocks the pig as something to drive as, easy for a five-year-old.
function findPig(){if(pigUnlocked)return;pigUnlocked=true;switchRide('pig');saveProgress();applyRewards();showRewards();inside?.refresh(podiumItems(),{pigHidden:false});
 const x=newUnlocks();fx('reward');toast('🐷 Du fant grisen! Nå kan du kjøre som en gris'+x.toast);say('Nøff nøff! Du fant grisen som gjemte seg! Nå kan du kjøre som en gris. Du velger hva du kjører som på startskjermen.'+x.say);}
// The debug keys inside the house (6 October 2026) step through the whole podium in its order, to test every reward: X unlocks the next locked place without doing
// the task, Z locks the last unlocked one again. The 13 trips count as outside (debugArrivals); the secrets do what the game does when the task is done (the visit, the
// honk by the lake, finding the pig), so the toasts, the voice and the paint are the real ones. The hover car comes with the pig and goes with it, as in the game.
function debugPodium(delta){if(place==='ludvig')return; // no podium at Ludvig's
 const items=podiumItems(),ids=items.map(i=>i.id);
 if(delta>0){const next=items.find(i=>!i.unlocked);if(!next){toast('🛠 Alt er låst opp');return;}
  if(ids.indexOf(next.id)<LAST_REWARD){debugArrivals(1);return;}
  if(next.id==='taxi'){for(const visit of [!ishallVisited&&parkAtIshall,!remaVisited&&parkAtRema])if(visit)visit();return;} // the last visit completes the taxi
  ({kiwi:parkAtKiwi,ludvig:parkAtLudvig,duckRunner:duckHeard,pig:findPig,spider:findSpider})[next.id]?.();return;}
 const last=[...items].reverse().find(i=>i.unlocked);if(!last){toast('🛠 Alt er låst');return;}
 if(ids.indexOf(last.id)<LAST_REWARD){debugArrivals(-1);return;}
 lockSecret(last);}
function lockSecret({id,title}){
 if(id==='spider'){spiderUnlocked=false;if(model==='spider')switchRide('car');}else
 if(id==='kiwi'){kiwiUnlocked=false;if(carColour==='kiwi')carColour='#14171c';}
 else if(id==='ludvig'){ludvigUnlocked=false;if(behind==='ludvig')behind='trail';}
 else if(id==='duckRunner'){duckUnlocked=false;ducklingOn=ducklingFound=false;if(behind==='duck')behind='trail';}
 else if(id==='taxi'){ishallVisited=remaVisited=false;}
 else pigUnlocked=false; // the pig, or the hover car that goes with it (the spider is above, and goes first)
 if(!taxiReady())taxiSeen=false;if(!hoverReady())hoverSeen=false; // announced again when it is unlocked again
 if(!rideOK(model))switchRide('car');
 saveProgress();applyRewards();showRewards();toast('🛠 '+(id==='hover'?'Grisen og svevebilen':title)+': låst igjen');}
// Bedtime (4 November 2026, copied from Sofia's space game): the sofa is a sofa bed. A tap on it sends Sofia to bed (inside.js: she walks over, pulls the bed out,
// lies down and dreams), with a lullaby, "God natt" and night in the room; a tap on it again, or "Stå opp", wakes her. In the dream the car, a rainbow and what she
// has unlocked float by: a tap on one says its name, a tap on the comet says "En komet!". "Gå ut" works while she sleeps; she always comes back in awake.
// Jumping on the bed (9 November 2026, as in the space game): the first tap on the sofa each time the game is opened makes her jump on it instead: she pulls the
// bed out, climbs up and jumps with her arms in the air, "Hopp, hopp, hopp!", a boing at each bounce, then hops down and the sofa is made again. The next tap on the
// sofa, while she jumps or after, puts her to bed as usual. bedJumped is not saved: it starts again with the page.
// Jumping again (24 November 2026): after that first jump, each later tap on the sofa while she is awake and not jumping has a JUMP_AGAIN (20 %) chance
// of another jump instead of bedtime. A tap in the middle of a jump still puts her to bed.
const DREAM_NAMES={car:'Bilen',arc:'Regnbuen'},JUMP_AGAIN=.2;let bedTapAt=-1e9,bedJumped=false;
// With friends in, the room's title says who is there and the sofa is for jumping (25 November 2026).
const FRIEND_TIP={ludvig:'Ludvig er med inn · trykk på sofaen, så hopper dere',duckling:'Anda er med inn · trykk på sofaen, så hopper dere',both:'Ludvig og anda er med inn · trykk på sofaen, så hopper dere'};
const FRIEND_JUMP={ludvig:['Sofia og Ludvig hopper i senga!','Hopp, hopp, hopp! Sofia og Ludvig hopper i senga!'],duckling:['Sofia og anda hopper i senga!','Hopp, hopp, hopp! Sofia og den lille gule anda hopper i senga!'],both:['Sofia, Ludvig og anda hopper i senga!','Hopp, hopp, hopp! Sofia, Ludvig og den lille gule anda hopper i senga!']};
function sleepHud(on){$('wakeUp').hidden=!on;$('insideHud').classList.toggle('sleeping',on);const k=state==='inside'?companyKey():null;
 $('insideName').textContent=on?'Sofia sover':place==='ludvig'?'Hos Ludvig':'Hjemme hos Sofia';
 $('insideTip').textContent=on?'Trykk på drømmen, eller på sofaen for å vekke henne':place==='ludvig'?'Trykk på bordet for å spise · på sofaen for å hoppe':k?FRIEND_TIP[k]:'Trykk på premiene, eller på sofaen når du er trøtt';if(on)$('unlockInfo').hidden=true;routineHud();}
function jumpHud(){const k=withFriends()?companyKey():null;$('wakeUp').hidden=true;$('insideHud').classList.remove('sleeping');$('insideName').textContent=k?FRIEND_JUMP[k][0]:'Sofia hopper i senga!';$('insideTip').textContent=k?'De hopper og leker sammen i senga':'Trykk på sofaen igjen, så legger hun seg';$('unlockInfo').hidden=true;routineHud();}
function jumpOnBed(){if(state!=='inside'||!inside)return;bedJumped=true;const k=withFriends()?companyKey():null;if(!inside.jump()){if(!k)goToBed();return;}jumpHud();say(k?FRIEND_JUMP[k][1]:'Hopp, hopp, hopp! Sofia hopper i senga!');}
// What the house tells of the jump: a boing at each bounce, a sparkle at the top of the spin, a word as she climbs down, and the room as before once she is down.
function bedEvent(name){if(state!=='inside')return;if(name.startsWith('meal:')){mealEvent(name.slice(5));return;}if(name==='boing'||name==='spin'){if(sound)music.effect?.(name==='spin'?'sparkle':'boing');}
 else if(name==='down')say(withFriends()?'Det var gøy! Trykk på sofaen igjen, så hopper dere en gang til.':'Det var gøy! Trykk på sofaen igjen når du er trøtt, Sofia.');else if(name==='done'&&!inside?.asleep)sleepHud(false);}
function goToBed(){if(state!=='inside'||!inside||!inside.sleep())return;sleepHud(true);if(sound)music.effect?.('lullaby');say('God natt, Sofia! Sov godt, og drøm søtt om bilturer og regnbuer.');}
function wakeUp(){if(state!=='inside'||!inside?.wake())return;sleepHud(false);if(sound)music.effect?.('sparkle');say('God morgen, Sofia! Nå er du uthvilt og klar for en ny biltur.');}
// A tap on the house (under 12 px and 600 ms, so a swipe is not one): an item on the podium says how it was unlocked, the pig is found, the door leads out,
// the sofa sends her to bed or wakes her (not twice within 0.6 s; the first time each time the game is opened, she jumps on it), and something in her dream says its name.
function houseTap(x,y){const hit=inside.pick(x,y);$('unlockInfo').hidden=true;if(!hit)return;
 if(hit.type==='item'){const it=podiumItems().find(i=>i.id===hit.id);if(!it)return;fx('pop');$('unlockInfoIcon').textContent=it.icon;$('unlockInfoTitle').textContent=it.title;$('unlockInfoText').textContent=it.text;$('unlockInfo').hidden=false;say((it.unlocked?it.title+'. ':'')+it.text);}
 else if(hit.type==='pig')findPig();else if(hit.type==='door')goOutside();
 else if(hit.type==='table')chooseMeal(true);else if(hit.type==='bag')startMeal('peg');else if(hit.type==='meal')mealTap();else if(hit.type==='glass')glassTap();
 else if(hit.type==='phone')openPhone(true);else if(hit.type==='vacuum')vacuumTap();else if(hit.type==='dish')startMeal('spoon',hit.id,hit.slot);
 else if(hit.type==='bed'){const now=performance.now();if(now-bedTapAt<600)return;bedTapAt=now;if(inside.asleep)wakeUp();else if(withFriends()){if(!inside.jumping)jumpOnBed();} // with a friend in it is always jumping
  else if(!bedJumped||!inside.jumping&&Math.random()<JUMP_AGAIN)jumpOnBed();else goToBed();}
 else if(hit.type==='dream'){const name=DREAM_NAMES[hit.id]||podiumItems().find(i=>i.id===hit.id&&i.unlocked)?.title;if(sound)music.effect?.('pop');if(name)say(name+'!');}
 else if(hit.type==='comet'){if(sound)music.effect?.('sparkle');say('En komet!');}}
{let down=null;const canvas=$('world');canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:performance.now()};});
 canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>=12||performance.now()-d.t>=600)return;if(state==='inside')houseTap(e.clientX,e.clientY);else worldTap(e.clientX,e.clientY);});}
// A tap on the car itself (22 December 2026): it honks once she has the horn; before that it hops with a boing and a little glitter. The big duck in the lake quacks when it is tapped, and every other time it flies up.
let tappedAt=-9;
function worldTap(x,y){const hit=state==='loading'?null:world?.pick?.(x,y);if(!hit||time-tappedAt<.45)return;tappedAt=time;
 if(hit==='duck'){world.duckTrick?.();if(sound&&!music.horn?.('duck'))say(HONK.duck);return;}world.sparkle?.();if(arrivals>=HORN_AT)honk();else{world.hop?.();fx('boing');}}
// Mealtime (23 November 2026, as in the space game): «🥄 Spise» or a tap on the table, «🎒 Mat med PEG» or a tap on the backpack (inside.js, meal.js).
// With the spoon each tap (or «🥄 En skje til») is the next spoonful until the bowl is empty; with the PEG backpack a tap starts the pump, and while it runs a tap
// makes her dance with it on. «Ferdig å spise» stops early. The bed, the podium and «Gå ut» wait until she has eaten; a bar under the title shows how full she is.
const MEAL_SAY={eat:'Trykk, så tar Sofia en skje! Trykk på glasset, så drikker hun.',full:'Ferdig! Skåla er tom. Nå er magen god og mett, Sofia! Etter maten pusser vi tennene.',thanks:'Takk for maten!',
 ready:'Klikk! Slangen er koblet til knappen på magen. Trykk på sekken for å starte pumpen.',pump:'Pip! Pumpen går. Maten renner gjennom slangen og rett i magen. Med sekken på ryggen kan Sofia leke mens hun spiser. Trykk på henne, så danser hun!',
 beep:'Pip, pip, pip! Ferdig! Nå er magen god og mett, Sofia. Etter maten pusser vi tennene.'};
// With Ludvig at the table (25 November 2026): he copies her, so the words are for both.
const MEAL_SAY_TWO={eat:'Trykk, så tar Sofia en skje, og Ludvig hermer etter. Trykk på glasset, så drikker de.',full:'Ferdig! Skålene er tomme. Nå er magen god og mett, både hos Sofia og Ludvig! Etter maten pusser vi tennene.',
 ready:'Klikk! Slangene er koblet til knappene på magen. Trykk på sekken for å starte pumpene.',pump:'Pip! Pumpene går. Maten renner gjennom slangene og rett i magen. Trykk på Sofia, så danser hun, og Ludvig hermer etter!',
 beep:'Pip, pip, pip! Ferdig! Nå er magen god og mett, både hos Sofia og Ludvig. Etter maten pusser vi tennene.'};
const MEAL_FX={bite:'nam',full:'reward',plug:'click',pump:'beep',dance:'boing',beep:'pumpdone',unplug:'click',gulp:'glugg'};
// A dish she has ordered on the mobile (food.js): eaten with her fingers (pizza, the burger, sushi), «Alt er spist!» when it is eaten up.
const DISH_SAY={eat:'Trykk, så tar Sofia en bit! Trykk på glasset, så drikker hun.',full:'Ferdig! Alt er spist. Nå er magen god og mett, Sofia! Etter maten pusser vi tennene.'};
const DISH_SAY_TWO={eat:'Trykk, så tar Sofia en bit, og Ludvig hermer etter. Trykk på glasset, så drikker de.',full:'Ferdig! Alt er spist. Nå er magen god og mett, både hos Sofia og Ludvig! Etter maten pusser vi tennene.'};
let mealTalk=-1e9;
// What she eats now: a dish she has ordered, or the bowl's food today.
const mealDish=()=>{const m=inside?.meal?.st;return m?.kind==='spoon'&&m.dish?dishById(m.dish):null;},foodName=()=>mealDish()?.name||FOODS[inside?.meal?.st.food]?.name||'mat';
function startMeal(kind,dish=null,slot=-1){if(state!=='inside'||!inside?.startMeal||brushing||!inside.startMeal(kind,place==='home'?dish:null,slot))return;$('unlockInfo').hidden=true;fx('pop');const f=foodName();
 const two=state==='inside'&&company.ludvig;
 say(kind==='spoon'?(two?`Mat! I dag blir det ${f}. Sofia og Ludvig setter seg ved bordet.`:`Mat! I dag blir det ${f}. Sofia setter seg ved bordet.`):two?'Nå skal Sofia og Ludvig få mat gjennom PEG-slangen. De tar på seg hver sin sekk med pumpe.':'Nå skal Sofia få mat gjennom PEG-slangen. Hun tar på seg sekken med pumpen.');routineHud();}
function mealTap(){const r=inside?.mealTap();if(r==='bite')fx('pop');}
// A tap on the glass of water (24 November 2026): at the table she drinks; before a meal she goes to the table and drinks as soon as she has sat down;
// with the PEG backpack on it is a tap like any other.
let sips=0;
function glassTap(){const m=inside?.meal?.st;if(!m)return;if(m.kind==='peg'){mealTap();return;}if(!m.kind){startMeal('spoon');if(!inside.meal.st.kind)return;}inside.mealDrink();}
function mealEvent(step){if(step.startsWith('suck:')||step.startsWith('vacuum:')){vacuumEvent(step);return;}const two=company.ludvig;if(visit&&(step==='full'||step==='beep'))visit.ate=true;if(MEAL_FX[step])fx(MEAL_FX[step]);
 // the first bite of a dish from the trolley: it is hers no longer
 if(step==='taken'){food=eatFood(food,inside.meal.st.slot);saveFood();foodChanged();return;}
 const hand=mealDish()?.hand,ordered=!!mealDish(),words=(ordered&&step==='full'||hand&&step==='eat')?(two?DISH_SAY_TWO[step]:DISH_SAY[step]):two&&MEAL_SAY_TWO[step]||MEAL_SAY[step];if(words)say(words);
 const now=performance.now();if(step==='bite'&&inside.meal.st.bites<BITES&&now-mealTalk>1800){mealTalk=now;say(['Nam!','Mmm, godt!','Nam nam!','Så godt!'][inside.meal.st.bites%4]);}
 if(step==='ahh'&&now-mealTalk>1800){mealTalk=now;say(['Ahh, godt med vann!','Glugg, glugg!','Mmm, deilig vann!'][sips++%3]);}
 if(step==='dance'&&now-mealTalk>2500){mealTalk=now;say((two?['Se, Sofia og Ludvig danser med sekkene!','Ludvig hermer etter Sofia!','Hopp og sprett!','Maten kommer likevel!']:['Se, Sofia danser med sekken!','Sekken henger med!','Hopp og sprett!','Maten kommer likevel!'])[Math.floor(Math.random()*4)]);}
 if(step==='end')sleepHud(false);else routineHud();}
// The room's buttons and the title as they should be now: the everyday buttons when she is free, the meal's buttons and words while she eats.
function routineHud(){if(!inside?.meal)return;const m=inside.meal.st,k=m.kind,busy=inside.asleep||inside.jumping;$('routineBar').hidden=!!(busy||k||brushing);$('mealBar').hidden=!k||brushing;$('goOut').hidden=!!k;
 $('tummy').hidden=!k;if(!k)return;const s=m.step,f=foodName(),a=$('mealAction'),dish=mealDish(),bit=dish?.hand?'bit':'skje';$('unlockInfo').hidden=true;
 a.hidden=!['eat','ready','pump'].includes(s);a.textContent=s==='eat'?(dish?.hand?dish.emoji+' En bit til':'🥄 En skje til'):s==='ready'?'▶ Start pumpen':'💃 Dans med sekken';
 $('mealDone').hidden=!(k==='spoon'&&['walk','sit','eat'].includes(s)||k==='peg'&&['walk','plug','ready','pump'].includes(s));
 const two=company.ludvig,who=two?'Sofia og Ludvig':'Sofia';
 const [name,tip]=k==='spoon'?(s==='eat'?[`${who} spiser ${f}`,two?`Trykk, så tar hun en ${bit} og Ludvig hermer etter · ${BITES-m.bites} igjen`:`Trykk, så tar hun en ${bit} · trykk på glasset, så drikker hun · ${BITES-m.bites} igjen`]:['full','up'].includes(s)?[dish?'Alt er spist!':two?'Skålene er tomme!':'Skåla er tom!','Nå er magen god og mett']:[`${who} skal spise`,`I dag blir det ${f}!`])
  :s==='ready'?[two?'Slangene er koblet til':'Slangen er koblet til',two?'Trykk på sekken, så starter pumpene':'Trykk på sekken, så starter pumpen']:s==='pump'?[two?'Pumpene går':'Pumpen går',two?'Maten renner i slangene · trykk på Sofia, så danser de':'Maten renner i slangen · trykk på Sofia, så danser hun']:['beep','unplug','drop'].includes(s)?[two?'Pumpene er ferdige':'Pumpen er ferdig','Nå er magen god og mett']:['Mat med PEG',two?'De tar på seg sekkene og kobler slangene til magen':'Sofia tar på seg sekken og kobler slangen til magen'];
 $('insideName').textContent=name;$('insideTip').textContent=tip;tummyHud();}
function tummyHud(){const m=inside?.meal?.st;if(!m?.kind)return;const full=m.kind==='peg'?Math.min(1,m.pump/PUMP+(['beep','unplug','drop'].includes(m.step)?1:0)):Math.min(1,m.bites/BITES);
 $('tummyFill').style.width=Math.round(full*100)+'%';$('tummy').setAttribute('aria-label',`Magen er ${Math.round(full*100)} prosent mett`);}
$('eatSpoon').onclick=()=>chooseMeal();$('eatPeg').onclick=()=>startMeal('peg');$('mealDone').onclick=()=>inside?.finishMeal();$('mealAction').onclick=mealTap;
// ---- The white mobile on the table, and the food she orders (25 November 2026, as in the space game; food.js, meal.js) ----
// The mobile lies on her table in plain sight, and nothing says it is there. A tap opens it: «🛵 Matbud» with pizza, a burger, sushi and an egg. The order is
// saved at once (sofiatur.mat); a moment later the doorbell rings and the dish pops up on the trolley at the front of the room, which holds FOOD_CART.
// After that (26 November 2026) the food goes on the floor, as much as there is room for (FOOD_LIMIT, which nobody is told), each dish in its own place.
// «🥄 Spise» or a tap on the table then asks what she wants: a dish she has ordered (the one farthest out) or the bowl as before; a tap on a dish on the
// trolley eats that one. On the floor a tap is a walk, through the food.
// It is all in her own room: at Ludvig's she eats from the bowl as before.
let food=[];try{food=cleanFood(JSON.parse(localStorage.getItem('sofiatur.mat')));}catch{food=[];}
const DELIVERY=2600,arriving=[];let phoneTimer=0; // arriving: {id, slot} of the orders on their way
function saveFood(){try{localStorage.setItem('sofiatur.mat',JSON.stringify(food));}catch{}}
function foodChanged(){inside?.meal?.setFood?.(food,arriving.map(o=>o.slot));}
// A window opened by a tap in the room (on the finger's lifting, houseTap) would get the click that follows it on a button or on its shade: it waits a moment.
// The start button waits the same way after «Kjør en gang til» (22 December 2026): it comes up right under the finger, and a double tap drove off before she could choose a car;
// and the finish card's own button waits a little, for a finger still tapping at the last arrow.
function guardTap(el,ms=400){el.style.pointerEvents='none';clearTimeout(el.guard);el.guard=setTimeout(()=>el.style.pointerEvents='',ms);}
// The mobile works in her own room, also while she eats (she can order more at the table); not while she brushes, sleeps or jumps on the sofa bed.
const homeFree=()=>state==='inside'&&place==='home'&&inside?.meal&&!brushing&&!inside.asleep&&!inside.jumping&&!inside.bed?.k&&!inside.bed?.u;
// The menu's buttons are made the first time the mobile is opened (so nothing here runs before food.js is there).
function renderPhone(){if(!$('orderGrid').children.length)for(const d of DISHES){const b=document.createElement('button');b.type='button';b.className='order';b.innerHTML=`<span aria-hidden="true">${d.emoji}</span><b>${d.word}</b>`;b.onclick=()=>orderDish(d.id);$('orderGrid').append(b);}
 // how much there is (never how much there may be), and a note when the house is full
 const full=foodSlot(food)<0,cart=foodCount(food.slice(0,FOOD_CART)),floor=foodCount(food)-cart;$('phoneFull').hidden=!full;for(const b of $('orderGrid').children)b.disabled=full;
 $('phoneCount').textContent=cart+floor?`På trillebordet: ${cart}`+(floor?` · På gulvet: ${floor}`:''):'';}
function openPhone(fromTap=false){if(!homeFree()||!$('phone').hidden)return;clearTimeout(phoneTimer);$('phoneMenu').hidden=false;$('phoneSent').hidden=true;renderPhone();
 $('phone').hidden=false;inside.meal.setPhoneOpen(true);if(fromTap)guardTap($('phone'));$('orderGrid').querySelector('button:not([disabled])')?.focus({preventScroll:true});fx('phone');$('unlockInfo').hidden=true;
 say(foodSlot(food)<0?'Nå er det ikke mer plass til mat i rommet. Spis litt av maten først!':'Mobilen! Hva vil du bestille? Pizza, burger, sushi eller egg?');}
function closePhone(){clearTimeout(phoneTimer);$('phone').hidden=true;inside?.meal?.setPhoneOpen(false);}
function closeFood(){closePhone();$('dishes').hidden=true;}
function orderDish(id){const dish=dishById(id);if(!dish||$('phone').hidden||!$('phoneSent').hidden)return;
 const slot=foodSlot(food);if(slot<0){renderPhone();say('Nå er det ikke mer plass til mat i rommet. Spis litt av maten først!');return;}
 food=orderFood(food,id);saveFood();const o={id,slot};arriving.push(o);foodChanged();fx('order');say(`${dish.word} er bestilt! Maten er på vei.`);
 $('sentEmoji').textContent=dish.emoji;$('sentWhat').textContent=dish.word;$('phoneMenu').hidden=true;$('phoneSent').hidden=false;phoneTimer=setTimeout(closePhone,1500);
 // the doorbell: the dish is on the trolley (if she has gone out meanwhile, it is there when she comes in again)
 setTimeout(()=>{const i=arriving.indexOf(o);if(i<0)return;arriving.splice(i,1);foodChanged();if(state!=='inside'||place!=='home')return;fx('doorbell');toast(dish.emoji+' '+dish.word+' er levert!');
  say(`Ding dong! Her kommer ${dish.the}.`+(slot<FOOD_CART?' Maten står på trillebordet.':' Trillebordet er fullt, så maten står på gulvet.'));},DELIVERY);}
// ---- The robot vacuum (26 November 2026, vacuum.js in meal.js): a tap starts it or sends it home; it sucks up the food on the floor, one dish at a time
// ('suck:<place>'); out of the house while it runs, the floor is clean when she comes in again, and she is told. ----
let cleanedAway=false;
function vacuumTap(){if(state!=='inside'||place!=='home'||brushing||!inside?.meal)return;const v=inside.meal.vacuum;$('unlockInfo').hidden=true;if(v.running)v.home();else v.start(inside.meal.floorList().length>0);}
function vacuumEvent(step){if(step.startsWith('suck:')){food=eatFood(food,Number(step.slice(5)));saveFood();foodChanged();return;}const name=step.slice(7);
 if(name==='hum'){fx('vacuum');return;}if(name==='slurp'){fx('slurp');return;}if(name!=='home')fx('robot');
 const words={start:'Støvsugeren starter! Den suger opp all maten på gulvet.',round:'Gulvet er rent allerede, men støvsugeren tar en liten runde.',home:'Støvsugeren kjører hjem til laderen.',
  done:'Ferdig! Nå er gulvet rent, og støvsugeren står i laderen igjen.',back:'Støvsugeren er tilbake i laderen.'}[name];if(words)say(words);}
function vacuumAway(){const v=inside?.meal?.vacuum;if(!v?.running||place!=='home')return;const had=inside.meal.floorList().length>0||v.suckSlot>=0;
 food=clearFloor(food);saveFood();v.reset();foodChanged();if(had)cleanedAway=true;}
// Eating: with nothing ordered (or at Ludvig's) she eats from the bowl as before; otherwise she chooses, each dish she has once (with how many) and the bowl last.
function chooseMeal(fromTap=false){if(state!=='inside'||!inside?.meal||brushing||inside.meal.active)return;const list=place==='home'?foodChoices(food):[];if(!list.length){startMeal('spoon');return;}
 if(inside.asleep||inside.jumping)return;const box=$('dishChoices'),next=FOODS[(inside.meal.st.food+1)%FOODS.length].name;box.replaceChildren();
 for(const d of [...list,{id:null,emoji:'🥣',word:'Skåla',n:0}]){const b=document.createElement('button');b.type='button';b.className='dish-choice'+(d.id?'':' bowl');
  b.innerHTML=`<span class="dish-emoji" aria-hidden="true">${d.emoji}</span><b>${d.word}</b>`+(d.n>1?`<small>× ${d.n}</small>`:d.id?'':`<small>${next}</small>`);
  b.setAttribute('aria-label',d.id?`${d.word}${d.n>1?', '+d.n:''}`:`Skåla: ${next}`);b.onclick=()=>{$('dishes').hidden=true;startMeal('spoon',d.id);};box.append(b);}
 $('dishes').hidden=false;if(fromTap)guardTap($('dishes'));box.firstChild?.focus({preventScroll:true});fx('pop');$('unlockInfo').hidden=true;say('Hva vil du spise?');}
$('phoneClose').onclick=closePhone;$('phone').onclick=e=>{if(e.target===e.currentTarget)closePhone();};$('dishesClose').onclick=()=>{$('dishes').hidden=true;};$('dishes').onclick=e=>{if(e.target===e.currentTarget)$('dishes').hidden=true;};
window.addEventListener('keydown',e=>{if(!$('phone').hidden||!$('dishes').hidden){if(e.key==='Escape')closeFood();if(e.key==='Escape'||e.key.length===1)e.stopImmediatePropagation();}},true); // Esc puts them away; letters do not steer the car meanwhile
// Tooth brushing (23 November 2026, the same game as in the space game, teeth.js): over the whole screen, with «Tilbake» where «Gå ut» was. Clean teeth give a star
// on the brushing chart on the wall over the podium (ten places). The count is kept on its own ('sofiatur.tannpuss'): it is no unlock, so RE-ward leaves it alone.
let toothGame=null,brushing=false,brushCount=0;try{brushCount=Math.max(0,Math.floor(Number(localStorage.getItem('sofiatur.tannpuss'))||0));}catch{}
const TEETH_TEXT={paste:['Tannkrem først','Trykk på tuben'],brush:['Puss alle tennene','Dra tannbørsten over tennene, oppe og nede · husk de bakerste'],rinse:['Skyll munnen','Trykk på koppen med vann'],done:['Så rene tenner!','Du pusset kjempebra']};
function startBrushing(){if(state!=='inside'||!inside||brushing||inside.asleep||inside.jumping||inside.meal?.active)return;
 if(!toothGame)toothGame=createToothGame({canvas:$('teeth'),skin:'#f4cba9',hair:'#6b4226',say,sound:(n,i)=>{if(sound)music.effect?.(n==='ding'?'ding'+(i||0):n==='done'?'fanfare':n);},
  insets:()=>{const t=document.querySelector('#insideHud .inside-title')?.getBoundingClientRect(),h=$('teeth').getBoundingClientRect();return {top:0,bottom:t?Math.max(0,h.bottom-t.top+8):90};},
  onStep:step=>{const [a,b]=TEETH_TEXT[step]||['Tannpuss',''];$('insideName').textContent=a;$('insideTip').textContent=b;},onDone:brushed});
 brushing=true;$('unlockInfo').hidden=true;$('teeth').hidden=false;$('teethDone').hidden=false;$('insideHud').classList.add('brushing');routineHud();fx('pop');toothGame.start();}
function brushed(){brushCount++;try{localStorage.setItem('sofiatur.tannpuss',String(brushCount));}catch{}inside?.setBrushed(brushCount);stopBrushing(true);fx('reward');const n=brushCount; // after ten the chart is full and the stars go on the walls, with no limit (star-wall.js, 24 November 2026)
 toast(n<=10?'🪥 En ny stjerne på tannpusskartet!':n===11?'🪥 Kartet er fullt! Nå kommer stjernene på veggen.':'🪥 En ny stjerne på veggen!');
 say(n<=10?`Så flink du er, Sofia! Nå har du ${n} ${n===1?'stjerne':'stjerner'} på tannpusskartet.`:n===11?'Så flink du er, Sofia! Tannpusskartet er fullt, så nå kommer stjernene på veggen. Nå har du 11 stjerner!':`Så flink du er, Sofia! Nå har du ${n} stjerner på veggene.`);}
// Back to the room: «Tilbake», Esc, clean teeth, or leaving the house. quiet: nothing more to say.
function stopBrushing(quiet=false){if(!brushing)return;brushing=false;toothGame?.stop();$('teeth').hidden=true;$('teethDone').hidden=true;$('insideHud').classList.remove('brushing');if(!quiet)hush();if(state==='inside')sleepHud(!!inside?.asleep);}
$('brushTeeth').onclick=startBrushing;$('teethDone').onclick=()=>stopBrushing();
$('goInside').onclick=goInside;$('goOut').onclick=goOutside;$('wakeUp').onclick=wakeUp;$('unlockInfo').onclick=()=>{$('unlockInfo').hidden=true;};
// RE-ward (4 October 2026, with the taxi, the pig, the hover car and the house from 7 October), a kind of prestige: the button in the settings saves everything unlocked so far
// (the trips and so the colours and rides; the secrets KIWI, Ludvig, the duck, the places visited, the pig; the hover switch; whether she has been inside) and starts over with
// nothing; "rull tilbake" brings the latest saved game back, the new one is dropped. The saved games are a
// stack (the latest last, at most 20), so a second RE-ward does not overwrite the first. Both are two taps (the first arms the button for eight seconds).
const STASH_KEY='sofiatur.re-ward';let stash=[],armed=null,armTimer=0;
try{const raw=JSON.parse(localStorage.getItem(STASH_KEY));if(Array.isArray(raw?.saves))stash=raw.saves.filter(x=>x&&typeof x==='object').slice(-20);}catch{}
function saveStash(){try{localStorage.setItem(STASH_KEY,JSON.stringify({v:1,saves:stash}));}catch{}}
const hasProgress=()=>arrivals>=1||kiwiUnlocked||ludvigUnlocked||duckUnlocked||ishallVisited||remaVisited||pigUnlocked; // the places visited count too: they are what the taxi needs
// "7 turer · KIWI · Ludvig · anda · taxi · gris · svevebil" for a saved game (the taxi and the hover car as the game works them out from what is saved).
function describeSave(x){const trips=Math.max(0,Math.floor(Number(x.arrivals))||0),on=k=>x[k]==='on',taxi=trips>=1&&on('kiwi')&&on('ludvig')&&on('ishall')&&on('rema'),hover=trips>=LAST_REWARD&&on('kiwi')&&on('ludvig')&&on('duck')&&taxi&&on('pig');
 return [trips+(trips===1?' tur':' turer'),on('kiwi')&&'KIWI',on('ludvig')&&'Ludvig',on('duck')&&'anda',taxi&&'taxi',on('pig')&&'gris',hover&&'svevebil'].filter(Boolean).join(' · ');}
function disarm(){clearTimeout(armTimer);armed=null;showReAward();}
function arm(which){clearTimeout(armTimer);armed=which;armTimer=setTimeout(disarm,8000);showReAward();}
function showReAward(){
 const can=hasProgress(),last=stash.at(-1);
 $('reAward').disabled=!can;$('reAward').classList.toggle('armed',armed==='reAward');$('reAward').textContent=armed==='reAward'?'Trykk igjen · alt starter på nytt':'RE-ward';
 $('reAwardHelp').textContent=can?'RE-ward lagrer alt du har låst opp og starter helt på nytt, uten overraskelser. Du kan rulle tilbake til det lagrede spillet senere.':'Kom fram til barnehagen først, så er det noe å lagre.';
 $('reAwardSaved').hidden=!last;if(last)$('reAwardSaved').textContent='Lagret spill: '+describeSave(last)+(stash.length>1?` (${stash.length} lagrede)`:'');
 $('reAwardRollback').hidden=!last;$('reAwardRollback').classList.toggle('armed',armed==='rollback');$('reAwardRollback').textContent=armed==='rollback'?'Trykk igjen · det nye spillet forkastes':'↩ Rull tilbake til lagret spill';
}
function reAward(){
 if(!world||!hasProgress())return;stash.push(snapshot());stash=stash.slice(-20);saveStash();
 applySaved({});saveProgress();applyRewards();$('menu').close();reset();
 toast('🔁 RE-ward! Spillet er lagret · du starter på nytt');say('RE-ward! Spillet ditt er lagret. Nå starter vi på nytt!');
}
function rollBack(){
 if(!world||!stash.length)return;const old=stash.pop();saveStash();
 applySaved(old);saveProgress();applyRewards();$('menu').close();reset();
 toast('↩ Tilbake til det lagrede spillet · '+describeSave(snapshot()));say('Nå er vi tilbake i det lagrede spillet!');
}
$('reAward').onclick=()=>{if(armed==='reAward'){disarm();reAward();}else arm('reAward');};
$('reAwardRollback').onclick=()=>{if(armed==='rollback'){disarm();rollBack();}else arm('rollback');};
// Debug keys, to test the unlocks (keyboard only, not while typing in a field): X counts one more trip to the
// kindergarten, Z one fewer. Counting up picks the new reward as an arrival does (the cat at 2, the horn at 4, the rainbow car at 11);
// counting down locks what the count no longer allows. The count is saved like a real one.
function debugArrivals(delta){const before=arrivals;arrivals=Math.max(0,arrivals+delta);if(arrivals===before)return;
 if(delta>0){const now=MODELS.find(m=>MODEL_AT[m]===arrivals);if(now)switchRide(now);if(arrivals===RAINBOW_AT)carColour='rainbow';}else{if(!rideOK(model))switchRide(MODELS.filter(m=>MODEL_AT[m]<=arrivals).at(-1));if(arrivals<RAINBOW_AT&&carColour==='rainbow')carColour='#14171c';}
 saveProgress();applyRewards();showRewards();const x=newUnlocks();
 const unlocked=['','farge på bilen','katt','regnbuespor','tuting','hund','and','rakett','enhjørning','såpebobler','brannbil','regnbuebil','luftballong','T-rex'][arrivals]??'alt låst opp';toast(`🛠 Turer til barnehagen: ${arrivals}${unlocked?' · '+unlocked:''}${x.toast}`);}
// Unlocks that follow from others (5 October 2026): the taxi once all five places are visited, the hover car once everything else is unlocked.
// Each is announced once; the caller appends the words to its own toast and speech (say() cancels earlier speech, so never call it twice in a row).
// Every ride comes in its own colour (4 November 2026): switching to another ride, with its button or because a new one is unlocked (or locked again with the
// debug keys), always paints it that colour. Another colour, KIWI or the rainbow can then be picked, until the next switch. The taxi is yellow, the pig pink,
// the duck its dark grey, the fire engine red, and the car and every other ride black, the first swatch, which the car has always started in.
const rideColour=m=>({cat:CAT_BROWN,taxi:TAXI_YELLOW,pig:PIG_PINK,spider:SPIDER_PURPLE,duck:DUCK_PLUMAGE,firetruck:'#c62828'})[m]||'#14171c';
function switchRide(m){if(!m||m===model)return;model=m;carColour=rideColour(m);}
// The word for what Sofia drives (24 November 2026): on the duck the voice and the texts say «anda» («en KIWI-and»), not «bilen». The start card's
// words in <span class="ride-word"> follow (rideWords, from showRewards).
function rideWord(definite=true){return model==='duck'?(definite?'anda':'and'):(definite?'bilen':'bil');}
const capital=w=>w[0].toUpperCase()+w.slice(1);
function rideWords(){for(const el of document.querySelectorAll?.('.ride-word')??[])el.textContent=el.dataset?.cap?capital(rideWord()):rideWord();document.querySelector?.('.swatches')?.setAttribute('aria-label','Farge på '+rideWord());}
const SPIDER_PURPLE='#7b4cc2'; // the "Lilla" swatch; the same value as SPIDER_PURPLE in spider.js (kept here so the test harnesses, which strip game.js's imports, still have it)
const TAXI_YELLOW='#f3c531',PIG_PINK='#ec6aa8',DUCK_PLUMAGE='#9a9186'; // the "Gul", "Rosa" and "Grå" swatches: choosing the taxi paints the car yellow, finding or choosing the pig paints it pink, choosing the duck gives it the small duck's dark grey, the "Grå" swatch (11 October 2026), and the colour can still be changed
function newUnlocks(){let t='',s='',taxi=false,hover=false;
 if(taxiReady()&&!taxiSeen){taxiSeen=taxi=true;switchRide('taxi');t+=' · 🚕 Taxi låst opp!';s+=' Og du har besøkt alle stedene! Nå kan du kjøre taxi!';}
 if(hoverReady()&&!hoverSeen){hoverSeen=hover=true;hoverOn=true;t+=' · ⚡ Svevebil!';s+=' Wow, du har låst opp alt! Veier? Der vi skal, trenger vi ikke veier!'+(model==='duck'?' Nå kan bilene sveve med hjulene under seg.':' Nå svever bilen med hjulene under seg.');} // the duck has no wheels: on it, the cars hover (24 November 2026)
 if(t){saveProgress();applyRewards();showRewards();}return {toast:t,say:s,taxi,hover};}
// Every visit to KIWI puts the KIWI paint on (since 2 October 2026); the first visit also unlocks it.
function parkAtKiwi(){
 const first=!kiwiUnlocked;kiwiUnlocked=true;carColour='kiwi';saveProgress();applyRewards();showRewards();const x=newUnlocks();
 if(first||x.taxi||x.hover)fx('reward');
 if(first){toast(`🥝 Hemmelig KIWI-${rideWord(false)} låst opp!`+x.toast);say(`Du parkerte ved KIWI! Nå har du låst opp en hemmelig KIWI-${rideWord(false)}!`+x.say);}
 else{toast(`🥝 Parkert ved KIWI · KIWI-${rideWord()}`+x.toast);say(`Vi har parkert ved KIWI! Nå kjører vi KIWI-${rideWord()}.`+x.say);}
}
// Home: the car can drive back and park where it started; after a moment the start screen comes back, with the car colours (once they are unlocked).
function parkAtHome(){toast('🏠 Hjemme!');say(arrivals>=1||kiwiUnlocked?`Vi er hjemme igjen! Vil du velge en ny farge på ${rideWord()}?`:'Vi er hjemme igjen!');homeAt=time+2.5;}
// Bøckmans veg 102: a visit to Ludvig.
// The first visit unlocks Ludvig, who then runs after the car (boy.js), an alternative to the rainbow trail on the start screen. Every visit
// puts him back behind the car (as every visit to KIWI puts the KIWI paint on), also when the trail, the bubbles or nothing was chosen at home.
function parkAtLudvig(){
 const first=!ludvigUnlocked,again=!first&&behind!=='ludvig';ludvigUnlocked=true;behind='ludvig';saveProgress();applyRewards();showRewards();const x=newUnlocks();
 if(first||x.taxi||x.hover)fx('reward');
 if(first){toast(`🧒 Du besøker Ludvig · Nå løper Ludvig etter ${rideWord()}!`+x.toast);say(`Du besøker Ludvig! Nå løper Ludvig etter ${rideWord()}. Du kan slå ham av og på hjemme.`+x.say);}
 else if(again){toast(`🧒 Du besøker Ludvig · Nå løper han etter ${rideWord()} igjen!`+x.toast);say(`Du besøker Ludvig! Nå løper Ludvig etter ${rideWord()} igjen.`+x.say);}
 else{toast('🏠 Du besøker Ludvig'+x.toast);say('Du besøker Ludvig!'+x.say);}
}
// Dalgård ishall and Rema 1000 count for the taxi (5 October 2026); they are remembered like KIWI and Ludvig.
function parkAtIshall(){ishallVisited=true;saveProgress();const x=newUnlocks();if(x.taxi||x.hover)fx('reward');toast('🏒 Framme ved Dalgård ishall'+x.toast);say('Vi er framme ved Dalgård ishall og idrettsparken!'+x.say);}
function parkAtRema(){remaVisited=true;saveProgress();const x=newUnlocks();if(x.taxi||x.hover)fx('reward');toast('🛒 Framme ved Rema 1000 Stavset'+x.toast);say('Vi er framme ved Rema 1000 på Stavset senter! Rundkjøringene tar oss videre til barnehagen.'+x.say);}
function parkAtBunnpris(){toast('🛒 Parkert ved Bunnpris');say('Vi har parkert ved Bunnpris på Ugla!');}
// Lianvannet: the turning circle by the water at the end of Vetle Vislies veg (data.lakeside, a parking place once the map
// is loaded). The big duck in the lake (world.js) rises out of the water as the car comes near.
let duckSeen=false,lakeVisit=false; // lakeVisit: the car has come to the lake (parkAtLake) and is still by it; see honkAtDuck
// Free driving counts visits too (3 October 2026): driving into a parking place (within 8 m of it) is a visit, as parking there is with the arrows;
// it counts again once the car has been 30 m away. Home and the kindergarten end the drive, so there the car must stop (brake) within 10 m;
// on the way in the game says so.
let freeAt=null,freeHint=null;
function freeVisits(){
 const x=free.car.x,z=free.car.z,away=n=>{const p=data.nodes[n];return p?Math.hypot(x-p[0],z-p[1]):Infinity;};
 if(freeHint&&away(freeHint)>30)freeHint=null;if(freeAt){if(away(freeAt)>30)freeAt=null;else return;}
 for(const [n,park] of [[kiwiParking,parkAtKiwi],[ludvigParking,parkAtLudvig],[ishallParking,parkAtIshall],[remaParking,parkAtRema],[bunnprisParking,parkAtBunnpris],[data.lakeside,parkAtLake]])
  if(away(n)<8){freeAt=n;park();return;}
 for(const n of [data.goal,data.start]){if(away(n)>=10)continue;
  if(free.car.speed<1){freeAt=n;speed=free.car.speed=0;if(n===data.goal)finish();else parkAtHome();return;}
  if(freeHint!==n){freeHint=n;toast(n===data.goal?'⚑ Brems for å parkere ved barnehagen':'🏠 Brems for å parkere hjemme');}}
}
function parkAtLake(){lakeVisit=true;toast('🦆 Framme ved Lianvannet');say('Vi er framme ved Lianvannet. Hei, and!');}
function watchDuck(){if(duckSeen||!world?.duck?.shown)return;duckSeen=true;toast('🦆 Se! En kjempeand i Lianvannet!');say('Se! En kjempestor and svømmer rundt i vannet!');}
// The rainbow trail, Ludvig, the running duck and the bubbles are alternatives behind the car: switching one on switches the others off; all may be off.
$('trail').onchange=e=>{fx('pick');behind=e.target.checked?'trail':behind==='trail'?'none':behind;saveProgress();applyRewards();showRewards();};
$('ludvig').onchange=e=>{fx('pick');behind=e.target.checked?'ludvig':behind==='ludvig'?'none':behind;saveProgress();applyRewards();showRewards();};
$('duckRunner').onchange=e=>{fx('pick');behind=e.target.checked?'duck':behind==='duck'?'none':behind;saveProgress();applyRewards();showRewards();};
// The duckling on the start card (12 November 2026): once found by the double duck, it has a row of its own under the small duck's for the rest of this visit
// (never saved). It follows the small duck whatever the ride, so ticking it puts the small duck behind the car too; unticked, the small duck runs alone.
// With Ludvig behind the car it follows him instead (25 November 2026), and ticking it keeps Ludvig.
$('duckling').onchange=e=>{fx('pick');ducklingOn=!!e.target.checked;if(ducklingOn&&!(behind==='ludvig'&&ludvigUnlocked))behind='duck';saveProgress();applyRewards();showRewards();};
$('bubbles').onchange=e=>{fx('pick');behind=e.target.checked?'bubbles':behind==='bubbles'?'none':behind;saveProgress();applyRewards();showRewards();};
$('hover').onchange=e=>{fx('pick');hoverOn=e.target.checked;saveProgress();applyRewards();showRewards();};
// The horn (the reward for the fourth trip): the button on the drive screen, or H. What you drive as says its own sound, and hops.
const HONK={car:'Tut tut!',cat:'Mjau!',dog:'Voff voff!',duck:'Kvakk kvakk!',rocket:'Sjuuuuu!',unicorn:'Ihihihi!',firetruck:'Ba-bu, ba-bu!',balloon:'Fffff!',trex:'RAAAAWR!',taxi:'Tut tut! Taxi!',pig:'Nøff nøff!',spider:'Krible, krable!'}; // the spider has no recording (music.horn('spider') is false), so the voice says it
// The horn plays the ride's own sound (a real recording, music.js HORNS); while it is not loaded yet, the voice says it (HONK).
function honk(){if(arrivals<HORN_AT||state==='inside')return; // also on the start screen (7 October 2026), to try each ride's horn while choosing
 world?.honk?.();const ride=rideOK(model)?model:'car';if(sound&&!music.horn?.(ride==='taxi'?'car':ride))say(HONK[ride]);if(ride==='duck')honkAtDuck();} // the taxi honks like the car (no recording of its own); the pig grunts (horn-pig.mp3), and the voice says "Nøff nøff!" only while that is not loaded
$('horn').onclick=honk;$('hornHome').onclick=honk;
// An easter egg (4 October 2026): visit the big duck in Lianvannet driving as the duck, and honk, and a duck runs after the car (duck-runner.js), one more
// alternative behind it on the start screen. It must be a visit (parkAtLake) and the horn must sound by the water (within 30 m of the turning circle, as in free
// driving, where 30 m away ends a visit). Every such honk puts the duck back behind the car, as every visit to Ludvig puts him back.
function atLake(){
 if(!lakeVisit)return false;const p=data.nodes[data.lakeside],c=state==='free'?free.car:position;if(!p||Math.hypot(c.x-p[0],c.z-p[1])>30){lakeVisit=false;return false;}return true;
}
// By the water the horn button shows (4 October 2026): the car stands at a choice of road there, where the button is otherwise hidden, and in free driving
// the brake and drift buttons take its corner, so the button moves up above them (style.css, body.at-lake).
function lakeHorn(){document.body.classList.toggle('at-lake',atLake());}
function honkAtDuck(){if(!atLake())return;duckHeard();}
// The double duck (7 October 2026): with the small duck already running after the car and the car driving as the duck, a honk at the big duck brings a smaller duck, a
// duckling, which follows the small one. It is no unlock: it is not saved (a reload, RE-ward and the rollback take it away), it has no place on the podium or the start
// card, and it is there only while the small duck (or, since 25 November 2026, Ludvig) is behind the car (switch them off and it goes, switch one on and it is back, for as long as the page is open).
function ducklingHeard(){if(ducklingOn)return;ducklingOn=ducklingFound=true;applyRewards();showRewards();toast('🐥 En enda mindre and følger etter den lille anda!');say('Kvakk kvakk! Nå følger en enda mindre and etter den lille anda!');}
function duckHeard(){
 const first=!duckUnlocked,again=!first&&behind!=='duck';if(!first&&!again){ducklingHeard();return;} // the small duck already runs: this honk is the double duck's
 duckUnlocked=true;behind='duck';saveProgress();applyRewards();showRewards();const x=newUnlocks();
 if(first||x.taxi||x.hover)fx('reward');
 if(first){toast(`🦆 Anda hørte tuta · Nå løper en liten and etter ${rideWord()}!`+x.toast);say(`Kvakk kvakk! Anda hørte tuta! Nå løper en liten and etter ${rideWord()}. Du kan slå den av og på hjemme.`+x.say);}
 else{toast(`🦆 Anda hørte tuta · Nå løper den etter ${rideWord()} igjen!`+x.toast);say(`Kvakk kvakk! Nå løper den lille anda etter ${rideWord()} igjen.`+x.say);}
}
// What the car is (the start screen's "Kjør som" row): the unlocked ones of car, cat, dog, duck and rocket.
for(const m of MODELS)$('model-'+m).onclick=()=>{fx('pick');switchRide(m);saveProgress();applyRewards();showRewards();};
$('music').onchange=e=>{musicOn=e.target.value==='on';saveSettings();if(musicOn&&sound)music.play();else music.stop();};
$('voice').onchange=e=>{voiceOn=e.target.value==='on';saveSettings();hush();if(voiceOn)voice?.load({force:true});voiceNote();};
$('cameraMode').onchange=e=>camMode=e.target.value;$('start').onclick=start;// Arriving at the kindergarten and starting over both lead to the start screen, with the car to choose (4 October 2026; before, "Kjør en gang til" started at once
// unless a new reward had come, and "Begynn turen på nytt" started at once in free driving).
$('again').onclick=()=>{reset();guardTap($('start'),600);};$('restart').onclick=()=>{$('menu').close();reset();};
$('deadEnds').onchange=e=>{showDeadEnds=e.target.value==='on';saveSettings();queue=[];if(active)planAhead();choicesStale=true;};
// Switching choosing ahead off drops any queued roads; the car then stops at the next junction again.
$('chooseAhead').onchange=e=>{chooseAhead=e.target.value==='on';saveSettings();if(!chooseAhead){queue=[];picked=null;}planKey='';if(active)planAhead();};
$('driveMode').onchange=e=>{if(!world)return;freeMode=e.target.value==='free';$('recoverCar').hidden=!freeMode;reset();$('menu').close();start();};
$('recoverCar').onclick=()=>{recoverFree();$('menu').close();};
for(const [id,action] of [['freeLeft','left'],['freeRight','right'],['freeBrake','brake'],['freeDrift','drift']]){const el=$(id);el.addEventListener('pointerdown',e=>{if(state!=='free')return;e.preventDefault();el.setPointerCapture?.(e.pointerId);heldPointers.set(e.pointerId,action);touch.add(action);el.classList.add('held');});const release=e=>{heldPointers.delete(e.pointerId);if(![...heldPointers.values()].includes(action)){touch.delete(action);el.classList.remove('held');}};for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,release);}
window.addEventListener('keydown',e=>{if($('menu').open)return;if(brushing){if(e.key==='Escape')stopBrushing();return;}
 const letter=(e.key||'').toLowerCase();if(letter==='h'&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')){honk();return;}if((letter==='x'||letter==='z')&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')){e.preventDefault();(state==='inside'?debugPodium:debugArrivals)(letter==='x'?1:-1);return;}
 const code=e.code||({' ':'Space',a:'KeyA',d:'KeyD',s:'KeyS',q:'KeyQ',Q:'KeyQ'}[e.key]||e.key);
 if(state==='free'){if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyS','Space'].includes(code)){e.preventDefault();keys.add(code);}if(code==='KeyQ'&&!e.repeat){e.preventDefault();recoverFree();}return;}
 if(e.key===' '&&!e.repeat){e.preventDefault();if(state==='intro')start();}const labels={ArrowLeft:'Venstre',ArrowRight:'Høyre',ArrowUp:'Rett frem',ArrowDown:'Snu'};if(state==='decision'){const match=choices.find(c=>directionInfo(c).label===labels[e.key]);if(match){e.preventDefault();choose(match.id,true);}}else if(state==='driving'&&aheadShown&&!e.repeat){const match=preview.list.find(c=>directionInfo(c,preview.h).label===labels[e.key]);if(match){e.preventDefault();queueChoice(match);}}});
window.addEventListener('keyup',e=>keys.delete(e.code||({' ':'Space',a:'KeyA',d:'KeyD',s:'KeyS'}[e.key]||e.key)));
window.addEventListener('blur',clearInputs);
document.addEventListener('visibilitychange',()=>{lastTime=performance.now();});
// On the start screen the card covers the left of the screen (on a phone, the bottom): the camera's picture is shifted so the car shows in the middle
// of the free part (world.js setViewShift).
function introShift(){const card=state==='intro'?ui.welcome:state==='finished'?ui.finish:null;if(!card||card.hidden)return [0,0];const r=card.getBoundingClientRect?.(),w=window.innerWidth,h=window.innerHeight;if(!r||!w||!h)return [0,0];
 if(r.right<w*.7)return [r.right/2,0];const top=80;return r.top-top>200?[0,h/2-(top+r.top)/2]:[0,0];}
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.045,Math.max(0,(now-lastTime)/1000));lastTime=now;time+=dt;if(!world)return;
 if(state==='inside'){if(!brushing){inside.update(dt,time);if(inside.meal?.active)tummyHud();}return;} // the world is not drawn while Sofia is inside the house
 if(state==='free'){if(!homeAt)travelled+=free.step(dt,freeInput());const c=free.car;speed=c.speed;position.set(c.x,free.altitude,c.z);const hx=Math.sin(c.yaw),hz=-Math.cos(c.yaw),slope=(carHeight(c.x+hx,c.z+hz)-carHeight(c.x-hx,c.z-hz))/2;heading.set(hx,slope,hz).normalize();$('freeDrift').classList.toggle('held',c.drifting);if(!homeAt)freeVisits();}
 if(state==='driving'&&active){const remaining=active.len-distance;
  // The limit at this point already includes braking for whatever lies ahead (planAhead); the car catches up to it at ACCEL and follows it down at DECEL, or BRAKE at most.
  if(!active.limits)planAhead();
  const target=Math.min(maxKmh/3.6,active.line.limit(active.limits,distance));speed=speed<target?Math.min(target,speed+ACCEL*dt):Math.max(target,speed-BRAKE*dt);
  const step=Math.min(remaining,speed*dt);distance+=step;travelled+=step;active.line.at(distance,position);active.line.tangent(distance,heading);if(distance>=active.len-.015)arrive();}
 if(state==='driving')renderPlan();
 cameraHeading.copy(heading);if(state==='free')cameraHeading.set(Math.sin(free.car.course),heading.y,-Math.cos(free.car.course)).normalize();
 // Stopped by Lianvannet, the camera turns from the road to the water and the big duck (the lake lies behind the car as it arrives).
 if(state==='decision'&&current===data.lakeside&&world.duck)cameraHeading.set(world.duck.centre[0]-position.x,0,world.duck.centre[1]-position.z).normalize();
 if(homeAt&&time>=homeAt){homeAt=0;if(state==='decision'&&current===data.start||state==='free')reset();}
 if(worldLayout&&Math.abs((world.cameraYaw?.()||0)-layoutYaw)>.02)layoutWorldChoices();nudge();world.setViewShift?.(...introShift());
 world.update(dt,position,cameraHeading,state==='driving'&&active&&active.line.reversing(distance)?-speed:speed,state==='intro'&&arrivals>=1?'introCar':(state==='intro'||travelled===0&&state==='decision')?'intro':state==='finished'?'arrived':camMode,state==='finished',time,heading);
 mapClock+=dt;if(mapClock>.16){mapClock=0;if(state!=='intro'&&state!=='finished')updateHud();watchDuck();lakeHorn();ludvigDoor();}
}
function gameState(){return {state,mode:freeMode?'free':'route',speedKmh:Math.round(speed*3.6),drifting:state==='free'&&free.car.drifting,position:[position.x,position.z],street:$('street').textContent,currentNode:current,remainingMetres:Math.round(remaining()),travelledMetres:Math.round(travelled),choices:state==='decision'?choices.map(e=>({id:e.id,direction:directionInfo(e).label,street:e.name,exitNumber:e.exitNumber,roundabout:!!e.roundaboutPlan,recommended:e.id===best?.id})):[],upcomingMetres:state==='driving'&&aheadShown?Math.round(active.len-distance+preview.ahead):null,upcoming:state==='driving'&&aheadShown?preview.list.map(e=>({id:e.id,direction:directionInfo(e,preview.h).label,street:e.name,exitNumber:e.exitNumber,roundabout:!!e.roundaboutPlan,recommended:e.id===preview.top?.id})):[],queued:queue.map(q=>({id:q.id,direction:q.label,street:q.name}))};}
function registerTools(){const m=document.modelContext;if(!m?.registerTool)return;const definitions=[{name:'read_drive_state',description:'Read the car state and currently offered road choices.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>gameState()},{name:'start_drive',description:'Start Sofia’s drive from home.',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:()=>{if(state!=='intro')throw new Error('The drive is already started');start();return gameState();}},{name:'choose_road',description:'Choose one of the offered roads at a junction, or while driving queue one of the upcoming roads (up to two junctions ahead).',inputSchema:{type:'object',properties:{edgeId:{type:'integer'}},required:['edgeId'],additionalProperties:false},execute:input=>{const ok=Number.isInteger(input?.edgeId)&&(state==='decision'?choose(input.edgeId,true):state==='driving'&&queueChoice({id:input.edgeId}));if(!ok)throw new Error('That road choice is not available');return gameState();}}];for(const def of definitions)try{Promise.resolve(m.registerTool(def)).catch(()=>{});}catch{}}
try{const response=await(globalThis.mapRequest||fetch('./map.json'));if(!response.ok)throw new Error('Kartet kunne ikke lastes');data=await response.json();if(!data.terrain)throw new Error('Terrengdata mangler');$('loading').textContent='Bygger husene og bakkene …';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));world=createWorld($('world'),data);carHeight=world.carHeight||((x,z)=>world.height(x,z)+.47);if(world.carHat){world.carHat.onBlow=()=>{fx('boing');toast('🎅 Oi! Der blåste nisselua av!');if(!voice?.speaking)say('Oi!');};world.carHat.onLand=()=>fx('pop');}free=createFreeDrive(data,carHeight);if(data.lakeside)parkingPlaces.add(data.lakeside);parkingPlaces.add(data.start);computeRoutes();computeOpenRoads();world.layStars?.(data.edges.filter(e=>!e.roundabout&&!e.roundaboutPlan).map(e=>{const box=[1e9,1e9,-1e9,-1e9];for(const n of e.path){const [x,z]=data.nodes[n];box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z);}return {path:e.path,box};}),starTaken);if(!optimal.has(data.start))throw new Error('Fant ikke en sammenhengende rute');applyRewards();reset();if(sound&&arrivals>=HORN_AT)music.preloadHorns?.();$('start').disabled=false;$('start').textContent='Kjør til barnehagen';$('loading').hidden=true;registerTools();requestAnimationFrame(animate);}catch(error){console.error(error);$('loading').hidden=false;$('loading').textContent='Spillet kunne ikke starte. Prøv å laste siden på nytt.';$('start').textContent='Last inn på nytt';$('start').disabled=false;$('start').onclick=()=>location.reload();}
