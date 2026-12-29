// Reference specimens. One projection supplies both the ink and the
// selected atom. Coordinates are nm, relative to a visible atom.
function anatomyMatter() {
  const cache=new Map();
  function apatite() {
    // Look down the hexagonal c axis. In the half repeat around z=1/4
    // the two O3 positions of each phosphate coincide in projection.
    const a=.941844,h=a*Math.sqrt(3)/2,sites=[];
    function add(el,u,v) {
      const x=a*(u-v/2),y=h*v;
      if(Math.hypot(x,y)<8) sites.push([el,x,y]);
    }
    for(let i=-12;i<=12;i++) for(let j=-12;j<=12;j++) {
      add('O',i,j);
      add('Ca',i+1/3,j+2/3);add('Ca',i+2/3,j+1/3);
      for(const [el,u,v] of [['O',.3275,.4841],['O',.5869,.4649],['O',.3436,.258],
                              ['P',.398,.368],['Ca',.246,.9923]]) {
        add(el,i+u,j+v);add(el,i-v,j+u-v);add(el,i+v-u,j-u);
      }
    }
    return sites.map(([el,x,y])=>[el,x,y-h*2/3]);
  }
  function model(key) {
    if(cache.has(key)) return cache.get(key);
    let sites;
    if(key==='apatite') sites=apatite();
    else if(key==='lipid') {
      sites=[];
      for(let i=-7;i<=7;i++) for(let j=-7;j<=7;j++) {
        const x=i*.8+.05*Math.sin(i+j),y=j*.8+.05*Math.sin(i-j);
        for(let l=0;l<4;l++) {
          const a=l*Math.PI/2+3*i+j;
          sites.push(['O',x+.14*Math.cos(a),y+.14*Math.sin(a)]);
        }
        sites.push(['P',x,y]);
      }
    } else {
      const raw=anatomySites[key]??atomicSites[key];
      const data=raw.sites??raw;
      // Use the exposed site nearest the centre of the fragment.
      const bounds=n=>.5*(Math.min(...data.map(p=>p[n]))+Math.max(...data.map(p=>p[n])));
      const cx=bounds(1),cy=bounds(2);
      let best=Infinity,anchor;
      for(const [i,p] of data.entries()) {
        const d=Math.hypot(p[1]-cx,p[2]-cy);
        if(d>=best || data.some((b,j)=>j>i && Math.hypot(b[1]-p[1],b[2]-p[2])<70)) continue;
        best=d;anchor=p;
      }
      sites=data.map(([el,x,y])=>[el,(x-anchor[1])*.001,(y-anchor[2])*.001]);
    }
    cache.set(key,sites);return sites;
  }
  // Repeat only bulk samples. Keep individual proteins and ligands
  // finite. Dimensions here are illustration pitches in nm.
  const repeats={TGL:[2.85,1.7],lipid:[12,12]};
  const tiles=new Map();
  function visit(key,a,b,w,h,draw) {
    const sites=model(key);
    function copy(u,v) {
      for(const [el,x,y] of sites) {
        const dx=u+x,dy=v+y;
        if(Math.abs(dx)<=w+.07 && Math.abs(dy)<=h+.07) draw(el,dx,dy);
      }
    }
    if(!repeats[key]) return copy(-a,-b);
    const [sx,sy]=repeats[key];
    // The 15 × 15 lipid patch straddles the origin. Stagger four
    // rows of triglycerides, preserving the reference atom at zero.
    const rows=key==='TGL' ? [0,1.34,.42,1.95] : [0];
    for(let n=0;n<rows.length;n++) {
      const x=a-rows[n],y=b-n*sy/rows.length;
      for(let j=Math.floor((y-h)/sy);j<=Math.ceil((y+h)/sy);j++)
        for(let i=Math.floor((x-w)/sx);i<=Math.ceil((x+w)/sx);i++)
          copy(i*sx-x,j*sy-y);
    }
  }
  function inspect(key,q,host) {
    let hit;
    const r=key==='apatite' ? .053 : .069;
    visit(key,q.x*1e9,q.y*1e9,0,0,(el,dx,dy)=>{
      if(dx*dx+dy*dy>r*r) return;
      hit=chemistry.identify(el,host,atomOffset(dx,dy,r));
      if(el==='Ca') hit.article={...fieldGuide.get(host.topic),short:'A calcium ion in the mineral carries two positive charges. Its nucleus contains 20 protons.'};
    });
    return hit??host;
  }
  function projection(c,key,a,b,w,h,k,res) {
    c.setTransform(k,0,0,k,w/2,h/2);
    visit(key,a,b,w/(2*k),h/(2*k),(el,x,y)=>
      chemistry.atom(c,x,y,el,res,key==='apatite' ? .053 : .069));
  }
  function paint(c,key,q,px,dpr) {
    const {width:w,height:h}=c.canvas,res=1e-9/px,k=res*dpr;
    const a=q.x*1e9,b=q.y*1e9;
    c.save();c.resetTransform();
    c.globalAlpha=key==='TGL' ? refinement(res,1,16) : refinement(res,30,95);
    c.fillStyle='#192e42';c.fillRect(0,0,w,h);
    if(repeats[key] && k<120 && res<160) {
      const [sx,sy]=repeats[key];
      if(!tiles.has(key)) {
        const n=Math.round(sx*120);
        tiles.set(key,sampledDrawing(n,g=>projection(g,key,sx/2,sy/2,n,g.canvas.height,120,0),n,sy/sx));
      }
      const tile=tiles.get(key)(sx*k),pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([sx*k/tile.width,0,0,sy*k/tile.height,w/2-(a%sx)*k,h/2-(b%sy)*k]));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    } else projection(c,key,a,b,w,h,k,res);
    c.restore();
  }
  return {inspect,paint};
}
