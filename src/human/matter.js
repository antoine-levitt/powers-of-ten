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
  function inspect(key,q,host) {
    const sites=model(key);
    for(let i=sites.length-1;i>=0;i--) {
      const [el,x,y]=sites[i],dx=x-q.x*1e9,dy=y-q.y*1e9;
      const r=key==='apatite' ? .053 : .069;
      if(dx*dx+dy*dy>r*r) continue;
      const hit=chemistry.identify(el,host,atomOffset(dx,dy,r));
      if(el==='Ca') hit.article={...fieldGuide.get(host.topic),short:'A calcium ion in the mineral carries two positive charges. Its nucleus contains 20 protons.'};
      return hit;
    }
    return host;
  }
  function paint(c,key,q,px,dpr) {
    const {width:w,height:h}=c.canvas,k=1e-9*dpr/px;
    const a=q.x*1e9,b=q.y*1e9;
    c.save();c.resetTransform();
    c.globalAlpha=refinement(1e-9/px,30,95);
    c.fillStyle='#192e42';c.fillRect(0,0,w,h);
    c.setTransform(k,0,0,k,w/2-a*k,h/2-b*k);
    for(const [el,x,y] of model(key)) {
      if(Math.abs(x-a)>w/(2*k)+.1 || Math.abs(y-b)>h/(2*k)+.1) continue;
      chemistry.atom(c,x,y,el,k,key==='apatite' ? .053 : .069);
    }
    c.restore();
  }
  return {inspect,paint};
}
