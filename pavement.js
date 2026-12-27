// A shared edge belongs to one junction, never to both adjacent cells.
// Units are µm. A periodic field keeps the relief map small enough for a
// phone. We instantiate only the neighbourhood in the current section.
function pavementField(guard,pore) {
  const pitch=26, row=22, count=24, width=count*pitch, height=count*row;
  const mod=n=>(n%count+count)%count;
  function noise(i,j,n) {
    let v=Math.imul(mod(j)*count+mod(i)+1,0x9e3779b1)^Math.imul(n+71,0x85ebca6b);
    v=Math.imul(v^(v>>>16),0x7feb352d);
    v=Math.imul(v^(v>>>15),0x846ca68b);
    return ((v^(v>>>16))>>>0)/4294967296;
  }
  const score=(i,j)=>mod(i)||mod(j) ? noise(i,j,0) : 1;
  function hasPore(i,j) {
    const s=score(i,j), left=i+(j&1)-1;
    if(s<.83 || score(i-1,j)>s || score(i+1,j)>s) return false;
    for(const dy of [-1,1]) for(const dx of [0,1])
      if(score(left+dx,j+dy)>s) return false;
    return true;
  }
  function node(i,j,lower) {
    const n=lower ? 4 : 2;
    const jitter=!lower && !mod(i) && !mod(j) ? 0 : 6;
    const warp=(a,b)=>Math.sin(Math.PI*(a*(i+.5*(j&1))+b*(j+(lower?2/3:0)))/12);
    return {x:pitch*(i+.5*(j&1))+jitter*(noise(i,j,n)-.5)+3.8*warp(2,3)+2.5*warp(1,-2),
      y:row*(j+(lower?2/3:0))+jitter*(noise(i,j,n+1)-.5)+4*warp(3,-1)-2*warp(1,2)};
  }
  const hit=document.createElement('canvas').getContext('2d');
  hit.lineJoin=hit.lineCap='round';
  // Canvas flattens curves in the path's own units for stroke picking.
  // A subpixel tolerance in µm can miss the entire 34 nm middle lamella.
  const nmPaths=new WeakMap();
  function stroke(path,x,y,width) {
    if(width<=3) {
      if(!nmPaths.has(path)) {
        const nm=new Path2D();
        nm.addPath(path,new DOMMatrix().scale(1000));
        nmPaths.set(path,nm);
      }
      hit.lineWidth=width*1000;
      return hit.isPointInStroke(nmPaths.get(path),x*1000,y*1000);
    }
    hit.lineWidth=width;
    return hit.isPointInStroke(path,x,y);
  }
  // Rasterise the two exclusion distances once. Testing the whole
  // Bézier network separately for every organelle is quadratic.
  let distances;
  function room(x,y,r) {
    if(!distances) {
      const wall=patch(-15,-15,width+30,height+30,true).walls;
      const map=document.createElement('canvas');
      map.width=2*width; map.height=2*height;
      const c=map.getContext('2d',{willReadFrequently:true});
      c.scale(2,2);
      c.lineJoin=c.lineCap='round';
      c.strokeStyle='#808080';c.lineWidth=7;c.stroke(wall);
      c.strokeStyle='#ffffff';c.lineWidth=4;c.stroke(wall);
      const rgba=c.getImageData(0,0,map.width,map.height).data;
      distances=new Uint8Array(map.width*map.height);
      for(let i=0;i<distances.length;i++) distances[i]=rgba[4*i];
      map.width=map.height=0;
    }
    const i=Math.floor(2*((x%width+width)%width)),j=Math.floor(2*((y%height+height)%height));
    return distances[i+2*width*j]<(r>2 ? 80 : 155);
  }
  function poreFrame(i,j,a) {
    const phi=mod(i)||mod(j) ? Math.PI*noise(i,j,15) : .47;
    return placement(a.x,a.y,phi);
  }
  function locate(stomata,x,y) {
    for(const frame of stomata) {
      if(Math.abs(x-frame.x)>12 || Math.abs(y-frame.y)>12) continue;
      const {u,v}=frame.local(x,y);
      return {u,v,inside:hit.isPointInPath(guard,Math.abs(u),v),inPore:hit.isPointInPath(pore,u,v)};
    }
    return {u:20,v:20,inside:false,inPore:false};
  }
  // The relief only needs pores. Keep their placements from one repeat
  // with a one-cell margin, without constructing walls or organelles.
  const surface=[];
  for(let j=-count/2-1;j<=count/2+1;j++) for(let i=-count/2-1;i<=count/2+1;i++) {
    if(hasPore(i,j)) surface.push(poreFrame(i,j,node(i,j,false)));
  }
  function patch(left,top,w,h,surfaceOnly=false) {
    const walls=new Path2D(),edges=[],stomata=[],cells=[],plastids=[],nuclei=[],mitochondria=[];
    const visible=(x,y,r)=>x+r>=left && x-r<=left+w && y+r>=top && y-r<=top+h;
    for(let j=Math.floor((top-21)/row);j<=(top+h+27)/row;j++)
      for(let i=Math.floor((left-38)/pitch);i<=(left+w+28)/pitch;i++) {
        const a=node(i,j,false), l=i+(j&1)-1;
        const seed=(n)=>noise(i,j,n);
        const stoma=hasPore(i,j);
        const ends=[node(i,j,true),node(l,j-1,true),node(l+1,j-1,true)];
        for(const [k,b] of ends.entries()) {
          const dx=b.x-a.x,dy=b.y-a.y;
          const sign=seed(6+k)<.5 ? 1 : -1;
          const bend=(.13+.16*seed(10+k))*sign*Math.min(1,16/Math.hypot(dx,dy));
          const part=(t,d)=>[a.x+dx*t-dy*d,a.y+dy*t+dx*d];
          const edge=new Path2D();
          edge.moveTo(a.x,a.y);
          // Two rounded lobes, with less curvature next to a pore.
          const q=stoma ? .13*bend : bend;
          edge.bezierCurveTo(...part(.32,-.13*q),...part(.06,q),...part(.32,.84*q));
          edge.bezierCurveTo(...part(.67,.67*q),...part(.32,-bend),...part(.69,-.88*bend));
          edge.bezierCurveTo(...part(.96,-.74*bend),...part(.68,.1*bend),b.x,b.y);
          walls.addPath(edge);
          edges.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,r:Math.hypot(dx,dy)/2+4,edge});
        }
        if(stoma && visible(a.x,a.y,30)) stomata.push(poreFrame(i,j,a));
        const x=a.x+pitch/2+3*(seed(16)-.5), y=a.y+row/3+3*(seed(17)-.5);
        if(visible(x,y,15)) cells.push({x,y,seed});
      }
    const add=(list,x,y,a,b,theta,side=0)=>{
      if(visible(x,y,a+.4)) list.push({...placement(x,y,theta),a,b,side});
    };
    if(!surfaceOnly) {
      for(const frame of stomata) for(const s of [-1,1]) {
        const t=-s;
        function put(list,x,y,a,b,theta) {
          const pos=frame.world(x*s,y);
          add(list,pos.x,pos.y,a,b,frame.phi+s*theta,s);
        }
        put(plastids,2.48,8.05*t,1.81,1.21,-.35*t);
        put(plastids,5.25,5.27*t,1.94,1.38,-1.05*t);
        put(plastids,s<0?4.47:4.27,s<0?1.5:-1.58,1.85,1.3,1.28*t);
        put(plastids,s<0?6.68:6.48,s<0?-.71:.63,1.71,1.23,1.42*t);
        put(plastids,s<0?3.29:3.67,s<0?-7.58:7.69,2.01,1.47,.66*t);
        put(nuclei,4.98,-4.09*t,1.84,1.51,.7*t);
        for(const [x,y,a] of [[6.94,2.4,1.4],[2.5,5.32,-1],[3.58,-1.25,1.25],[s<0?1.04:1.22,s<0?-9.14:-8.92,.3],[7.3,-4.45,1.16]])
          put(mitochondria,x,y*t,.58,.22,a*t);
      }
      for(const {x,y,seed} of cells) {
        const clear=(u,v,r)=>!stomata.some(o=>Math.hypot(u-o.x,v-o.y)<11.4+r) &&
          room(u,v,r);
        if(clear(x,y,2.9)) add(nuclei,x,y,2.85,2.21,seed(18)*Math.PI);
        for(let i=0;i<12;i++) {
          const angle=(i+seed(19)+.34*seed(20+i))*Math.PI/6;
          const r=6+3*seed(40+i),u=x+r*Math.cos(angle),v=y+r*Math.sin(angle);
          if(!clear(u,v,1.4)) continue;
          if(i%2) add(plastids,u,v,1.32,.82,angle+1.57+.5*seed(60+i));
          else add(mitochondria,u,v,.53,.2,angle);
        }
      }
    }
    // Testing a sub-nanometre stroke on the entire patch makes Canvas
    // flatten hundreds of unrelated curves. Test nearby edges only.
    function onWall(x,y,width) {
      return edges.some(e=>Math.abs(x-e.x)<=e.r+width/2 &&
        Math.abs(y-e.y)<=e.r+width/2 && stroke(e.edge,x,y,width));
    }
    return {onWall,walls,edges,stomata,cells,plastids,nuclei,mitochondria,locate:(x,y)=>locate(stomata,x,y),stroke};
  }
  // The epidermis on the stalk and main vein has longer cells. Use
  // the same repeat size, wall model, compartments and local µm frame.
  function elongated(left,top,w,h) {
    const walls=new Path2D(),edges=[],cells=[],nuclei=[],mitochondria=[];
    const pos=(i,y)=>16*i+1.5*Math.sin(i*2*Math.PI/13+y*2*Math.PI/132);
    const add=(edge,x,y,r)=>{walls.addPath(edge);edges.push({edge,x,y,r});};
    for(let i=Math.floor(left/16)-1;i<=(left+w)/16+1;i++) {
      const dy=22*((i%3+3)%3);
      for(let j=Math.floor((top-dy)/66)-1;j<=(top+h-dy)/66;j++) {
        const y=66*j+dy,x=pos(i,y);
        const edge=new Path2D();
        edge.moveTo(x,y);
        for(let l=1;l<=6;l++) edge.lineTo(pos(i,y+11*l),y+11*l);
        add(edge,x,y+33,37);
        const join=new Path2D();
        join.moveTo(x,y);join.quadraticCurveTo(x+8,y+3,pos(i+1,y),y);
        add(join,x+8,y,10);
        const seed=n=>noise((i%39+39)%39,(j%8+8)%8,n);
        const u=pos(i,y+33)+8,v=y+20+seed(22)*24;
        cells.push({x:u,y:v,seed});
        nuclei.push({...placement(u,v,1.43),a:3.3,b:2.1});
        for(let n=0;n<6;n++) {
          const t=y+6+10*n;
          mitochondria.push({...placement(pos(i,t)+(n%2?2:14),t,1.49),a:.63,b:.25});
        }
      }
    }
    const onWall=(x,y,d)=>edges.some(e=>Math.abs(x-e.x)<e.r+d && Math.abs(y-e.y)<e.r+d && stroke(e.edge,x,y,d));
    return {onWall,walls,edges,cells,nuclei,mitochondria,plastids:[],stomata:[],stroke,
      locate:()=>({u:20,v:20,inside:false,inPore:false})};
  }
  return {patch,elongated,width,height,surface:{stomata:surface,locate:(x,y)=>locate(surface,x,y)}};
}
