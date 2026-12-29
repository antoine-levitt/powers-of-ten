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
function onForearm(x,y) {
  const a=armAngle*Math.PI/180,u=x+270,v=y+283;
  // The keratin tile repeats every 10 × 16 nm. Choose a carbon at
  // the centre of the hand and nail examples after rotating the arm.
  const align=t=>Math.round(t*100)/100;
  return onPicnic(align(-270+u*Math.cos(a)-v*Math.sin(a)),align(-283+u*Math.sin(a)+v*Math.cos(a)));
}
const coronaryPoint=onPicnic(1,-449),lungPoint=onPicnic(-123,-476);
const cardiacPoint=onPicnic(46,-429);
const chamberKeys=['rightAtrium','leftAtrium','rightVentricle','leftVentricle'];
const vesselKeys=['venaCava','pulmonaryArtery','pulmonaryVein','aorta'];
const valveKeys=['tricuspid','mitral','pulmonaryValve','aorticValve'];
const microKeys=['arteriole','venule','cardiacCapillary'];
// Both bookmarks use one continuous air field. Choose the closest
// repeat of the same oxygen molecule inside the main bronchus.
const tracheaPoint=onPicnic(-33,-568);
const bronchusPoint=onPicnic(-78,-497.000032); // 32 nm to the nearest 96 nm repeat
const chestViews=[
  ...[...anatomyViews,...boneViews,...renalViews,...sectionViews].map(([key,title,x,y,span,terms])=>[key,title,onPicnic(x,y),span,terms]),
  ['chest','Chest',onPicnic(-35,-485),.44,'thorax lungs heart anatomy'],
  ['lung','Lung',lungPoint,.32,'lungs respiratory system chest breathing'],
  ['trachea','Trachea',tracheaPoint,.14,'windpipe airway'],
  ['mainBronchus','Main bronchus',bronchusPoint,.12,'bronchi airway lung'],
  ['heart','Heart',coronaryPoint,.21,'cardiac circulation chest'],
  ['coronary','Coronary artery',coronaryPoint,.021,'heart blood vessel'],
  ['rightAtrium','Right atrium',onPicnic(-49,-485),.058,'heart chamber body'],
  ['rightVentricle','Right ventricle',onPicnic(-23,-447),.064,'heart chamber lungs'],
  ['leftAtrium','Left atrium',onPicnic(15,-481),.055,'heart chamber lungs'],
  // Both offsets from coronaryPoint are multiples of the 80 µm
  // red-cell repeat and the 60.8 nm haemoglobin repeat. Centre on iron.
  ['leftVentricle','Left ventricle',onPicnic(25.32,-436.84),.066,'heart chamber body'],
  ['aorta','Aorta',onPicnic(9,-539),.078,'heart artery body'],
  ['venaCava','Vena cava',onPicnic(-51,-525),.083,'venae cavae heart vein body'],
  ['pulmonaryArtery','Pulmonary artery',onPicnic(-67,-513),.089,'lung blood vessel heart'],
  ['pulmonaryVein','Pulmonary vein',onPicnic(45,-475),.076,'lung blood vessel heart'],
  ['tricuspid','Tricuspid valve',onPicnic(-31.8,-465.7),.033,'heart right atrioventricular'],
  ['mitral','Mitral valve',onPicnic(24,-463),.031,'heart left atrioventricular bicuspid'],
  ['pulmonaryValve','Pulmonary valve',onPicnic(-25.5,-495.5),.029,'heart pulmonic semilunar'],
  ['aorticValve','Aortic valve',onPicnic(-6,-501),.031,'heart semilunar'],
  ['myocardium','Heart muscle',cardiacPoint,.00124,'myocardium cardiac muscle wall'],
  ['arteriole','Arteriole',onPicnic(45.84,-429),.00046,'heart muscle small artery'],
  ['venule','Venule',onPicnic(46.16,-429),.00046,'heart muscle small vein'],
  ['cardiacCapillary','Heart capillary',onPicnic(46,-428.9835),.000117,'heart muscle capillary'],
  ['cardiomyocyte','Cardiac muscle cell',cardiacPoint,.00017,'cardiomyocyte heart muscle fibre'],
  ['myofibril','Myofibril',cardiacPoint,11e-6,'contractile bundle striated muscle'],
  ['sarcomere','Sarcomere',cardiacPoint,3.8e-6,'heart muscle contraction z disc'],
  ['thinFilament','Thin filament',cardiacPoint,72e-9,'actin muscle filament'],
  ['myosin','Thick filament',onPicnic(46,-428.999978),112e-9,'myosin motor protein contraction'],
  ['alveolus','Alveolus',onPicnic(-122.9,-476),.00062,'alveoli air sac gas exchange'],
  ['capillary','Capillary',lungPoint,.00015,'lung blood vessel gas exchange'],
  ['redCell','Red blood cell',coronaryPoint,.000022,'erythrocyte blood cells'],
  ['plasma','Blood plasma',onPicnic(.996,-448.996),.000013,'blood fluid'],
  ['haemoglobin','Haemoglobin',coronaryPoint,13e-9,'hemoglobin oxygen protein blood'],
  ['haem','Haem',coronaryPoint,2.4e-9,'heme iron binding site protein']
];

