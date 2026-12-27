// A small tear at the right margin. All coordinates in µm relative to
// one existing stoma. Changing versions never moves the camera or the cells.
function leafMargin(centre,organism) {
  const origin={x:centre.x+19968e-6,y:centre.y+1584e-6};
  const world=(x,y)=>({x:origin.x+x*1e-6,y:origin.y+y*1e-6});
  const local=p=>({x:(p.x-origin.x)*1e6,y:(p.y-origin.y)*1e6});
  const hit=document.createElement('canvas').getContext('2d');
  let seed=373;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  // The skin has pulled back farther than the softer tissue below.
  function ragged(points) {
    const path=new Path2D();
    path.moveTo(...points[0]);
    function join(x,y,u,v) {
      if(Math.hypot(u-x,v-y)<1.2) return path.lineTo(u,v);
      const t=.28*(rand()-.5);
      const a=(x+u)/2+t*(v-y),b=(y+v)/2-t*(u-x);
      join(x,y,a,b);
      join(a,b,u,v);
    }
    for(let i=1;i<points.length;i++) join(...points[i-1],...points[i]);
    path.closePath();
    return path;
  }
  const peel=ragged([[90,-89],[62,-76],[56,-62],[34,-48],[38,-42],[18,-35],[22,-23],[13,-16],
    [16,-7],[12,3],[16,8],[13,15],[24,24],[23,37],[38,41],[45,55],[61,60],[55,66],[90,83]]);
  const missing=ragged([[90,-45],[66,-34],[67,-25],[56,-19],[59,-14],[50,-8],[56,1],[52,11],
    [61,16],[59,25],[74,34],[90,38]]);
  const cells=[],plastids=[],nuclei=[];
  const patch={plastids,nuclei,mitochondria:[],cells};
  const tau=Math.PI*2;
  for(let j=-4;j<=4;j++) for(let i=0;i<4;i++) {
    const x=9+22*i+(j%2?10:0)+2.2*(rand()-.5),y=j*19+2.2*(rand()-.5);
    // Offset the lobes and vary their number independently of the
    // chloroplasts. Leave space between neighbouring cells for air.
    const path=new Path2D(),points=[];
    const n=10+2*Math.floor(rand()*4),phase=tau*rand();
    for(let m=0;m<n;m++) {
      const t=phase+tau*(m+.26*rand())/n;
      const r=m%2 ? 6.2+3.6*rand() : 10.1+2*rand();
      points.push([x+r*Math.cos(t),y+r*Math.sin(t)]);
    }
    const mid=i=>points[i].map((v,k)=>(v+points[(i+1)%n][k])/2);
    path.moveTo(...mid(n-1));
    points.forEach((p,i)=>path.quadraticCurveTo(...p,...mid(i)));
    path.closePath();
    const sites=[];
    cells.push({x,y,path,sites});
    nuclei.push({...placement(x+2.7*(rand()-.5),y+2.7*(rand()-.5),rand()*tau),a:2.55,b:1.88});
    const count=5+Math.floor(rand()*4);
    for(let m=0;m<count;m++) {
      const t=phase+tau*(m+.22*rand())/count;
      const radius=5.8+1.1*rand(),angle=t+1.14+.92*rand(),a=1.8+.46*rand(),b=1.04+.27*rand();
      // Pull the whole ellipse clear of the wall in narrow lobes.
      // Moving just the painted shape would leave a different hit area.
      let site;
      hit.lineWidth=.6;
      for(let r=radius;r>4.7;r-=.25) {
        const pose=placement(x+r*Math.cos(t),y+r*Math.sin(t),angle);
        let fits=true;
        for(let k=0;k<16;k++) {
          const q=pose.world(a*Math.cos(k*tau/16),b*Math.sin(k*tau/16));
          if(!hit.isPointInPath(path,q.x,q.y) || hit.isPointInStroke(path,q.x,q.y)) {
            fits=false;
            break;
          }
        }
        if(fits) {site={...pose,a,b};break;}
      }
      if(!site) continue;
      plastids.push(site);
      sites.push(site);
    }
  }
  function nearby(x,y,rx=0,ry=0) {
    return x+rx>=8 && x-rx<=92 && y+ry>=-98 && y-ry<=90;
  }
  function locate(p,level=0) {
    const {x,y}=local(p);
    if(!nearby(x,y)) return;
    // The amber contour is a drawing aid. At higher magnification
    // both the line and its hit area give way to the tissue underneath.
    hit.lineWidth=1.12;
    if(level<2 && hit.isPointInStroke(peel,x,y)) return {x,y,rim:true};
    if(!hit.isPointInPath(peel,x,y)) return;
    if(hit.isPointInPath(missing,x,y)) return {x,y,outside:true};
    return {x,y,outside:false};
  }
  function inspect(point,level,{x,y,outside,rim}) {
    if(rim) return {title:'Torn skin',topic:'tornSkin',layers:[]};
    if(outside) return air.inspect(point,level,'Air around the leaf','outside');
    hit.lineWidth=.42;
    for(const cell of cells) {
      if(Math.abs(x-cell.x)>14 || Math.abs(y-cell.y)>14) continue;
      if(hit.isPointInStroke(cell.path,x,y))
        return {title:'Cell wall',topic:'primaryWall',layers:[],todo:organism.coverage.at('wall',level)};
      if(!hit.isPointInPath(cell.path,x,y)) continue;
      const layers=[{name:'Mesophyll cell',color:'#83ba46'}];
      const organelle=level>=0 && organism.inspectOrganelles(patch,x,y,false,point,world,level,layers);
      if(organelle) return organelle;
      if(level>=2) {
        hit.lineWidth=9;
        if(hit.isPointInStroke(cell.path,x,y)) return cytoplasm.inspect(point,level,layers,organism.coverage);
        return water.inspect(point,level,{title:'Vacuole',topic:'vacuole',layers,todo:organism.coverage.at('vacuole',level)});
      }
      const d=p=>Math.hypot(p.x-x,p.y-y);
      const nearest=cell.sites.filter(p=>locate(world(p.x,p.y))?.outside===false);
      const p=nearest.sort((a,b)=>d(a)-d(b))[0];
      return {title:'Mesophyll cell',topic:'mesophyll',layers:[],
        find:p && {label:'Explore a chloroplast',span:7e-6,target:()=>world(p.x,p.y)}};
    }
    return air.inspect(point,level,'Air space','airSpace');
  }
  return {world,local,nearby,locate,inspect,patch,peel,missing,enabled:false,
    target:world(24,0),span:116e-6};
}
