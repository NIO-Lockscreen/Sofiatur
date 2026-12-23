// Colours observed in road photographs; shapes/positions remain OSM footprints.
// Observation records and stable source identifiers: docs/building-references.md.
export const buildingStyles={
 '1036716365':{wall:'#8d806a',roof:'#4c5049',levels:1,height:2.25,flat:true,siding:true,source:'hallset89-aerial'},
 '186841247':{wall:'#f1f0e8',roof:'#656255',levels:3,height:8.5,gabled:true,roofRise:2.8,horizontalSiding:true,balconies:'south',source:'hallset89-aerial'},
 '186841219':{wall:'#f1f0e8',roof:'#656255',levels:3,height:8.5,gabled:true,roofRise:2.8,horizontalSiding:true,balconies:'west',source:'hallset89-aerial'},
 '140872528':{wall:'#e1e7e4',roof:'#43494b',levels:4,height:11.2,flat:true,source:'hallset89-aerial'},
 '186839677':{wall:'#e9e9df',roof:'#b86d49',levels:3,height:8.6,gabled:true,roofRise:2.7,horizontalSiding:true,source:'hallset89-aerial'},
 '187112208':{wall:'#72523e',roof:'#41433d',levels:2,siding:true,source:'user-home-neighbour'},
 '188005702':{wall:'#4a4234',roof:'#3e413b',levels:2,siding:true,source:'user-home-downhill'},
 '89233508':{wall:'#bda399',roof:'#56574e',levels:3,height:8.7,gabled:true,roofRise:3.1,sections:['#bda399','#b77b59','#c2a69a','#bb8361'],balconies:'south',source:'hallset84-listing'},
 '89233417':{wall:'#c9b493',roof:'#56574e',levels:3,height:8.7,gabled:true,roofRise:3.1,balconies:'south',source:'hallset84-courtyard-photo'},
 '186841243':{wall:'#e9e7df',roof:'#9a4a34',levels:3,height:8.5,gabled:true,roofRise:2.7,siding:true,source:'adolf2b-balcony-photo'},
 '187113250':{wall:'#40251f',roof:'#303237',levels:1,height:3.4,roofRise:3.2,siding:true,source:'user-home'},
 '1037053935':{wall:'#37241e',roof:'#303237',levels:1,height:2.8,siding:true,source:'user-home'},
 '89233532':{wall:'#ae9182',roof:'#4e5050',levels:2,height:7.1,flat:true,base:'low',brick:true,source:'svv-selsbakk'},
 '295892551':{wall:'#e5deca',roof:'#484a43',levels:3,height:8.6,source:'svv-byasen'},
 '189462751':{wall:'#eeeeea',roof:'#45494a',levels:2,siding:true,source:'svv-selsbakk'},
 '1036716388':{wall:'#b7aea9',roof:'#484a47',levels:2,siding:true,source:'svv-selsbakk'},
 '1036716389':{wall:'#b7aea9',roof:'#484a47',levels:2,siding:true,source:'svv-selsbakk'},
 '189462743':{wall:'#f1efdf',roof:'#414641',levels:2,siding:true,source:'svv-school-east'},
 '1036716586':{wall:'#ecebdc',roof:'#494c47',levels:2,siding:true,source:'svv-school-east'},
 '189457460':{wall:'#97452b',roof:'#404344',levels:2,siding:true,source:'svv-school-east'},
 '1036716218':{wall:'#f2f1e9',roof:'#484943',levels:2,siding:true,source:'svv-school-east'},
 '1036716464':{wall:'#e6e5da',roof:'#55574e',levels:2,siding:true,source:'svv-selsbakk'},
 '189462748':{wall:'#72786f',roof:'#414943',levels:2,siding:true,source:'svv-school-west'},
 '1036715927':{wall:'#72786f',roof:'#414943',levels:2,siding:true,source:'svv-school-west'},
 '89233446':{wall:'#bfc2b1',roof:'#55584d',levels:2,height:6.4,siding:true,source:'svv-school-west'},
 '186841234':{wall:'#f0eeea',roof:'#80543f',levels:2,siding:true,source:'svv-munkvoll'},
 '169707628':{wall:'#dbd8bd',roof:'#656659',levels:2,siding:true,source:'svv-byasen'},
 '1036716339':{wall:'#dbd8bd',roof:'#656659',levels:2,siding:true,source:'svv-byasen'},
 // Dalgårdstunet (2024): hus A light sand render, five storeys over the Extra shop; hus B gold-khaki cladding, four storeys.
 '1312240278':{wall:'#e8dcbb',roof:'#3b3f41',levels:5,height:16.4,flat:true,source:'dalgardstunet-prospekt'},
 '1312240279':{wall:'#b6a26b',roof:'#3b3f41',levels:4,height:13.4,flat:true,balconies:'south',source:'dalgardstunet-prospekt'},
 // The old house behind Bunnpris Ugla (user's photo): white vertical boards, dark red window frames, dark tiled gable
 // roof. The shop in front of it is modelled in stavset.js.
 '191198632':{wall:'#efeee7',roof:'#36312e',levels:2,siding:true,frame:'#8e2b27',gabled:true,roofRise:3.4,chimney:true,source:'bunnpris-photos'}
};