const humanViews=[
  ...chestViews,
  ['person','Person',picnic,1.58,'human adult child children family body picnic garden'],
  ['blanket','Picnic blanket',{x:picnic.x-.49,y:picnic.y+.2},.44,'garden fabric'],
  ['grass','Grass',lawnPoint,.09,'lawn turf blades garden'],
  ['grassCell','Grass leaf cell',lawnPoint,.000136,'blade chloroplast mesophyll'],
  ['fabric','Woven fabric',onPicnic(-489.65,200.55),.008,'cloth weave cotton blanket thread yarn warp weft'],
  ['cotton','Cotton fibre',onPicnic(-489.65,200.55),.000088,'cellulose cotton fiber yarn weave'],
  ['denim','Denim',onPicnic(-123,634.2),.006,'jeans trousers cloth twill fabric'],
  ['hair','Hair',onPicnic(-129,-780.4),.0014,'head hair strands cuticle keratin'],
  ['skin','Skin',onForearm(-15,-304),.008,'epidermis face hand'],
  ['nailCell','Nail plate cells',onForearm(68,-327),.00014,'fingernail keratin'],
  ['cortex','Hair cortex',onPicnic(-129,-780.4),.000024,'shaft hair keratin bundles'],
  ['filament','Keratin filament',onForearm(-15,-304),.00000012,'skin intermediate filaments'],
  ['keratin','Keratin',onForearm(-15,-304),13e-9,'protein coiled coil keratin 1 10'],
  ['handBack','Back of hand',onForearm(-15,-304),.225,'fingers nails knuckles right hand'],
  ['fingernail','Fingernail',onForearm(68,-327),.039,'finger nail keratin'],
  ['hand','Hand',palmCentre,.19,'palm fingers thumb'],
  ['fingerprint','Fingerprint',fingertip,.019,'fingertip finger skin ridge'],
  ['corneocyte','Corneocyte',{x:fingertip.x+.00014,y:fingertip.y},.000125,'dead skin cell keratin'],
  ['sweatPore','Sweat pore',fingertip,.00039,'skin perspiration sweat water']
];
// Panning cannot change the layer seen at another point. The wrists
// and trouser cuff stay on the surface throughout the cutaway.
const surfaceRects=[[-500,-126,255,262],[295,-99,205,235],[-275,600,260,350]];
function onSurface({xMM:x,yMM:y}) {
  return surfaceRects.some(([u,v,w,h])=>x>=u && x<u+w && y>=v && y<v+h);
}
function anatomyOpacity(span) {
  return span<2.45?1:0;
}
function picnicScene(leaf) {
  const detail=leaf.floor?.detail;
  const scenes={};
  let organs;
  const chest=()=>organs??=chestSample();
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
  const box=site=>({x:picnic.x+site.plan.dx-1.05,y:picnic.y+site.plan.dy-1.41,w:2.1+picnicWidth(site)*.001,h:2.82});
  function inside(p) {
    const b=box(p.site);
    return p.x>=b.x && p.x<b.x+b.w && p.y>=b.y && p.y<b.y+b.h;
  }
  const mm=(p,origin)=>({x:1000*(p.x-origin.x),y:1000*(p.y-origin.y)});
  let pen;
  const figure=picnicFigures();
  function owner(p) {
    const x=(p.x-picnic.x)*1000;
    const people=figure(p.site).people;
    return people.find(b=>x<b.x+499*b.scale)??people.at(-1);
  }
  function chestPoint(p,body=owner(p)) {
    const xMM=((p.x-picnic.x)*1000-body.x)/body.scale;
    const yMM=((p.y-picnic.y)*1000-body.y)/body.scale;
    return {...p,body,xMM,yMM};
  }
  // Only the scale belongs to the camera. Each point still belongs to
  // the person, cloth or patch of grass at its actual position.
  function select(p) {
    const {site}=p;
    if(site.span>=2.66 || !site.occupied || site.plan.hall) return p;
    const anatomy=anatomyOpacity(site.span);
    if(anatomy===site.anatomy) return p;
    return {...p,site:{...site,anatomy}};
  }
  function* landmarks(centre,px) {
    const site=centre.site,people=figure(site).people;
    // At short range attach all anchors to the person under the camera.
    // Wide views keep just one label for each kind of structure.
    const body=site.span<2.66 && Number.isFinite(centre.x)?owner(centre):people[0];
    for(const [key,,point] of humanViews) {
      if(key==='blanket' && px>=.003) continue;
      if(['blanket','grass','grassCell','fabric'].includes(key)) {
        yield {...people[0].point(point),site};continue;
      }
      yield {...body.point(point),site};
    }
  }
  const pads=new Map();
  function pad(f) {
    if(!pads.has(f.seed)) pads.set(f.seed,fingerPad(f.seed));
    return pads.get(f.seed);
  }
  function finger(p) {
    const body=owner(p),s=body.scale;
    for(const f of body.tips) {
      const d=mm(p,f.point);
      if(Math.abs(d.x)>17*s || Math.abs(d.y)>17*s) continue;
      const cs=Math.cos(f.a),sn=Math.sin(f.a);
      const x=(d.x*cs-d.y*sn)/s,y=(d.x*sn+d.y*cs)/s;
      if(!pad(f).within(x,y)) continue;
      pen??=document.createElement('canvas').getContext('2d');
      if(!pen.isPointInPath(body.art.palm,f.x+d.x/s,f.y+d.y/s)) continue;
      const q=pad(f).pore(x,y);
      const opening=q && {x:f.point.x+(q.x*cs+q.y*sn)*.001*s,y:f.point.y+(q.y*cs-q.x*sn)*.001*s,r:q.r*.001*s};
      return {opening};
    }
  }
  function part(p) {
    const exposed=p.site.anatomy>=.5 && !onSurface(chestPoint(p));
    const tip=!exposed && finger(p);
    if(tip) return tip.opening?'sweatPore':'fingerprint';
    const {x,y}=mm(p,picnic);
    const art=figure(p.site);
    pen??=document.createElement('canvas').getContext('2d');
    for(let i=art.layers.length-1;i>=0;i--) {
      const layer=art.layers[i];
      if(exposed && i>=art.clothes && layer.topic!=='hair') continue;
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
    const chestTarget=chestPoint(p);
    const organ=chestTarget && chest().inspect(chestTarget,px);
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
    if(key==='fabric' && px<=.0105) return {...scenes.fabric,trail:['Garden','Person']};
    if(key==='person') {
      const body=owner(p),height=1.75*body.scale;
      const start=picnic.y+body.y*.001-p.y-.88*body.scale;
      const name=body.child?'Child':body.art.woman?'Woman':'Man';
      return {...scenes.person,observation:name+' · about '+height.toFixed(2)+' m tall',
        measure:{axis:{x:0,y:1},start,end:start+height,offset:p.x-picnic.x-body.x*.001+.39*body.scale}};
    }
    if(px>.0105 && key!=='blanket') return scenes.person;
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
    const chestTarget=chestPoint(p);
    const organ=chestTarget && chest().inspect(chestTarget,px,true);
    if(organ) return organ;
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
    const opacity=p.site.anatomy??0;
    // Once well inside the body, don't rasterise the blanket behind
    // the specimen or pick textile atoms through an organ.
    if(opacity===1 && r<60) {
      const q=chestPoint(p),reach=r/q.body.scale;
      if((!onSurface(q) && chest().section(q)) || (Math.abs(q.xMM+35)+reach<132 && Math.abs(q.yMM+488)+reach<112) ||
         Math.hypot(q.xMM-134,q.yMM-149)+reach<40 ||
         kidneys.some(k=>Math.hypot(q.xMM-k.x,q.yMM-k.y)+reach<38))
        return chest().paint(c,q,px,dpr);
    }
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
    let shadow=true;
    for(let i=0;i<art.layers.length;i++) {
      const layer=art.layers[i];
      const exterior=i>=art.clothes && layer.topic!=='hair';
      if(opacity===1 && exterior && !['hand','handBack','fingernail','denim','fabric'].includes(layer.topic)) continue;
      // Skip the grass under an opaque blanket even after translation.
      if(layer.topic==='grass' && r<580 && a.x-r>art.people[0].x-650 &&
          a.x+r<art.people.at(-1).x+650 && Math.abs(a.y-art.people[0].y)+r<1060) continue;
      // The shadow lies on the cloth and beneath the figure. These
      // silhouettes use the same paths as the corresponding body parts.
      if(shadow && layer.topic!=='blanket' && layer.topic!=='grass') {
        shadow=false;
        if(k<5) {
          c.save();c.translate(8,10);c.fillStyle='#653a2719';
          for(let j=art.people[0].art.bedding;j<(opacity?art.clothes:art.layers.length);j++) {
            if(art.layers[j].fill) c.fill(art.layers[j].path);
          }
          c.restore();
        }
      }
      if(layer.body && Math.abs(a.x-layer.body.x)>r+540*layer.body.scale) continue;
      if(exterior && opacity===1) {
        c.save();c.beginPath();
        const {x,y,scale:s}=layer.body;
        for(const [u,v,w,h] of surfaceRects) c.rect(x+s*u,y+s*v,s*w,s*h);
        c.clip();
      }
      const tone=skinTones[layer.body?.tone??0];
      if(layer.fill) {c.fillStyle=tone[layer.fill]??layer.fill;c.fill(layer.path);}
      if(layer.stroke) {c.strokeStyle=tone[layer.stroke]??layer.stroke;c.lineWidth=layer.width;c.stroke(layer.path);}
      material(c,layer,k,a,r);
      if(exterior && opacity===1) c.restore();
    }
    if(k>16 && keratin && cloth!=='fingerprint' && cloth!=='hair') surfaceRelief(c,k,cloth);
    if(k>3) {
      for(const member of art.people) {
        const s=member.scale;
        if(Math.abs(a.x-member.x-410*s)>r+100*s) continue;
        c.save();c.transform(s,0,0,s,member.x,member.y);c.clip(member.art.palm);
        for(const f of member.tips) {
          const d=mm(p,f.point);
          if(Math.hypot(d.x,d.y)<r+18) pad(f).paint(c,k*s,d.x/s,d.y/s,w,h,f.a,skinTones[member.tone]);
        }
        c.restore();
      }
    }
    c.restore();
    if(opacity) for(const body of art.people) {
      if(Math.abs(a.x-body.x)>r+495*body.scale || Math.abs(a.y-body.y)>r+886*body.scale) continue;
      const q=chestPoint(p,body),z=k*body.scale;
      c.save();c.resetTransform();c.beginPath();
      c.rect(0,0,w,h);
      for(const [x,y,b,d] of surfaceRects)
        c.rect(w/2+(x-q.xMM)*z,h/2+(y-q.yMM)*z,b*z,d*z);
      c.clip('evenodd');
      chest().paint(c,q,px,dpr);
      c.restore();
    }
    if(grass) {
      c.save();cells();c.restore();
    }
    if(cloth==='hair' && px<.25e-6) paintHair(c,v,dpr,p);
    else if(keratin && px<.25e-6) protein.paint(c,v,dpr);
    if(px<1.55e-6 && textile(cloth)) cotton.paint(c,p,cloth,px,dpr);
  }
  // Show the next recognisable feature without pointing through the
  // subject at distant vegetation or clothing.
  const organsOnly=['heart','lung','trachea','mainBronchus','coronary','capillary','alveolus'];
  const allowed=new Map([
    ...anatomyViews.map(([,title])=>[title,[...bodyKeys,'heart','lung','trachea','mainBronchus'].filter(k=>k!=='anatomy')]),
    ['Human anatomy',['brain','lung','heart','liver','bladder','armArtery','quadriceps','femur','knee','smallIntestine']],
    ['Kidney',['stomach','colon','ureter',...renalKeys]],
    ...renalViews.map(([,title])=>[title,['ureter',...renalKeys,'redCell','plasma','water']]),
    ['Femur',['knee','tibia',...boneKeys]],
    ...boneViews.map(([,title])=>[title,['femur',...boneKeys,'redCell','plasma']]),
    ['Chest',['heart','lung','trachea','mainBronchus',...vesselKeys]],
    ['Heart',[...chamberKeys,'coronary','myocardium']],
    ['Lung',[...organsOnly,'pulmonaryArtery','pulmonaryVein']],['Trachea',organsOnly],['Main bronchus',organsOnly],
    ...[...chamberKeys,...vesselKeys,...valveKeys,'myocardium'].map(key=>[
      chestViews.find(row=>row[0]===key)[1],
      [...chamberKeys,...vesselKeys,...valveKeys,'coronary','myocardium','cardiomyocyte','redCell','plasma']
    ]),
    ['Heart muscle',[...microKeys,'cardiomyocyte']],
    ...microKeys.map(key=>[chestViews.find(row=>row[0]===key)[1],
      [...microKeys,'cardiomyocyte','redCell','plasma']]),
    ['Cardiac muscle cell',['myofibril','cardiacCapillary']],
    ['Myofibril',['sarcomere']],
    ['Sarcomere',['myosin','thinFilament']],
    ['Thick filament',['thinFilament']],
    ['Coronary artery',['redCell','plasma']],
    ['Alveolus',['capillary','gasO','gasN','gasH2O','gasCO2','gasAr']],
    ['Capillary',['alveolus','redCell','plasma']],
    [scenes.person.title,['hand','handBack','hair','blanket','fabric','denim','grass','chest']],
    [scenes.handBack.title,['fingernail','fabric']],
    [scenes.hand.title,['fingerprint','blanket']],
    [scenes.fingerprint.title,['sweatPore','corneocyte']],
    [scenes.sweatPore.title,['corneocyte','water']],
    [scenes.corneocyte.title,['sweatPore','filament']]
  ]);
  function labelVisible(context,hit) {
    if(anatomySections.topics.has(hit.topic)) return true;
    return !allowed.has(context) || allowed.get(context).includes(hit.topic);
  }
  return {box,inside,inspect,context,paint,select,labelVisible,landmarks};
}
