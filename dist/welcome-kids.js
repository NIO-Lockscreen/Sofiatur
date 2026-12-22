// Three children at Skjermvegen barnehage (22 December 2026): they stand where the car parks and wave as it comes, and when Sofia has arrived they jump and cheer with her.
// They are Ludvig's and Sofia's own models (boy.js, girl.js) in other clothes, built the first time the car comes near, so they cost nothing before that.
import {createBoyModel} from './boy.js';
import {createGirlModel} from './girl.js';
import {mergeModel} from './merge.js';
const LOOKS=[{girl:true,at:[-3.1,-4.6],dress:{'#6b4226':'#e3b45a','#e5528f':'#f2b91f','#8e4fd0':'#2f9e8f','#b98cf0':'#8fded0','#6a3fb0':'#d1453b','#ff8cc0':'#2f9e8f'}},
 {girl:false,at:[-1.7,-6.1],dress:{'#f1c3a0':'#8a5a3c','#b98a4e':'#231a16','#2f7fd6':'#3b9a43','#f6d34a':'#ffffff','#e8453c':'#f3c531'}},
 {girl:true,at:[3.3,-5],dress:{'#f4cba9':'#e2a878','#6b4226':'#2b1d18','#e5528f':'#e8583e','#8e4fd0':'#2e5fb8','#b98cf0':'#9cc3f5','#6a3fb0':'#f3c531','#ff8cc0':'#ffd93d'}}];
// at: the parking place [x, z]; dir: the way the car comes in [x, z] (unit); ground(x, z).
export function createWelcomeKids({T,scene,at,dir,ground,scale=1.45,near=170}){
 let kids=null,joy=0;const across=[-dir[1],dir[0]];
 function build(){kids=LOOKS.map((look,i)=>{const model=(look.girl?createGirlModel:createBoyModel)(T),seen=new Set();model.group.traverse(o=>{const m=o.material;if(!m||seen.has(m)||!m.color)return;seen.add(m);const to=look.dress['#'+m.color.getHexString()];if(to)m.color.set(to);});
   mergeModel(T,model.group);const x=at[0]+across[0]*look.at[0]-dir[0]*look.at[1],z=at[1]+across[1]*look.at[0]-dir[1]*look.at[1],y=ground(x,z);
   const g=model.group;g.name='Barnehagebarn';g.scale.setScalar(scale);g.position.set(x,y,z);g.traverse(o=>{if(o.isMesh)o.castShadow=o.scale.length()>.1||o.geometry.attributes.position.count>60;});scene.add(g);return {model,x,y,z,i};});}
 function update(dt,pos,time,finished){const d=Math.hypot(pos.x-at[0],pos.z-at[1]);if(d>near){if(kids)for(const k of kids)k.model.group.visible=false;return;}if(!kids)build();
  joy+=((finished?1:0)-joy)*(1-Math.exp(-dt*5));const wave=Math.min(1,Math.max(0,(70-d)/20));
  for(const k of kids){const g=k.model.group;g.visible=true;k.model.update(dt,0,time+k.i*1.7,wave);const jump=Math.abs(Math.sin(time*5.2+k.i*1.1))*joy;g.position.y=k.y+jump*.5;if(joy>.05){const [l,r]=k.model.arms;l.rotation.z=-2.5*joy+Math.sin(time*11+k.i)*.25;r.rotation.z=2.5*joy-Math.sin(time*11+k.i)*.25;}
   const want=Math.atan2(-(pos.x-k.x),-(pos.z-k.z));let turn=want-g.rotation.y;turn=Math.atan2(Math.sin(turn),Math.cos(turn));g.rotation.y+=turn*(1-Math.exp(-dt*4));}}
 return {update,get kids(){return kids;}};
}