// Bøckmans veg, west of the Palermo lights (Statens vegvesen road image, feature Vegbilder_2025.2025-07-14T09.11.26_FV06650_S2D1_m03570_Planar_1,
// looking south-west from (1495, 147)): a red timber house with white-framed windows, a small canopy over the door and a black tiled roof with
// chimneys, and behind it a brown timber house with red-brown tiles. Matched by position and bearing; docs/building-references.md.
buildingStyles['169707663']={wall:'#9a3a33',roof:'#2b3331',levels:2,siding:true,gabled:true,chimney:true,canopy:true,source:'vegbilder-2025-07-14-m03570'};
buildingStyles['169707648']={wall:'#6a4034',roof:'#6b3f33',levels:2,horizontalSiding:true,gabled:true,chimney:true,source:'vegbilder-2025-07-14-m03570'};

// The county roads through Byåsen seen from the road authority's camera car (Statens vegvesen, Vegbilder, 14 July 2025, NLOD), beside the game from the same spot
// (22 December 2026). Only what could be told apart for certain: wall and roof colour, the direction of the boards, brick. [wall, roof, more]; s is the photo:
// b = FV6650 Byåsveien, k = FV6656 Bøckmans veg, and the metre mark. Which photo shows what: docs/building-references.md.
const ROAD_PHOTOS={
 '163743592':['#f1f0ec','#74503f',{levels:2,plain:true,s:'b3222'}],'169707593':['#dca33f','#75503f',{levels:2,siding:true,s:'b3222'}],'1036716258':['#dca33f','#75503f',{siding:true,door:'#ece9e0',s:'b3222'}],
 '189460021':['#ebe8de','#5c4c42',{levels:2,siding:true,s:'b3321'}],'189460006':['#ebe8de','#4a4644',{siding:true,s:'b3321'}],
 '89233458':['#8a3d2c','#7a4a3a',{plain:true,frame:'#efeee8',s:'b3591'}],'1086167649':['#7d5a49','#9a9d9c',{brick:true,frame:'#efeee8',s:'b3598'}],'1086167650':['#332b28','#45423f',{siding:true,frame:'#efeee8',s:'b3632'}],
 '169707641':['#8f3a35','#7a4a3c',{horizontalSiding:true,s:'b3591'}],'186837291':['#dddbd2','#4b4f49',{s:'b3698'}],'186837298':['#e9e6de','#6f4c3e',{horizontalSiding:true,s:'b3718'}],
 '160643431':['#b5c1c9','#57463c',{siding:true,s:'b4935'}],'160643391':['#b5c1c9','#57463c',{siding:true,s:'b4935'}],'160643456':['#3d352f','#5a4a3e',{siding:true,s:'b5035'}],'160643332':['#e3e0d8','#6a5648',{siding:true,s:'b5035'}],
 '181024619':['#e8e6df','#5f5049',{s:'b5613'}],'105218791':['#b4b7ba','#5b5f60',{levels:3,flat:true,s:'b2886'}],'646058753':['#3a322d','#45484a',{flat:true,siding:true,s:'b2886'}],
 '189457555':['#eeede8','#8b9092',{levels:2,horizontalSiding:true,s:'k1549'}],'189457583':['#eae9e3','#4b4d4f',{siding:true,s:'k1549'}],'189457553':['#eeede7','#3b3a38',{plain:true,s:'k1570'}],
 '189457629':['#edebe5','#7b4a39',{horizontalSiding:true,s:'k1670'}],'189462758':['#7d4a36','#5b4a40',{siding:true,door:'#eeece4',s:'k1670'}],'1036716450':['#d9d7ce','#4a4644',{siding:true,s:'k1670'}],
 '189462777':['#edebe5','#4a4745',{horizontalSiding:true,s:'k1690'}],'189462756':['#e6e5e0','#4a4745',{horizontalSiding:true,s:'k1690'}],
 '189462757':['#8b9182','#6b6259',{siding:true,door:'#e9e7df',s:'k1730'}],'1036716149':['#7c8674','#4a4745',{siding:true,s:'k1730'}],
 '189457419':['#aab5c2','#4c4a4b',{levels:2,siding:true,trim:'#f3f1e9',s:'k1750'}],'189457488':['#ecebe5','#7b5a4a',{s:'k1750'}],
 // two new blocks at Stavset, whitewashed brick over a pale brick ground floor; bays: [wall of the footprint, from, to] in metres, brown boards round the stairs (sight lines from two photos)
 '1424849198':['#f1f0ea','#4a4442',{levels:5,plain:true,flat:true,frame:'#5b332a',ground:'#d3c1b6',bay:'#94523d',bays:[[6,11,14.6]],s:'b5534'}],'1424849197':['#f1f0ea','#4a4442',{levels:5,plain:true,flat:true,frame:'#5b332a',ground:'#d3c1b6',bay:'#94523d',bays:[[4,14.3,18.5]],s:'b5553'}],
 '1424849196':['#f1f0ea','#4a4442',{levels:5,plain:true,flat:true,frame:'#5b332a',ground:'#d3c1b6',s:'b5452'}],'1424849199':['#f1f0ea','#4a4442',{levels:5,plain:true,flat:true,frame:'#5b332a',ground:'#d3c1b6',s:'b5452'}],'1424849149':['#f1f0ea','#4a4442',{levels:4,plain:true,flat:true,frame:'#5b332a',upperWall:'#5f4640',upperPart:.24,s:'b5492'}],
 // Bygger'n Stavset: dark red under a deep white roof edge
 '466342862':['#8a3b31','#8d908f',{plain:true,flat:true,upperWall:'#eceae4',upperPart:.3,sokkel:'#8a3b31',s:'b5492'}],
 '189462781':['#dcd7c9','#6d5f56',{horizontalSiding:true,s:'k1831'}],'189462753':['#dcd7c9','#6b5c52',{s:'k1831'}],'189457400':['#4b3b31','#35322f',{siding:true,s:'k1831'}],
 '189457452':['#cfccd2','#45403f',{levels:2,siding:true,s:'k1890'}],'1036715868':['#e6e4dc','#3b3431',{horizontalSiding:true,s:'k1891'}],'189462740':['#dfddd5','#3b3431',{horizontalSiding:true,s:'k1891'}]
};
// The rows of houses along Byåsveien north of Stavset (metre 4583 to 4815) are all alike: pale blue-grey boards, white barge boards, dark brown-grey tiles.
for(const n of [197,198,199,200,201,204,205,206,207,208,209,212,213,214,215,216,217,221,222,223,224,225,226])ROAD_PHOTOS['160674'+n]=['#c2c9cc','#4c4541',{siding:true,trim:'#f3f1e9',s:'b4583'}];
for(const [id,[wall,roof,{s,...more}]] of Object.entries(ROAD_PHOTOS))buildingStyles[id]={wall,roof,...more,source:'vegbilder-2025-07-14-'+s};

