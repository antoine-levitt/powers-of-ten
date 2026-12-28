// One sheet of a cellulose Iβ crystallite. Coordinates are in nm. The
// origin chain in Nishiyama et al. (2002), DOI 10.1021/ja0257319.s001,
// projected onto b,c. A screw operation makes the next glucose residue.
function celluloseModel(cottonAngle) {
  const cotton=cottonAngle!==undefined;
  const pitch=.8201, step=1.038/2;
  const gamma=96.55*Math.PI/180;
  const sites=[
    [.014,-.042,.0433],[-.026,-.184,-.0516],[.040,-.137,-.1848],
    [-.007,.030,-.225],[.026,.159,-.1232],[-.047,.319,-.153],
    [.061,-.314,-.0003],[-.027,-.261,-.2759],[.079,.086,-.3424],
    [-.056,.099,-.0053],[.048,.403,-.254]
  ].map(([x,y,z],i)=>({x:-z*step*2,y:y*pitch+x*.7784*Math.cos(gamma),
    el:i<6?'C':'O',r:i<6?.052:.047}));
  const bonds=[[0,1],[1,2],[2,3],[3,4],[4,9],[9,0],[4,5],[5,10],[1,6],[2,7],[3,8],[8,11]];
  // The last link joins O to C1 on the following glucose.
  sites.push({...sites[0],x:sites[0].x+step,y:-sites[0].y});
  const fibre=pitch*4;
  const chainOffset=i=>(i-1.5)*pitch;
  const orientation=j=>j%2 ? -1 : 1;

  // Two families of cellulose and flexible pectin strands. Each family
  // has its own axes. Both queries and drawing use the same local curves.
  function family(phi,spacing,phase,pectin=false) {
    return {cs:Math.cos(phi),sn:Math.sin(phi),spacing,phase,pectin,period:pectin ? .46*210 : 1.038*234};
  }
  const matrix=[family(-.43,6.6,2,true),family(1.13,7.3,1,true)];
  const seam=[...matrix,family(.24,4.6,3,true),family(-1.26,5.1,4,true)];
  const wall=cotton?[family(cottonAngle,fibre,0)]:[...matrix,family(-.88,18.3,7),family(.32,14.7,5)];
  function curve(f,i,x) {
    if(cotton) return i*f.spacing;
    const t=(i-8*Math.floor(i/8))*34.167+f.phase;
    const a=2*Math.PI*x/f.period;
    const wave=f.pectin ? 1.35*Math.sin(a*3+t)+.48*Math.sin(a*8-t) :
      2.45*Math.sin(a+t)+1.2*Math.sin(a*2-t);
    return i*f.spacing+wave+f.spacing*.13*Math.cos(t*9);
  }
  function visit(middle,x,y,w,h,paint,skip) {
    for(const f of middle?seam:wall) {
      if(skip?.(f)) continue;
      const {cs,sn,spacing}=f;
      const u=x*cs+y*sn,v=y*cs-x*sn;
      const a=(Math.abs(cs)*w+Math.abs(sn)*h)/2;
      const b=(Math.abs(sn)*w+Math.abs(cs)*h)/2;
      for(let i=Math.ceil((v-b)/spacing-.7);i<=(v+b)/spacing+.7;i++)
        paint(f,i,u,v,a,b);
    }
  }
  function inspect(point,level,host) {
    if(level<3) return host;
    const middle=host.topic==='middle';
    let hit;
    visit(middle,point.x*1e9,point.y*1e9,0,0,(f,i,u,v)=>{
      const dy=v-curve(f,i,u);
      if(f.pectin) {
        if(Math.abs(dy)<=.31) {
          hit={title:'Pectin',topic:'pectin'};
          if(level===5) {
            const t=Math.round(u/.46)*.46;
            hit=rotateHit(chemistry.pick('ADA',u-t,v-curve(f,i,t),{...hit,layers:host.layers}),f);
          }
        }
        return;
      }
      if(Math.abs(dy)>=fibre/2) return;
      hit={title:'Cellulose microfibril',topic:'cellulose'};
      if(level<4) return;
      const row=Math.floor(dy/pitch+2);
      hit={title:'Cellulose chain',topic:'glucan'};
      if(level<5) return;
      const base=Math.floor(u/step);
      for(let j=base-1;j<=base+1;j++) {
        const sign=orientation(j);
        for(let n=0;n<11;n++) {
          const site=sites[n],x=j*step+site.x;
          const y=curve(f,i,x)+chainOffset(row)+sign*site.y;
          if((u-x)**2+(v-y)**2<=site.r**2)
            hit=rotateHit({offsetAtom:atomOffset(x-u,y-v,site.r),topic:'cellulose'+site.el,
              title:site.el==='O'?'Oxygen · O':'Carbon · C'},f);
        }
      }
    });
    const layers=[...host.layers.slice(-1),{name:host.title,color:middle?'#b57537':'#43816b'}];
    if(!hit) return cotton?host:water.inspect(point,level,host);
    if(hit.topic==='celluloseC' || hit.topic==='celluloseO') {
      layers.shift();
      layers.push({name:'Cellulose chain',color:'#1e746e'});
    }
    return {...hit,layers,wall:host.title,wallTopic:host.topic};
  }
  return {cotton,sites,bonds,fibre,pitch,step,orientation,chainOffset,curve,visit,inspect};
}

