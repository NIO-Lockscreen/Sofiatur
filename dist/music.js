// Soothing background music, generated with Web Audio: soft pad chords, a low bass and a
// music-box melody in F major pentatonic. No audio files for the music; silent where Web Audio is missing.
// The horn's sound effects (3 October 2026; the pig's on 5 October): real recordings, one per ride, instead of the voice saying "Tut tut!" (CC0, from Freesound; sources
// and what was done to them in docs/sounds.md).
export const HORNS={car:'sounds/horn-car.mp3',cat:'sounds/horn-cat.mp3',dog:'sounds/horn-dog.mp3',duck:'sounds/horn-duck.mp3',rocket:'sounds/horn-rocket.mp3',
 unicorn:'sounds/horn-unicorn.mp3',firetruck:'sounds/horn-firetruck.mp3',balloon:'sounds/horn-balloon.mp3',trex:'sounds/horn-trex.mp3',pig:'sounds/horn-pig.mp3'};
export function createMusic({fetch=globalThis.fetch,horns:files=HORNS}={}){
 const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!Context)return {play(){},stop(){},duck(){},preloadHorns(){},horn(){return false;},effect(){}};
 const beat=60/66,level=.75;
 // Fmaj7 Dm7 Bbmaj7 C | Fmaj7 Am7 Bbmaj7 Csus4, one chord per bar.
 const chords=[[53,57,60,64],[50,53,57,60],[46,50,53,57],[48,52,55,60],[53,57,60,64],[45,48,52,55],[46,50,53,57],[48,53,55,60]];
 const scale=[65,67,69,72,74,77,79,81,84],rhythms=[[0,1,2,3],[0,2,3],[0,1.5,2,3],[0,2],[0,1,2],[0,3],[0,.5,1,2]];
 const hz=m=>440*2**((m-69)/12);
 let ctx=null,master,dry,wet,timer=null,wanted=false,bar=0,nextBar=0,note=3,seed=7;
 const random=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
 function setup(){
  ctx=new Context();master=ctx.createGain();master.gain.value=0;const soften=ctx.createBiquadFilter();soften.type='lowpass';soften.frequency.value=5200;
  const limiter=ctx.createDynamicsCompressor();master.connect(soften).connect(limiter).connect(ctx.destination);
  dry=ctx.createGain();dry.gain.value=.8;dry.connect(master);
  // Room: a short stereo noise tail, plus a slow echo on the melody.
  const reverb=ctx.createConvolver(),length=Math.floor(ctx.sampleRate*2.8),impulse=ctx.createBuffer(2,length,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=impulse.getChannelData(c);for(let i=0;i<length;i++)d[i]=(Math.random()*2-1)*(1-i/length)**3;}
  reverb.buffer=impulse;wet=ctx.createGain();wet.gain.value=.45;wet.connect(reverb).connect(master);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();else if(wanted)wake();});
  // iOS can interrupt audio (calls, other apps); the next touch resumes it.
  for(const type of ['pointerdown','pointerup','touchend','click'])document.addEventListener(type,()=>{if(wanted&&ctx.state!=='running')wake();},{passive:true}); // Safari on the iPad counts the lifting of a finger as the gesture, not its touching down (22 December 2026)
 }
 // resume() returns a promise (undefined in old Safari) that may reject, e.g. with no gesture yet; swallow that so it is never an unhandled rejection (11 November 2026).
 const wake=()=>{try{ctx.resume()?.catch?.(()=>{});}catch{}},hush=()=>{try{ctx.suspend()?.catch?.(()=>{});}catch{}};
 function tone(freq,start,length,peak,{type='sine',attack=.02,release=1.2,cutoff=0,echo=0}={}){
  const osc=ctx.createOscillator(),env=ctx.createGain();osc.type=type;osc.frequency.value=freq;
  env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(peak,start+attack);env.gain.setTargetAtTime(0,start+length,release/4);
  let out=osc;if(cutoff){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cutoff;out=osc.connect(f);}
  out.connect(env);env.connect(dry);if(echo){const send=ctx.createGain();send.gain.value=echo;env.connect(send).connect(wet);}
  osc.start(start);osc.stop(start+length+release*1.6);
 }
 function scheduleBar(time){
  const chord=chords[bar%chords.length],length=beat*4;
  for(const m of chord)for(const detune of [-4,4]){tone(hz(m)*2**(detune/1200),time,length,.022,{type:'triangle',attack:1.4,release:2.4,cutoff:1100,echo:.9});}
  tone(hz(chord[0]-12),time,length*.9,.07,{type:'triangle',attack:.08,release:1.6,cutoff:420,echo:.3});
  // Music box: a gentle random walk, landing on a chord tone at the start of each bar; every eighth bar rests.
  if(bar%8!==7)for(const at of rhythms[Math.floor(random()*rhythms.length)]){
   if(at===0){const tones=scale.map((m,i)=>[m,i]).filter(([m])=>chord.some(c=>(c-m)%12===0));note=tones.reduce((a,b)=>Math.abs(b[1]-note)<Math.abs(a[1]-note)?b:a)[1];}
   else note=Math.max(1,Math.min(scale.length-2,note+[-2,-1,-1,1,1,2][Math.floor(random()*6)]));
   const start=time+at*beat,f=hz(scale[note]);
   tone(f,start,.05,.05,{attack:.008,release:2.2,echo:.8});tone(f*2,start,.03,.012,{attack:.005,release:1.1,echo:.8});
  }
  bar++;
 }
 function tick(){while(nextBar<ctx.currentTime+1.2){scheduleBar(nextBar);nextBar+=beat*4;}}
 function fade(to,seconds){const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setValueAtTime(master.gain.value,now);master.gain.linearRampToValueAtTime(to,now+seconds);}
 // The horns: loaded (fetched and decoded) when first wanted, from a tap (iOS only starts audio after a gesture); played straight to the speakers, past
 // the music's filter, one at a time. horn(name) is false while that clip is not loaded (yet), or failed to load: the game then says the word.
 const horns=new Map();let hornOut=null,hornSource=null;
 function hornContext(){if(!ctx)setup();if(ctx.state!=='running')wake();if(!hornOut){hornOut=ctx.createGain();hornOut.gain.value=.9;hornOut.connect(ctx.destination);}return ctx;}
 // A failed download or decode is no longer final (11 November 2026): a later press (or preloadHorns) tries again, at most once every RETRY ms (so a missing file is not
 // fetched on every press) and never with two requests in flight for one clip (null = in flight). horn() stays false until the clip is loaded, so the voice still says the word.
 const failedAt=new Map(),RETRY=5000;
 function loadHorn(name){const v=horns.get(name);if(!files[name]||v===null||v||(v===false&&Date.now()-failedAt.get(name)<RETRY))return;horns.set(name,null);
  fetch(files[name]).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();}).then(data=>new Promise((ok,no)=>ctx.decodeAudioData(data,ok,no))).then(b=>horns.set(name,b),()=>{failedAt.set(name,Date.now());horns.set(name,false);});}
 // Little sounds for bedtime in the house (4 November 2026, as in Sofia's space game): a lullaby when she goes to bed (the start of Brahms' Wiegenlied, in F like
 // the music), a sparkle when she wakes up or a comet is caught, and a pop for a tap on something in the dream. Sine tones straight to the speakers, like the horns.
 // A boing (9 November 2026) each time she lands jumping on the sofa bed.
 let fxOut=null;
 function fx(freq,delay,length,peak,to=freq,type='sine',attack=.015){const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(to!==freq)o.frequency.exponentialRampToValueAtTime(to,t+length);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+length);o.connect(g).connect(fxOut);o.start(t);o.stop(t+length+.05);}
 const LULLABY=[[440,0],[440,.36],[523.25,.72],[440,1.3],[440,1.66],[523.25,2.02],[440,2.6],[523.25,2.96],[698.46,3.32],[659.26,3.9],[587.33,4.26],[587.33,4.62],[523.25,4.98]];
 // Game sounds (11 November 2026), synthesized like the rest, all in F major, soft sine/triangle: tap (road arrow: C6 F6), pick (start card: a faint blip), door (ding-dong A5 F5),
 // reward (a secret: C6 F6 A6 and a sparkle) and fanfare (arrival: three star notes at .15/.45/.75 s, then an F-A-C-F run into an F chord with sparkle). Each entry is [freq,delay,length,peak,type].
 const sound=(f,d,l,p,type='sine')=>{fx(f,d,l,p,f,type,.01);if(type==='sine'&&p>.03)fx(f*2,d,l*.7,.012,f*2,'sine',.01);};
 const SOUNDS={tap:[[1046.5,0,.07,.06],[1396.9,.06,.07,.06]],pick:[[880,0,.09,.04]],door:[[880,0,.3,.06],[698.46,.3,.4,.06]],
  reward:[[1046.5,0,.35,.05],[1396.9,.14,.35,.05],[1760,.28,.35,.05],[2093,.45,.25,.02],[2793.8,.52,.25,.02],[3520,.59,.25,.02]],
  fanfare:[[698.46,.15,.5,.05],[880,.45,.5,.05],[1046.5,.75,.5,.05],[698.46,1.05,.18,.045],[880,1.11,.18,.045],[1046.5,1.17,.18,.045],[1396.9,1.23,.18,.045],
   [349.23,1.29,.88,.035,'triangle'],[440,1.29,.88,.035,'triangle'],[523.25,1.29,.88,.035,'triangle'],[698.46,1.29,.88,.035,'triangle'],[1760,1.35,.2,.02],[2093,1.41,.2,.02],[2793.8,1.47,.2,.02]]};
 // The stars on the road (22 December 2026, road-stars.js): star0 to star7, up the scale the music is in, soft and short, for they can come six a second.
 [698.46,783.99,880,1046.5,1174.66,1396.91,1567.98,1760].forEach((f,i)=>{SOUNDS['star'+i]=[[f,0,.32,.042],[f*1.5,.07,.22,.016]];});
 // Mealtime and tooth brushing (23 November 2026): a happy «nam», the click of the tube, the pump's beeps, a soft brushing sound, toothpaste, rinsing,
 // and ding0..ding15, a note higher for each clean tooth (C major from C5).
 Object.assign(SOUNDS,{nam:[[330,0,.12,.07],[392,.14,.15,.06]],click:[[1500,0,.035,.025,'square'],[950,.05,.05,.022,'square']],beep:[[1760,0,.13,.05]],pumpdone:[[1760,0,.13,.05],[1760,.24,.13,.05],[1760,.48,.13,.05]],
  scrub:[[2400,0,.05,.012,'triangle'],[1900,.06,.05,.01,'triangle']],squeeze:[[230,0,.3,.05,'triangle'],[180,.12,.25,.03,'triangle']],rinse:[[240,.3,.12,.04],[280,.52,.12,.04],[320,.74,.12,.04],[360,.96,.12,.04]]});
 // The white mobile (25 November 2026): two soft blips when it opens, a rising tone when an order is sent, and the doorbell when the food comes.
 // The robot vacuum (26 November 2026): a low hum while it runs (again every half second) and a little tune when it starts and stops; the slurp is below.
 Object.assign(SOUNDS,{vacuum:[[98,0,.5,.014,'sawtooth'],[196,0,.5,.006,'triangle']],robot:[[523,0,.13,.045],[659,.09,.13,.045],[784,.18,.13,.045]]});
 Object.assign(SOUNDS,{phone:[[1175,0,.07,.035],[1567,.09,.07,.035]],order:[[880,0,.12,.04],[1320,.1,.14,.035]],doorbell:[[659,0,.75,.07],[1318,0,.4,.014],[523,.42,.75,.07],[1046,.42,.4,.014]]});
 [0,2,4,5,7,9,11,12,14,16,17,19,21,23,24,26].forEach((s,i)=>{SOUNDS['ding'+i]=[[523.25*2**(s/12),0,.3,.045]];});
 return {
  effect(name){hornContext();if(!fxOut){fxOut=ctx.createGain();fxOut.gain.value=.9;fxOut.connect(ctx.destination);}
   if(name==='lullaby')LULLABY.forEach(([f,d],i)=>{fx(f,d,i===12?1.2:.62,.05);fx(f*2,d,.4,.012);});
   else if(name==='sparkle')[1319,1568,2093].forEach((f,i)=>fx(f,i*.05,.16,.05));
   else if(name==='pop')fx(520,0,.09,.08,1150);
   else if(name==='boing')fx(210,0,.42,.07,640);
   else if(name==='slurp')fx(240,0,.16,.05,900); // a dish sucked up by the robot vacuum
   else if(name==='glugg')[0,.22,.44].forEach((d,i)=>{fx(260-i*25,d,.13,.06,150);fx(520-i*50,d+.02,.06,.015,300);}); // three soft gulps from the glass (24 November 2026)
   else if(Array.isArray(SOUNDS[name]))for(const [f,d,l,p,t] of SOUNDS[name])sound(f,d,l,p,t);},
  preloadHorns(){hornContext();for(const name in files)loadHorn(name);},
  horn(name){hornContext();const b=horns.get(name);if(!b){loadHorn(name);return false;}try{hornSource?.stop();}catch{}const s=ctx.createBufferSource();s.buffer=b;s.connect(hornOut);s.start();hornSource=s;return true;},
  // Call from a tap or click: browsers only start audio after a user gesture.
  play(){wanted=true;if(!ctx)setup();wake();fade(level,2.5);if(!timer){nextBar=Math.max(nextBar,ctx.currentTime+.1);tick();timer=setInterval(tick,300);}},
  stop(){if(!ctx||!wanted)return;wanted=false;fade(0,1);clearInterval(timer);timer=null;setTimeout(()=>{if(!wanted)hush();},1200);},
  // Lower the music while the voice speaks.
  duck(on){if(ctx&&wanted)fade(on?level*.35:level,on?.25:1.2);}
 };
}