// Roof colours and a few roof shapes judged by eye while looking at the Esri World Imagery aerial photo (30 September 2026) along the main
// trip and the Stavset detour: D black/dark grey, G light grey, R red-orange tile, B brown. The photo was only looked at, nothing was
// traced or sampled from it. Buildings with a photo-matched record above or in junction-observations.js keep that record; garages
// take their house's roof (house-looks.js). Which buildings and what was changed: docs/junction-buildings.md.
const EYE_ROOFS={D:'#3a3e40',G:'#858a8c',R:'#9a4a34',B:'#6a5242'};
const roofsByEye={
 D:['181024605','188005889','188005894','1037053404','154609884','188006986','1037053611','1037053559','190519360','188007028','190519287','190519285','190519355','190519333','188007029','188007922','190519372','191187594','188008410','191314920','191190928','191190933','1037054079','191187648','191187560','191187566','191319201','191314960','191198628','191188457','191187579','191190968','1219894794','1219894793','1219894792','191319195','191319128','191320646','m300849953','191320601','1037054293','191360410','191360353','191198624','191198631','1037054019','191198635','191360448','1036715642','1036715640','221087550','221092510','186837281','1036715620','1036715661','221092507','1036715660','m300766685','m300842459','930791644','930791642','930791641','186839228'],
 G:['190519302','196781636','190519337','1037053609','188005877','188005904','181024636','188007017','188006999','191187561','191187636','188009364','188008367','191187644','191319205','190258430','1037054006','1037054008','1037054009','190258422','191320613','221087506','186839162'],
 R:['188005888','188007148','1037053118','188007150','191198686','191187641','191198684','441033021','191198627','455267660','1037053414','1037053723','191320625','191360469','186841244'],
 B:['191314918','191187567','191187580','191187574','191187576','191319137','1037053686','191198608','191320623','191320563','221087517']
};
for(const [letter,ids] of Object.entries(roofsByEye))for(const id of ids)if(!(id in buildingStyles))buildingStyles[id]={roof:EYE_ROOFS[letter],source:'aerial-esri-2026-09-30'};
// Seen as pitched, not flat (the type tag says nothing); seen as a flat light roof.
Object.assign(buildingStyles['191314918'],{roofShape:'gabled'});Object.assign(buildingStyles['221087506'],{flat:true,roofShape:'flat'});

