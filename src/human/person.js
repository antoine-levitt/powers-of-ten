// Block coordinates are metres. The figure is drawn in millimetres. A
// wet pore owns a separate molecular origin at the centre of its opening.
const picnic={x:-2.1,y:-6.05};
const palmCentre={x:picnic.x+.4095,y:picnic.y+.008};
const fingerTips=[[409.5,95,0],[361,67,-.31],[387,86,-.11],[434.5,86,.1],[474,22,.75]]
  .map(([x,y,a],i)=>({x,y,a,seed:[0,-2,-1,1,2][i],point:{x:picnic.x+x*.001,y:picnic.y+y*.001}}));
const fingertip=fingerTips[0].point;
const onPicnic=(x,y)=>({x:picnic.x+x/1000,y:picnic.y+y/1000});
// At the centre of a water oxygen in the example grass cell. Retain
// its sub-nanometre offset so a straight zoom reaches the nucleus.
const lawnPoint={x:-2.94500000019764,y:-5.91500000028036};
const coronaryPoint=onPicnic(1,-449),lungPoint=onPicnic(-123,-476);
const chestViews=[
  ['lung','Lung',lungPoint,.32,'lungs respiratory system chest breathing'],
  ['trachea','Trachea',onPicnic(-33,-568),.14,'windpipe airway bronchus'],
  ['heart','Heart',coronaryPoint,.21,'cardiac circulation chest'],
  ['coronary','Coronary artery',coronaryPoint,.021,'heart blood vessel'],
  ['alveolus','Alveolus',onPicnic(-122.9,-476),.00062,'alveoli air sac gas exchange'],
  ['capillary','Capillary',lungPoint,.00015,'lung blood vessel gas exchange'],
  ['redCell','Red blood cell',coronaryPoint,.000022,'erythrocyte blood cells'],
  ['plasma','Blood plasma',onPicnic(.996,-448.996),.000013,'blood fluid'],
  ['haemoglobin','Haemoglobin',coronaryPoint,13e-9,'hemoglobin oxygen protein blood'],
  ['haem','Haem',coronaryPoint,2.4e-9,'heme iron binding site protein']
];

