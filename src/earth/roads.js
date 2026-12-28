// The survey locates towns, not roads. Join nearby towns across dry land.
// Work in the same metre grid as the city streets. This overlay only
// appears where the map projection is flat.
function regionalRoads(origin,sx,sy,cover,sample,city) {
  const {clip,hash,noise}=terrain;
  const half=4,reach=36000;
  const probe={};
  const type=(x,y)=>sample(x,y,probe);
  const mix=(a,b,t)=>a+(b-a)*t;
  function town(i,j) {
    // At most one node per group of six survey cells (about 11 km).
    for(let u=i*3;u<i*3+3;u++) for(let v=j*2;v<j*2+2;v++) {
      if(cover(u,v)!==3) continue;
      const x=origin.x+(u+.5)/sx,y=origin.y+(v+.5)/sy;
      if(type(x,y)===3) return {x,y,id:hash(i,j)};
    }
  }

  // The perpendicular coordinate is a through street. The first stretch
  // outside town follows it before bending towards the next town.
  function approach(a,b) {
    const east=Math.abs(a.x-b.x)>Math.abs(a.y-b.y);
    const key=east?'y':'x',step=east?city.height:city.width;
    const start=city.origin[key]+(east?-.5:.5)*step;
    const line=Math.round((a[key]-start)/(4*step));
    const direction=Math.sign(east?b.x-a.x:b.y-a.y);
    // A town boundary can be jagged. Extend the approach back into
    // town until it lands on a street, trying the next street if needed.
    for(const delta of [0,1,-1,2,-2]) {
      const snapped=start+4*step*(line+delta);
      for(let d=0;d<450;d+=50) {
        const x=east?a.x-d*direction:snapped,y=east?snapped:a.y-d*direction;
        if(type(x,y)===3) return [{x,y},{x:east?b.x:x,y:east?y:b.y}];
      }
    }
  }
  function connect(a,b,d,lines) {
    const dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(d/420);
    const bend=(hash(a.id,b.id)/4294967296-.5)*.24;
    let last=0;
    const points=[];
    for(let i=0;i<=n;i++) {
      const t=i/n,s=Math.sin(Math.PI*t)*(bend+.044*noise(t*d/4300,a.id));
      const x=a.x+t*dx-s*dy,y=a.y+t*dy+s*dx,k=type(x,y);
      if(!k || k===5) return;
      points.push({x,y});
      if(k!==3) continue;
      if(i-last>=5) {
        const startRoad=approach(points[last],points[last+1]);
        const endRoad=approach(points[i],points[i-1]);
        if(!startRoad || !endRoad) {last=i;continue;}
        const path=[startRoad[0],...startRoad,...points.slice(last+2,i-1),
          endRoad[1],endRoad[0],endRoad[0]];
        // Round bends with quadratic arcs through successive midpoints.
        let p=path[0],distance=0;
        for(let j=1;j<path.length-1;j++) {
          const m=path[j],next=path[j+1];
          const end={x:(m.x+next.x)/2,y:(m.y+next.y)/2};
          const start=p;
          for(let l=1;l<=5;l++) {
            const t=l/5;
            const curve=k=>mix(mix(start[k],m[k],t),mix(m[k],end[k],t),t);
            const q={x:curve('x'),y:curve('y')};
            const u=q.x-p.x,v=q.y-p.y,len=Math.hypot(u,v);
            lines.push({x:p.x,y:p.y,cs:u/len,sn:v/len,len,distance,
              west:Math.min(p.x,q.x),east:Math.max(p.x,q.x),north:Math.min(p.y,q.y),south:Math.max(p.y,q.y)});
            p=q;distance+=len;
          }
        }
      }
      last=i;
    }
  }
  let cache;
  function nearby(x0,y0,x1,y1) {
    if(cache && x0>=cache.left && y0>=cache.top && x1<=cache.right && y1<=cache.bottom)
      return cache.lines;
    const left=x0-8000,right=x1+8000,top=y0-8000,bottom=y1+8000;
    const towns=[],lines=[];
    const column=x=>Math.floor((x-origin.x)*sx/3);
    const row=y=>Math.floor((y-origin.y)*sy/2);
    // Include all potential neighbours, including any that could block
    // a connection just outside this window. A pan cannot move a road.
    const extra=reach*1.25;
    for(let i=column(left-extra);i<=column(right+extra);i++)
      for(let j=row(top-extra);j<=row(bottom+extra);j++) {
        const p=town(i,j);
        if(p) towns.push(p);
      }
    for(let i=0;i<towns.length;i++) for(let j=i+1;j<towns.length;j++) {
      const a=towns[i],b=towns[j],d=Math.hypot(b.x-a.x,b.y-a.y);
      if(d>reach) continue;
      const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
      if(x<left-.7*d || x>right+.7*d || y<top-.7*d || y>bottom+.7*d) continue;
      // Gabriel graph. Skip a pair if another town lies inside the
      // circle with that pair as its diameter.
      if(towns.some(p=>p!==a && p!==b && (p.x-x)**2+(p.y-y)**2<d*d/4)) continue;
      connect(a,b,d,lines);
    }
    cache={left,right,top,bottom,lines};
    return lines;
  }
  function hit({x,y}) {
    for(const s of nearby(x-half,y-half,x+half,y+half)) {
      if(x<s.west-half || x>s.east+half || y<s.north-half || y>s.south+half) continue;
      const u=x-s.x,v=y-s.y,t=Math.max(0,Math.min(s.len,u*s.cs+v*s.sn));
      if((u-t*s.cs)**2+(v-t*s.sn)**2<=half*half) return true;
    }
    return false;
  }
  function prepare({w,h,x0,y0,dx,dy,pixel}) {
    if(pixel>=24) return;
    const aa=Math.max(dx,dy),pad=half+aa;
    const left=x0-pad,right=x0+w*dx+pad,top=y0-pad,bottom=y0+h*dy+pad;
    const lines=nearby(left,top,right,bottom).filter(s=>
      s.east>=left && s.west<=right && s.south>=top && s.north<=bottom);
    if(!lines.length) return;
    const opacity=(1-refinement(pixel,12,24))*Math.min(1,2*half/aa);
    const base=96+49*refinement(pixel,.35,6);
    const markings=1-refinement(aa,.08,.54);
    const dist=new Float32Array(w).fill(Infinity),chain=new Float32Array(w);
    const indices=new Int32Array(w);
    // Only visit spans intersecting the road. Keep the nearest segment
    // at bends so a joint cannot darken the shoulder or double a marking.
    let n=0;
    function trace(y) {
      n=0;
      for(const s of lines) {
        if(y<s.north-pad || y>s.south+pad) continue;
        let west=s.west-pad,east=s.east+pad;
        if(s.sn) {
          const x=s.x+(y-s.y)*s.cs/s.sn,r=pad/Math.abs(s.sn);
          west=Math.max(west,x-r);east=Math.min(east,x+r);
        }
        const first=Math.max(0,Math.floor((west-x0)/dx));
        const last=Math.min(w,Math.ceil((east-x0)/dx));
        for(let i=first;i<last;i++) {
          const u=x0+(i+.5)*dx-s.x,v=y-s.y,t=Math.max(0,Math.min(s.len,u*s.cs+v*s.sn));
          const d=(u-t*s.cs)**2+(v-t*s.sn)**2;
          if(d>pad*pad || d>=dist[i]) continue;
          if(dist[i]===Infinity) indices[n++]=i;
          dist[i]=d;chain[i]=s.distance+t;
        }
      }
    }
    const solid=opacity===1 ? (half-aa/2)**2 : -1;
    function covered(i,k) {
      if(!k || k===3) dist[i]=Infinity;
      return dist[i]<solid;
    }
    const fine=1-refinement(aa,.001,.012);
    function paint(data,j,y) {
      for(let m=0;m<n;m++) {
        const i=indices[m],d=Math.sqrt(dist[i]),x=x0+(i+.5)*dx;
        dist[i]=Infinity;
        const alpha=opacity*clip(.5+(half-d)/aa);
        if(!alpha) continue;
        const edge=clip(.5+(d-3.5)/aa);
        let light=base+edge*83;
        if(markings) {
          const line=chain[i]%8<3?Math.min(d,Math.abs(d-3.15)):Math.abs(d-3.15);
          light+=markings*(clip(.5+(.07-line)/aa)*132+12*noise(x/.4,y/.4)+15*noise(x/.046,y/.046));
          if(fine) light+=fine*26*noise(x/.006,y/.006);
        }
        const index=(j*w+i)*4;
        data[index]=mix(data[index],light,alpha);
        data[index+1]=mix(data[index+1],light+4-21*edge,alpha);
        data[index+2]=mix(data[index+2],light+7-55*edge,alpha);
      }
    }
    return {trace,covered,paint};
  }
  return {hit,prepare};
}