// Two chargers at the head of the parking bays on the car park's south-west edge, between bays, 8 m from Drivhusvegen's
// centre line. They used to stand in Drivhusvegen itself, where the car drives in to KIWI.
export const KIWI_CHARGERS=[[777.7,217.9],[780.4,222.5]];
export function addKiwi({T,scene,building,height,bucket,tri,quad,box,groundPoly,ribbon}){
 const p=building.p.slice(0,-1),b=bucket(813,194);
 const y=Math.max(...p.map(v=>height(...v)))+.15,top=y+6.8;
 // Measured from the air (22 December 2026): 6.8 m high towards the car park, and from 18 m short of the back the roof slopes down to 3.5 m there. t: metres from the back wall.
 const ramp=18.4,back=x=>(x[0]-p[0][0])*AX[0]+(x[1]-p[0][1])*AX[1],topAt=x=>top-Math.max(0,ramp-Math.max(0,back(x)))*3.35/ramp,AX=(()=>{const l=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]);return [(p[1][0]-p[0][0])/l,(p[1][1]-p[0][1])/l];})();
 const centre=p.reduce((a,v)=>[a[0]+v[0]/p.length,a[1]+v[1]/p.length],[0,0]);
 // Silver flat roof and anthracite vertical cladding match the 2017 aerial reference.
 for(let i=0;i<p.length;i++){
  const a=p[i],c=p[(i+1)%p.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;
  let nx=-dz,nz=dx;if(nx*((a[0]+c[0])/2-centre[0])+nz*((a[1]+c[1])/2-centre[1])<0){nx=-nx;nz=-nz;}
  const v=(d,h,offset=.07)=>[a[0]+dx*d+nx*offset,h,a[1]+dz*d+nz*offset];
  quad(b,[a[0],height(...a)-.4,a[1]],[c[0],height(...c)-.4,c[1]],[c[0],y+.2,c[1]],[a[0],y+.2,a[1]],'#b5b5af');
  const tops=[0,...(()=>{const f=(ramp-back(a))/((back(c)-back(a))||1e9);return f>0&&f<1?[f*len]:[];})(),len],up=d=>topAt([a[0]+dx*d,a[1]+dz*d]);
  for(let k=1;k<tops.length;k++){const s=tops[k-1],e=tops[k];quad(b,v(s,y,0),v(e,y,0),v(e,up(e),0),v(s,up(s),0),'#292f30');quad(b,v(s,up(s)-.08,.14),v(e,up(e)-.08,.14),v(e,up(e)+.17,.14),v(s,up(s)+.17,.14),'#d4d9d8');}
  // Front has a long clerestory; parking-side entrance has full-height glass.
  if(i===0)quad(b,v(10,y+3.5),v(len-8,y+3.5),v(len-8,y+4.5),v(10,y+4.5),'#8cabb0');
  if(i===1)quad(b,v(1,y+.22),v(len-2,y+.22),v(len-2,y+3.65),v(1,y+3.65),'#587580');
  for(let d=.6;d<len;d+=.75)quad(b,v(d,y+.2,.09),v(d+.045,y+.2,.09),v(d+.045,up(d)-.2,.09),v(d,up(d)-.2,.09),'#373d3d');
  if(i===1){for(let d=1;d<len-2;d+=2.7)quad(b,v(d,y+.2,.15),v(d+.09,y+.2,.15),v(d+.09,y+3.8,.15),v(d,y+3.8,.15),'#c0c8c7');}
  if(i===0||i===1){
   const along=i===0?len-4.6:5.5;
   const textureCanvas=document.createElement('canvas');textureCanvas.width=768;textureCanvas.height=192;const ctx=textureCanvas.getContext('2d');
   ctx.fillStyle='#252b2b';ctx.fillRect(0,0,768,192);ctx.fillStyle='#8dc63f';ctx.font='900 135px Arial';ctx.textAlign='center';ctx.fillText('KIWI',305,139);ctx.fillStyle='#ffffff';ctx.font='bold 40px Arial';ctx.fillText('mini',660,86);ctx.fillText('pris',660,132);
   const tex=new T.CanvasTexture(textureCanvas);tex.colorSpace=T.SRGBColorSpace;
   const sign=new T.Mesh(new T.PlaneGeometry(7.3,1.8),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));sign.name='KIWI facade sign';sign.position.set(...v(along,top-1.15,.2));sign.rotation.y=Math.atan2(nx,nz);scene.add(sign);
   quad(b,v(i===0?len-9:1,y,.19),v(i===0?len-8.5:1.5,y,.19),v(i===0?len-6.8:3.2,y+3.6,.19),v(i===0?len-7.3:2.7,y+3.6,.19),'#77b52f');
  }
 }
 // the roof: level, then the slope down to the back
 {const cross=(s,e)=>{const f=(ramp-back(s))/(back(e)-back(s));return [s[0]+(e[0]-s[0])*f,s[1]+(e[1]-s[1])*f];},m=cross(p[0],p[1]),n=cross(p[3],p[2]),R=v=>[v[0],topAt(v)+.1,v[1]];quad(b,R(m),R(p[1]),R(p[2]),R(n),'#cbd0cd');quad(b,R(p[0]),R(m),R(n),R(p[3]),'#c3c8c5');}
 // Solar grid sits entirely inside the real trapezoidal building outline.
 const a=p[0],u=[(p[1][0]-a[0])/43.64,(p[1][1]-a[1])/43.64],v=[u[1],-u[0]];
 const roofPoint=(x,z,h)=>[a[0]+u[0]*x+v[0]*z,h,a[1]+u[1]*x+v[1]*z];
 for(let x=21;x<38;x+=3.4)for(let z=3;z<25;z+=2.6){quad(b,roofPoint(x,z,top+.24),roofPoint(x+3,z,top+.24),roofPoint(x+3,z+2.15,top+.62),roofPoint(x,z+2.15,top+.62),'#3b526b');quad(b,roofPoint(x+1.48,z,top+.26),roofPoint(x+1.53,z,top+.26),roofPoint(x+1.53,z+2.15,top+.64),roofPoint(x+1.48,z+2.15,top+.64),'#adb9c1');}
 // OSM surface parking polygon 526443211, not a guessed plaza.
 const parking=[[773.2,213.6],[789.5,241.9],[798.8,235.9],[798.6,230.3],[803.3,227.7],[789.7,204.1],[784.8,195.8],[780,198.3],[785.1,207.1]];
 groundPoly(parking,'#666d70',.44);
 for(let i=0;i<6;i++){const x=777.3+i*2.7*.5,z=215+i*2.7*.86;ribbon([[x,z],[x+4.5,z-2.6]],.13,'#e8e9df',.48);}
 for(const [x,z] of KIWI_CHARGERS){box(b,x,height(x,z)+.9,z,.6,1.6,.45,'#343e3d');box(b,x,height(x,z)+1.27,z,.61,.52,.46,'#8abd39');}
 return {bounds:[773,170,838,242]};
}