const humanViews=[
  ...chestViews,
  ['person','Person',picnic,1.58,'human adult body picnic garden'],
  ['blanket','Picnic blanket',{x:picnic.x-.49,y:picnic.y+.2},.44,'garden fabric'],
  ['grass','Grass',lawnPoint,.09,'lawn turf blades garden'],
  ['grassCell','Grass leaf cell',lawnPoint,.000136,'blade chloroplast mesophyll'],
  ['fabric','Woven fabric',onPicnic(-489.65,200.55),.008,'cloth weave cotton blanket thread yarn warp weft'],
  ['cotton','Cotton fibre',onPicnic(-489.65,200.55),.000088,'cellulose cotton fiber yarn weave'],
  ['denim','Denim',onPicnic(-123,146.2),.006,'jeans trousers cloth twill fabric'],
  ['hair','Hair',onPicnic(-51,-838),.0014,'head hair strands cuticle keratin'],
  ['skin','Skin',onPicnic(-15,-304),.008,'epidermis face hand'],
  ['nailCell','Nail plate cells',onPicnic(68,-327),.00014,'fingernail keratin'],
  ['cortex','Hair cortex',onPicnic(-51,-838),.000024,'shaft hair keratin bundles'],
  ['filament','Keratin filament',onPicnic(-15,-304),.00000012,'skin intermediate filaments'],
  ['keratin','Keratin',onPicnic(-15,-304),13e-9,'protein coiled coil keratin 1 10'],
  ['handBack','Back of hand',onPicnic(-15,-304),.225,'fingers nails knuckles right hand'],
  ['fingernail','Fingernail',onPicnic(68,-327),.039,'finger nail keratin'],
  ['hand','Hand',palmCentre,.19,'palm fingers thumb'],
  ['fingerprint','Fingerprint',fingertip,.019,'fingertip finger skin ridge'],
  ['corneocyte','Corneocyte',{x:fingertip.x+.00014,y:fingertip.y},.000125,'dead skin cell keratin'],
  ['sweatPore','Sweat pore',fingertip,.00039,'skin perspiration sweat water']
];
function picnicScene(leaf) {
  const detail=leaf.floor?.detail;
  const scenes={};
  let organs;
  const chest=()=>organs??=chestSample();
  const nearChest=(p,r=0)=>Math.abs(p.x-picnic.x+.035)<.15+r && Math.abs(p.y-picnic.y+.49)<.14+r;
  const material=picnicMaterials(),cotton=cottonSample(),protein=keratinSample();
  const trail={person:['City','Garden'],blanket:['City','Garden'],hand:['Garden','Person'],
      cotton:['Woven fabric','Yarn'],grass:['City','Garden'],grassCell:['Garden','Grass'],fabric:['Garden','Picnic blanket'],denim:['Garden','Person'],hair:['Garden','Person'],
      skin:['Person','Back of hand'],cortex:['Person','Hair'],nailCell:['Back of hand','Fingernail'],
      filament:['Skin','Corneocyte'],keratin:['Corneocyte','Keratin filament'],
      handBack:['Garden','Person'],fingernail:['Person','Back of hand'],
      fingerprint:['Person','Hand'],sweatPore:['Hand','Fingerprint'],corneocyte:['Hand','Fingerprint']};
  for(const [key,title] of humanViews) {
    if(trail[key]) scenes[key]=terrain.scene(key,title,...trail[key]);
  }
  const liquid=terrain.scene('water','Water · H₂O','Fingerprint','Sweat pore');
  const box={x:picnic.x-1.05,y:picnic.y-1.41,w:2.1,h:2.82};
  const inside=p=>Math.abs(p.x-picnic.x)<1.05 && Math.abs(p.y-picnic.y)<1.41;
  const mm=(p,origin)=>({x:1000*(p.x-origin.x),y:1000*(p.y-origin.y)});
  let pen;
  const figures=new Map();
  function figure(site) {
    const id=figureId(site);
    if(!figures.has(id)) figures.set(id,restingFigure(id));
    return figures.get(id);
  }
  function landmark(site,key,point) {
    if(!['handBack','skin','nailCell','fingernail'].includes(key)) return point;
    const d=figure(site).elbow.transformPoint(mm(point,picnic));
    return onPicnic(d.x,d.y);
  }
  const pads=new Map();
  function pad(f) {
    if(!pads.has(f)) pads.set(f,fingerPad(f.seed));
    return pads.get(f);
  }
  function finger(p) {
    for(const f of fingerTips) {
      const d=mm(p,f.point);
      if(Math.abs(d.x)>17 || Math.abs(d.y)>17) continue;
      const cs=Math.cos(f.a),sn=Math.sin(f.a);
      const x=d.x*cs-d.y*sn,y=d.x*sn+d.y*cs;
      if(!pad(f).within(x,y)) continue;
      const art=figure(p.site);
      pen??=document.createElement('canvas').getContext('2d');
      if(!pen.isPointInPath(art.palm,f.x+d.x,f.y+d.y)) continue;
      const q=pad(f).pore(x,y);
      const opening=q && {x:f.point.x+(q.x*cs+q.y*sn)*.001,y:f.point.y+(q.y*cs-q.x*sn)*.001,r:q.r*.001};
      return {opening};
    }
  }
  function part(p) {
    const tip=finger(p);
    if(tip) return tip.opening?'sweatPore':'fingerprint';
    const {x,y}=mm(p,picnic);
    const art=figure(p.site);
    pen??=document.createElement('canvas').getContext('2d');
    for(let i=art.layers.length-1;i>=0;i--) {
      const layer=art.layers[i];
      if(layer.fill && pen.isPointInPath(layer.path,x,y)) return layer.topic;
    }
    return 'blanket';
  }
  const oxygen=water.molecules[0];
  const molecule=(p,q)=>({x:p.x-q.x+oxygen.x*1e-9,
                         y:p.y-q.y+oxygen.y*1e-9});
  const surface=key=>key==='hand' || key==='handBack' || key==='person' || key==='fingerprint';
  const hairGap=terrain.scene('outside','Air between hairs','Person','Hair');
  function betweenHairs(p) {
    const {x,y}=mm(p,picnic);
    return hairClearance(x,y)>0;
  }
  const hard=key=>key==='fingernail' || key==='hair';
  function tissue(key) {
    return key==='hair'?scenes.cortex:key==='fingernail'?scenes.nailCell:scenes.corneocyte;
  }
  function inspect(p,px) {
    const organ=nearChest(p) && chest().inspect(p,px);
    if(organ) return organ;
    const key=part(p);
    if(key==='hair' && px<.22e-6 && betweenHairs(p))
      return air.inspect(p,px<air.pickPixel?4:3,hairGap.title,hairGap.topic);
    if(surface(key) || hard(key)) {
      if(px<.085e-9) return protein.inspect(p,px,scenes.keratin);
      if(px<2.8e-9) return scenes.filament;
      if(px<(key==='hair'?.22e-6:2e-6)) return tissue(key);
      if(surface(key) && key!=='fingerprint' && px<12e-6) return scenes.skin;
    }
    if(key==='sweatPore' && px<1e-9) {
      return water.inspect(molecule(p,finger(p).opening),px<water.pickPixel?5:px<.2e-9?4:3,liquid);
    }
    if(key==='grass') return px<8e-6 ? detail.inspect('grass',p,leaf.stage(px),scenes.grass) : scenes.grass;
    if(textile(key) && px<2.8e-7) return cotton.inspect(p,key,px);
    if(key==='blanket' && px<.000084) return scenes.fabric;
    if(key==='fabric' && px<=.0066) return {...scenes.fabric,trail:['Garden','Person']};
    if(key==='person') {
      const start=picnic.y-p.y-.88;
      return {...scenes.person,observation:(figure(p.site).woman?'Woman':'Man')+' · about 1.75 m tall',
        measure:{axis:{x:0,y:1},start,end:start+1.75,offset:p.x-picnic.x+.39}};
    }
    if(px>.0066 && key!=='blanket') return scenes.person;
    if(px>.00018 && (key==='sweatPore' || key==='fingerprint'))
      return {...scenes.fingerprint,title:'Fingertip'};
    if(key==='sweatPore') {
      if(px>.000064) return scenes.fingerprint;
      const {x,y,r}=finger(p).opening;
      return {...scenes.sweatPore,observation:'Opening · '+Math.round(r*2e6)+' µm',
        measure:{axis:{x:1,y:0},start:x-p.x-r,end:x-p.x+r,offset:y-p.y}};
    }
    return scenes[key];
  }
  function context(p,span,px,hit) {
    const organ=nearChest(p) && chest().inspect(p,px,true);
    if(organ) return span>.48?{...scenes.person,note:'Chest anatomy'}:organ;
    const key=part(p);
    if(key==='grass' && hit?.ground) {
      const view=leaf.context({pixel:px,w:span/px,h:span/px,z:0},hit);
      return {...view,groundParent:'Garden',illustration:true};
    }
    if(key==='hair' && px<.22e-6 && betweenHairs(p)) return hairGap;
    if(surface(key) || hard(key)) {
      const cell=tissue(key),parent=key==='person'?'Person':scenes[key].title;
      if(span<38e-9) return {...scenes.keratin,trail:[cell.title,scenes.filament.title]};
      if(span<.7e-6) return {...scenes.filament,trail:[parent,cell.title]};
      if(span<(key==='hair'?.000053:.00021))
        return {...cell,trail:[parent,...(surface(key) && key!=='fingerprint'?['Skin']:[])]};
      if(surface(key) && key!=='fingerprint' && span<.019)
        return {...scenes.skin,trail:['Person',parent]};
    }
    if(key==='grass' || key==='person') return scenes[key];
    if(textile(key) && span<.00017) return cotton.context(p,key,span);
    if(key==='blanket') return span<.032?scenes.fabric:scenes.blanket;
    if(key==='fabric' && span<.53) return {...scenes.fabric,trail:['Garden','Person']};
    if(span>.53) return scenes.person;
    if(key==='fingernail') return span>.066?scenes.handBack:scenes.fingernail;
    if(key==='handBack' || key==='denim' || key==='hair') return scenes[key];
    if(span>.064 || key==='hand') return scenes.hand;
    if(span>.0012 || key==='fingerprint') return scenes.fingerprint;
    if(span<.000065 && px>=.06e-9) return {...liquid,note:'Liquid sweat'};
    return px<.06e-9 ? liquid : scenes.sweatPore;
  }
  function paintHair(c,v,dpr,p) {
    const {width:w,height:h}=c.canvas,k=.001*dpr/v.pixel;
    const a=mm(p,picnic),half=w/(2*k);
    // Bound the lateral drift over the visible height by the maximum
    // slope of the two sinusoidal bends. A close view needs no paths.
    const reach=half+.23*h/(2*k);
    const d=hairClearance(a.x,a.y);
    if(d< -reach) return protein.paint(c,v,dpr);
    c.save();c.resetTransform();
    const alpha=1-refinement(v.pixel,1e-9/.024,.25e-6);
    c.globalAlpha=alpha;c.fillStyle='#211619';c.fillRect(0,0,w,h);
    c.globalAlpha=1;
    if(v.pixel<4e-9) drawAir(c,v,dpr);
    if(d<=reach) {
      c.beginPath();
      const last=Math.ceil((a.x+half)/hairPitch)+1;
      for(let i=Math.floor((a.x-half)/hairPitch)-1;i<=last;i++) {
        const shaft=hairShaft(i);
        const edge=(y,sign)=>w/2+k*(shaft.x(a.y+(y-h/2)/k)-a.x+sign*shaft.r);
        c.moveTo(edge(0,-1),0);
        const steps=Math.max(2,Math.ceil(h/(.01*k)));
        for(let j=1;j<=steps;j++) c.lineTo(edge(j*h/steps,-1),j*h/steps);
        for(let j=steps;j>=0;j--) c.lineTo(edge(j*h/steps,1),j*h/steps);
        c.closePath();
      }
      c.clip();protein.paint(c,v,dpr);
    }
    c.restore();
  }
  function paint(c,v,dpr,p,child) {
    const {width:w,height:h}=c.canvas,px=v.pixel,k=.001*dpr/px;
    const r=Math.hypot(w,h)/(2*k);
    if(r<.5 && nearChest(p) && ['lung','coronary'].includes(chest().region(p))) return chest().paint(c,p,px,dpr);
    const cloth=px<65e-6 && part(p);
    const keratin=surface(cloth) || hard(cloth);
    if(cloth==='hair' && px<=1e-9/.024) return paintHair(c,v,dpr,p);
    if(keratin && px<=1e-9/.024) return protein.paint(c,v,dpr);
    const grass=cloth==='grass' && detailOpacity(detail.fields.grass.pitch*1e-6,px);
    const cells=()=>detail.paint('grass',c,v,dpr,child.section);
    if(cloth==='grass' && !grass) v.ahead?.(detail.anticipate('grass',px));
    if(grass===1) return cells();
    if(textile(cloth) && px<=3.8e-7) return cotton.paint(c,p,cloth,px,dpr);
    const opening=cloth==='sweatPore' && finger(p)?.opening;
    if(opening && (.001*r+Math.hypot(p.x-opening.x,p.y-opening.y)<opening.r*.5 || px<40e-9)) {
      c.fillStyle='#426977';c.fillRect(0,0,w,h);
      drawWater(c,{...v,min:molecule(v.min,opening)},dpr);
      return;
    }
    const a=mm(p,picnic);
    const art=figure(p.site);
    c.save();
    c.lineJoin=c.lineCap='round';
    c.setTransform(k,0,0,k,w/2-a.x*k,h/2-a.y*k);
    const tone=skinTones[(p.site?.code??0)>>>30];
    let shadow=true;
    for(const layer of art.layers) {
      // The shadow lies on the cloth and beneath the figure. These
      // silhouettes use the same paths as the corresponding body parts.
      if(shadow && layer.topic!=='blanket' && layer.topic!=='grass') {
        shadow=false;
        if(k<5) {
          c.save();c.translate(8,10);c.fillStyle='#653a2719';
          for(const q of art.layers) if(q.fill && q.topic!=='blanket' && q.topic!=='grass') c.fill(q.path);
          c.restore();
        }
      }
      if(layer.fill) {c.fillStyle=tone[layer.fill]??layer.fill;c.fill(layer.path);}
      if(layer.stroke) {c.strokeStyle=tone[layer.stroke]??layer.stroke;c.lineWidth=layer.width;c.stroke(layer.path);}
      material(c,layer,k,a,r);
    }
    if(k>16 && keratin && cloth!=='fingerprint' && cloth!=='hair') surfaceRelief(c,k,cloth);
    if(k>3) {
      c.clip(art.palm);
      for(const f of fingerTips) {
        const d=mm(p,f.point);
        if(Math.hypot(d.x,d.y)<r+18) pad(f).paint(c,k,d.x,d.y,w,h,f.a,tone);
      }
    }
    c.restore();
    if(grass) {
      c.save();cells();c.restore();
    }
    if(cloth==='hair' && px<.25e-6) paintHair(c,v,dpr,p);
    else if(keratin && px<.25e-6) protein.paint(c,v,dpr);
    if(px<1.55e-6 && textile(cloth)) cotton.paint(c,p,cloth,px,dpr);
    if(p.site?.span<1.72 && nearChest(p,r*.001)) chest().paint(c,p,px,dpr);
  }
  // Show the next recognisable feature without pointing through the
  // subject at distant vegetation or clothing.
  const organsOnly=['heart','lung','trachea','coronary','capillary','alveolus'];
  const allowed=new Map([
    ['Heart',organsOnly],['Lung',organsOnly],['Trachea',organsOnly],
    ['Coronary artery',['redCell','plasma']],
    ['Alveolus',['capillary','gasO','gasN','gasH2O','gasCO2','gasAr']],
    ['Capillary',['alveolus','redCell','plasma']],
    [scenes.person.title,['hand','handBack','hair','blanket','fabric','denim','grass','lung','trachea','heart']],
    [scenes.handBack.title,['fingernail','fabric']],
    [scenes.hand.title,['fingerprint','blanket']],
    [scenes.fingerprint.title,['sweatPore','corneocyte']],
    [scenes.sweatPore.title,['corneocyte','water']],
    [scenes.corneocyte.title,['sweatPore','filament']]
  ]);
  function labelVisible(context,hit) {
    return !allowed.has(context) || allowed.get(context).includes(hit.topic);
  }
  return {box,inside,inspect,context,paint,labelVisible,landmark,minSpan:p=>nearChest(p)?chest().minSpan(p):0};
}