function wallRenderer(model) {
  const {curve,visit,fibre,pitch,step,chainOffset,orientation,sites,bonds}=model;
  const sheet=document.createElement('canvas');
  const g=sheet.getContext('2d');
  // Reuse the shaded atoms across chains, scales and both wall types.
  const sprites={};
  function ball(el,colors) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=160;
    const c=tile.getContext('2d');
    const shade=c.createRadialGradient(57,49,1,80,80,80);
    colors.forEach((v,i)=>shade.addColorStop(i/(colors.length-1),v));
    c.fillStyle=shade;c.beginPath();c.arc(80,80,80,0,2*Math.PI);c.fill();
    sprites[el]=tile;
  }
  ball('C',['#e8faf1','#58727e','#182e40']);
  ball('O',['#fff0bf','#ff6141','#92152e']);
  ball('P',['#fffbd3','#ecaa44','#864223']);

  // At the onset of atomic detail a glucose spans just a few pixels.
  // Cache the two screw orientations, including the link to the next
  // residue. Shear along the strand tangent until individual sites resolve.
  const residues=new Map();
  function residue(sign) {
    if(residues.has(sign)) return residues.get(sign);
    const tile=document.createElement('canvas');
    tile.width=64;tile.height=80;
    const c=tile.getContext('2d');
    c.setTransform(80,0,0,80,12,40);
    c.beginPath();
    for(const [m,n] of bonds) {
      c.moveTo(sites[m].x,sign*sites[m].y);c.lineTo(sites[n].x,sign*sites[n].y);
    }
    c.strokeStyle='#92ada5';c.lineWidth=.032;c.stroke();
    for(const {x,y,r,el} of sites.slice(0,-1))
      c.drawImage(sprites[el],x-r,sign*y-r,2*r,2*r);
    residues.set(sign,tile);
    return tile;
  }

  // Each orientation repeats independently. Filter a small aligned tile
  // instead of tracing every sugar across a micrometre-wide viewport.
  const tiles=new Map();
  function tileFor(f) {
    if(tiles.has(f)) return tiles.get(f);
    const tile=document.createElement('canvas'),c=tile.getContext('2d');
    const k=f.pectin ? 10 : 4;
    tile.width=Math.round(k*f.period);tile.height=Math.round(k*8*f.spacing);
    c.scale(tile.width/f.period,tile.height/(8*f.spacing));
    c.lineCap='round';
    for(let i=0;i<8;i++) {
      const Y=x=>curve(f,i,x)+f.spacing/2;
      function line(offset,width,color) {
        c.beginPath();
        for(let x=-2;x<f.period+3;x+=f.pectin ? .3 : 2) c.lineTo(x,Y(x)+offset);
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
      if(f.pectin) {
        line(0,.62,'#9b5327');
        for(let j=-1;j<=211;j++) c.drawImage(sprites.P,.46*j-.29,Y(.46*j)-.29,.58,.58);
      } else {
        const light=f.sn>0;
        line(0,fibre,light?'#29635b':'#1c5162');
        for(let row=0;row<4;row++) {
          const offset=chainOffset(row);
          line(offset,pitch*.9,light?'#94d4ad':'#82c8bf');
          line(offset-.13,pitch*.38,'#d7f0c1');
        }
      }
    }
    const sample=filteredImage(tile);
    tiles.set(f,sample);
    return sample;
  }
  return (ctx,viewport,dpr,middle,wood)=>{
    const {width:w,height:h}=ctx.canvas;
    if(sheet.width!==w || sheet.height!==h) {sheet.width=w;sheet.height=h;}
    const res=1e-9/viewport.pixel,k=res*dpr;
    const x=viewport.min.x*1e9+w/(2*k),y=viewport.min.y*1e9+h/(2*k);
    surfaceAngle.set(g,surfaceAngle.get(ctx));
    g.resetTransform();
    g.fillStyle=middle?'#f0c56c':'#d7e899';
    g.fillRect(0,0,w,h);
    if(wood) {
      g.fillStyle='#ae7040';g.fillRect(0,0,w,h);
      g.save();wood(g);g.restore();
    } else if(!model.cotton) drawWater(g,viewport,dpr);
    const atoms=refinement(res,12,39);
    const pectin=refinement(res,.5,2);
    function cached(f) {
      // A draft may have fewer samples per nm than the settled view.
      // Keep using the tile until the draft can show finer structure.
      const density=Math.min(k,res);
      if(f.pectin ? density>10 || res>35 : density>4 || atoms) return false;
      if(f.pectin && (wood || !pectin)) return true;
      const {cs,sn,period,spacing}=f;
      const u=(x*cs+y*sn)%period,v=(y*cs-x*sn+spacing/2)%(8*spacing);
      const tile=tileFor(f)(period*k);
      const pattern=g.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([cs*k,sn*k,-sn*k,cs*k,w/2,h/2])
        .translate(-u,-v).scale(period/tile.width,8*spacing/tile.height));
      g.globalAlpha=f.pectin ? pectin : 1;
      g.fillStyle=pattern;g.fillRect(0,0,w,h);
      g.globalAlpha=1;
      return true;
    }
    visit(middle,x,y,w/k,h/k,(f,i,u,v,a,b)=>{
      if(f.pectin && (wood || !pectin)) return;
      const Y=t=>curve(f,i,u+t)-v;
      if(Math.abs(Y(0))>b+(f.pectin ? .31+.51*a : fibre/2+.14*a)) return;
      g.save();
      g.setTransform(k*f.cs,k*f.sn,-k*f.sn,k*f.cs,w/2,h/2);
      g.lineCap='round';
      // All stripes on a microfibril follow the same sampled curve.
      const strandPath=new Path2D();
      const delta=Math.min(f.pectin?1.1:5,.45/res**.5*(f.pectin?1:7));
      const count=Math.ceil((2*a+2)/delta);
      for(let j=0;j<=count;j++) {
        const t=(a+1)*(2*j/count-1);
        strandPath.lineTo(t,Y(t));
      }
      function strand(offset,width,color) {
        g.save();g.translate(0,offset);
        g.strokeStyle=color;g.lineWidth=width;g.stroke(strandPath);g.restore();
      }
      if(f.pectin) {
        g.globalAlpha=pectin;
        strand(0,.62,'#9b5327');
        for(let j=Math.floor((u-a-1)/.46);j<=(u+a+1)/.46;j++) {
          const t=j*.46-u,z=Y(t);
          if(Math.abs(z)>b+.4) continue;
          const detail=refinement(res,35,110);
          g.globalAlpha=1-.78*detail;
          g.drawImage(sprites.P,t-.29,z-.29,.58,.58);
          if(detail) {
            g.globalAlpha=detail;
            chemistry.molecule(g,'ADA',t,z,res);
          }
        }
      } else {
        const light=f.sn>0;
        strand(0,fibre,light?'#29635b':'#1c5162');
        for(let row=0;row<4;row++) {
          const offset=chainOffset(row);
          g.globalAlpha=1-atoms*.88;
          strand(offset,pitch*.9,light?'#94d4ad':'#82c8bf');
          strand(offset-.13,pitch*.38,'#d7f0c1');
          if(!atoms) continue;
          g.globalAlpha=atoms;
          const first=Math.floor((u-a-.6)/step),last=Math.ceil((u+a+.6)/step);
          if(k<60) {
            for(let j=first;j<=last;j++) {
              const t=j*step-u,z=Y(t)+offset;
              if(Math.abs(z)>b+.55) continue;
              const slope=(Y(t+step)-Y(t))/step;
              g.save();g.transform(1,slope,0,1,t,z);
              g.drawImage(residue(orientation(j)),-.15,-.5,.8,1);
              g.restore();
            }
            continue;
          }
          const points=[];
          g.beginPath();
          for(let j=first;j<=last;j++) {
            const t=j*step-u, sign=orientation(j);
            if(Math.abs(Y(t)+offset)>b+.55) continue;
            const group=sites.map(site=>{
              const x=t+site.x;
              return {x,y:Y(x)+offset+sign*site.y};
            });
            for(const [m,n] of bonds) {
              g.moveTo(group[m].x,group[m].y);g.lineTo(group[n].x,group[n].y);
            }
            points.push(group);
          }
          g.strokeStyle='#92ada5';g.lineWidth=.032;g.stroke();
          for(const group of points) for(let n=0;n<11;n++) {
            const {r,el}=sites[n],{x,y}=group[n];
            g.drawImage(sprites[el],x-r,y-r,2*r,2*r);
            if(r*res>12) {
              g.fillStyle='#fffbef';g.font='600 '+(.78*r)+'px system-ui';
              g.textAlign='center';g.textBaseline='middle';
              elementText(g,el,x,y);
            }
          }
        }
      }
      g.restore();
    },cached);
    return ctx.createPattern(sheet,'no-repeat');
  };
}
