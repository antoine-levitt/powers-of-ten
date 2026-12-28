// Block coordinates are metres. The figure is drawn in millimetres. A
// wet pore owns a separate molecular origin at the centre of its opening.
const picnic={x:-2.1,y:-6.05};
const palmCentre={x:picnic.x+.4095,y:picnic.y+.008};
const fingerTips=[[409.5,95,0],[361,67,-.31],[387,86,-.11],[434.5,86,.1],[474,22,.75]]
  .map(([x,y,a],i)=>({x,y,a,seed:[0,-2,-1,1,2][i],point:{x:picnic.x+x*.001,y:picnic.y+y*.001}}));
const fingertip=fingerTips[0].point;
const humanViews=[
  ['person','Person',picnic,1.58,'human adult body picnic garden'],
  ['blanket','Picnic blanket',{x:picnic.x-.49,y:picnic.y+.2},.44,'garden fabric'],
  ['hand','Hand',palmCentre,.19,'palm fingers thumb'],
  ['fingerprint','Fingerprint',fingertip,.019,'fingertip finger skin ridge'],
  ['corneocyte','Corneocyte',{x:fingertip.x+.00014,y:fingertip.y},.000125,'dead skin cell keratin'],
  ['sweatPore','Sweat pore',fingertip,.00039,'skin perspiration sweat water']
];
function picnicScene() {
  const scenes={};
  const trail={person:['City','Garden'],blanket:['City','Garden'],hand:['Garden','Person'],
      fingerprint:['Person','Hand'],sweatPore:['Hand','Fingerprint'],corneocyte:['Hand','Fingerprint']};
  for(const [key,title] of humanViews) {
    scenes[key]=terrain.scene(key,title,...trail[key]);
  }
  const liquid=terrain.scene('water','Water · H₂O','Fingerprint','Sweat pore');
  const box={x:picnic.x-.65,y:picnic.y-1.06,w:1.3,h:2.12};
  const inside=p=>Math.abs(p.x-picnic.x)<.65 && Math.abs(p.y-picnic.y)<1.06;
  const mm=(p,origin)=>({x:1000*(p.x-origin.x),y:1000*(p.y-origin.y)});
  let art,pen;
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
      art??=restingFigure();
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
    art??=restingFigure();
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
  function inspect(p,px) {
    const key=part(p);
    if(key==='sweatPore' && px<1e-9) {
      return water.inspect(molecule(p,finger(p).opening),px<water.pickPixel?5:px<.2e-9?4:3,liquid);
    }
    if(key==='person') {
      const start=picnic.y-p.y-.88;
      return {...scenes.person,observation:'Head to heel · about 1.75 m',
        measure:{axis:{x:0,y:1},start,end:start+1.75,offset:p.x-picnic.x+.39}};
    }
    if(px>.0066 && key!=='blanket') return scenes.person;
    if(px>.00018 && (key==='sweatPore' || key==='fingerprint'))
      return {...scenes.fingerprint,title:'Fingertip'};
    if(key==='fingerprint' && px<2e-6) return scenes.corneocyte;
    if(key==='sweatPore') {
      if(px>.000064) return scenes.fingerprint;
      const {x,y,r}=finger(p).opening;
      return {...scenes.sweatPore,observation:'Opening · '+Math.round(r*2e6)+' µm',
        measure:{axis:{x:1,y:0},start:x-p.x-r,end:x-p.x+r,offset:y-p.y}};
    }
    return scenes[key];
  }
  function context(p,span,px) {
    const key=part(p);
    if(key==='blanket' || key==='person') return scenes[key];
    if(span>.53) return scenes.person;
    if(span>.064 || key==='hand') return scenes.hand;
    if(key==='fingerprint' && span<.00021) return scenes.corneocyte;
    if(span>.0012 || key==='fingerprint') return scenes.fingerprint;
    if(span<.000065 && px>=.06e-9) return {...liquid,note:'Liquid sweat'};
    return px<.06e-9 ? liquid : scenes.sweatPore;
  }
  function minSpan(p) {
    if(!inside(p)) return 0;
    return {hand:.035,blanket:.22,person:.24,fingerprint:.000052,sweatPore:0}[part(p)];
  }
  function paint(c,v,dpr,p) {
    const {width:w,height:h}=c.canvas,px=v.pixel,k=.001*dpr/px;
    const r=Math.hypot(w,h)/(2*k);
    const opening=r<.03 && finger(p)?.opening;
    if(opening && .001*r+Math.hypot(p.x-opening.x,p.y-opening.y)<opening.r*.5) {
      c.fillStyle='#426977';c.fillRect(0,0,w,h);
      drawWater(c,{...v,min:molecule(v.min,opening)},dpr);
      return;
    }
    const a=mm(p,picnic);
    art??=restingFigure();
    c.save();
    c.lineJoin=c.lineCap='round';
    c.setTransform(k,0,0,k,w/2-a.x*k,h/2-a.y*k);
    let shadow=true;
    for(const layer of art.layers) {
      // The shadow lies on the cloth and beneath the figure. These
      // silhouettes use the same paths as the corresponding body parts.
      if(shadow && layer.topic!=='blanket') {
        shadow=false;
        if(k<5) {
          c.save();c.translate(8,10);c.fillStyle='#653a2719';
          for(const q of art.layers) if(q.fill && q.topic!=='blanket') c.fill(q.path);
          c.restore();
        }
      }
      if(layer.fill) {c.fillStyle=layer.fill;c.fill(layer.path);}
      if(layer.stroke) {c.strokeStyle=layer.stroke;c.lineWidth=layer.width;c.stroke(layer.path);}
    }
    if(k>3) {
      c.clip(art.palm);
      for(const f of fingerTips) {
        const d=mm(p,f.point);
        if(Math.hypot(d.x,d.y)<r+18) pad(f).paint(c,k,d.x,d.y,w,h,f.a);
      }
    }
    c.restore();
  }
  // Show the next recognisable feature without pointing through the
  // subject at distant vegetation or clothing.
  const allowed=new Map([
    [scenes.person.title,['hand','blanket']],
    [scenes.hand.title,['fingerprint','blanket']],
    [scenes.fingerprint.title,['sweatPore','corneocyte']],
    [scenes.sweatPore.title,['corneocyte','water']],
    [scenes.corneocyte.title,['sweatPore']]
  ]);
  function labelVisible(context,hit) {
    return !allowed.has(context) || allowed.get(context).includes(hit.topic);
  }
  return {box,inside,inspect,context,paint,minSpan,labelVisible};
}
