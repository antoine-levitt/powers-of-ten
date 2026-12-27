// Botanical section. Paths stay in micrometres down to the individual sacs.
function leafRenderer(canvas,scene) {
  const {guard,pore,repeat,sac,membrane,blade,pavement}=scene;
  const tau=Math.PI*2;
  const foldColor='#b3511f',rimColor='#984c22';
  const cytoplasmField=cytoplasmRenderer();
  const drawAntenna=antennaRenderer(scene.antenna);
  // Keep the coverage key square and screen-aligned at every scale.
  // Translucent checks retain the geometry and colour underneath.
  const unfinished=document.createElement('canvas');
  unfinished.width=unfinished.height=36;
  const pen=unfinished.getContext('2d');
  for(const [x,y] of [[0,0],[18,18],[0,18],[18,0]]) {
    pen.fillStyle=x===y ? '#eeeaff3c' : '#31274933';
    pen.fillRect(x,y,18,18);
  }
  const ellipse=(x,y,a,b=a,angle=0)=>{
    const shape=new Path2D();
    shape.ellipse(x,y,a,b,angle,0,tau);
    return shape;
  };
  const stops=(grad,colors)=>{
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  };
  // Schematic cellulose in the primary wall. No decorative particles
  // are drawn over the cell interior, air or resolved molecules.
  function wallFibres() {
    const tile=document.createElement('canvas');
    tile.width=tile.height=384;
    const c=tile.getContext('2d');
    let seed=896;
    const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
    for(let i=0;i<180;i++) {
      const x=384*rand(), y=384*rand(), slope=(rand()-.5)*.8+(i%2?.28:-.85);
      c.strokeStyle=i%3?'#4793848a':'#246457a3';
      c.lineWidth=2+2*rand();
      for(const u of [x-384,x,x+384]) for(const v of [y-384,y,y+384]) {
        c.beginPath();c.moveTo(u,v);
        c.bezierCurveTo(u+45,v+slope*45+5,u+90,v+slope*90-7,u+139,v+slope*139);
        c.stroke();
      }
    }
    return tile;
  }
  const fibrils=wallFibres();
  function texture(ctx,image,period,dx=0,dy=0) {
    const pattern=ctx.createPattern(image,'repeat');
    pattern.setTransform(new DOMMatrix().translate(-dx%period,-dy%period).scale(period/image.width));
    return pattern;
  }
  // A symbolic bilayer with two opposed rows of polar heads. A tile spans
  // one full stack repeat so the rows remain registered with the lumen.
  function lipidTile() {
    const tile=document.createElement('canvas');
    tile.width=tile.height=512;
    const c=tile.getContext('2d');
    const scale=512/repeat;
    c.translate(0,256);
    c.scale(scale,scale);
    c.lineCap='round';
    const spacing=repeat/21;
    for(const side of [-1,1]) for(const dir of [-1,1]) for(let i=0;i<21;i++) {
      const x=spacing*(i+.5+.09*Math.sin(i*7.7+side+dir));
      const y=side*(sac-membrane)/2+dir*(membrane/2-.00039+.00006*Math.cos(i*2.7+dir));
      for(const sign of [-1,1]) {
        const u=x+sign*.000145, bend=.00009*Math.cos(i*4.82+sign);
        c.strokeStyle=sign===1?'#5ea475':'#42785c';
        c.lineWidth=.00017;
        c.beginPath();
        c.moveTo(u,y);
        c.lineTo(u+bend,y-dir*.00078);
        c.lineTo(u-.5*bend,y-dir*.00147);
        c.stroke();
      }
      const col=stops(c.createRadialGradient(x-.0001,y-.0001,0,x,y,.00034),['#dbef96','#66c599','#167770','#0e4b46']);
      c.fillStyle=col;
      c.fill(ellipse(x,y,.00034));
    }
    return tile;
  }
  const bilayer=filteredImage(lipidTile());
  // The unresolved silhouette is the envelope of the actual sacs.
  // Cache it separately so a cell viewed from afar never builds thousands
  // of subpixel membrane paths. Bridges also stay in the plastid frame.
  const outlines=new WeakMap(), bridges=new WeakMap();
  function paths(stack,detailed) {
    const {x,y,w,n}=stack;
    let result=outlines.get(stack);
    if(!result) {
      const block=new Path2D(),height=repeat*(n-1)+sac;
      block.roundRect(x-w/2,y-height/2,w,height,.016);
      result={block};
      outlines.set(stack,result);
    }
    if(!detailed || result.lipid) return result;
    const lipid=new Path2D(),core=new Path2D(),lumen=new Path2D();
    for(let i=0;i<n;i++) {
      const top=y+(i-(n-1)/2)*repeat-sac/2;
      for(const [path,inset] of [[lipid,0],[core,.0009],[lumen,membrane]]) {
        path.roundRect(x-w/2+inset,top+inset,w-2*inset,sac-2*inset,sac/2-inset);
      }
    }
    return Object.assign(result,{lipid,core,lumen});
  }
  // A stroke on a wall or a guard cell can become millions of pixels
  // wide. Only submit the stroke if one of its boundaries can actually
  // cross the viewport. Work in nm for accurate Canvas hit testing.
  const test=document.createElement('canvas').getContext('2d');
  const enlarged=new WeakMap();
  function strokeRegion(ctx,path,width,diameter) {
    const inv=ctx.getTransform().inverse();
    const {x,y}=inv.transformPoint({x:ctx.canvas.width/2,y:ctx.canvas.height/2});
    let nm=enlarged.get(path);
    if(!nm) {
      nm=new Path2D();
      nm.addPath(path,new DOMMatrix().scale(1000));
      enlarged.set(path,nm);
    }
    test.lineCap=ctx.lineCap;
    test.lineJoin=ctx.lineJoin;
    const contains=d=>{
      test.lineWidth=d*1000;
      return test.isPointInStroke(nm,x*1000,y*1000);
    };
    // Allow a pixel of antialiasing and the tolerance of the curve test.
    const margin=diameter*1.01+.001;
    if(!contains(width+margin)) return -1;
    if(width>margin && contains(width-margin)) return 1;
    return 0;
  }
  function section(ctx,viewport,dpr,margin) {
    const res=1e-6/viewport.pixel;
    const k=res*dpr;
    const w=ctx.canvas.width/k,h=ctx.canvas.height/k;
    const mid={x:viewport.min.x+w*.5e-6,y:viewport.min.y+h*.5e-6};
    const region=margin ? {...margin.local(mid),patch:margin.patch} : scene.neighbourhood(mid,w,h);
    const {edges,stomata,cells,plastids,mitochondria,nuclei,locate,stroke:touches}=region.patch;
    const x=region.x-w/2,y=region.y-h/2;
    const dx=mid.x*1e6-region.x,dy=mid.y*1e6-region.y;
    const visible=(u,v,r)=>u+r>=x && u-r<=x+w && v+r>=y && v-r<=y+h;
    const fade=(a,b)=>refinement(res,a,b);
    function fill(path,color) {
      ctx.fillStyle=color;
      ctx.fill(path);
    }
    function stroke(path,width,color) {
      if(res>1600 && width*res>300) {
        const extent=strokeRegion(ctx,path,width,Math.hypot(w,h));
        if(extent<0) return;
        if(extent>0) {
          ctx.fillStyle=color;
          // Preserve the local transform for patterns and gradients.
          const inv=ctx.getTransform().inverse();
          const centre=inv.transformPoint({x:ctx.canvas.width/2,y:ctx.canvas.height/2});
          const r=w+h;
          ctx.fillRect(centre.x-r,centre.y-r,2*r,2*r);
          return;
        }
      }
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.stroke(path);
    }
    // Paint in the same order as the tissue. A resolved organelle thus
    // hides the pattern of its host. Keep the pitch constant in CSS pixels
    // even inside a rotated organelle or a nanometre coordinate system.
    const level=scene.stage(viewport.pixel);
    let field;
    function paintCytoplasm(path,width) {
      if(level<2) return;
      field ??=cytoplasmField(ctx,viewport,dpr,
        !viewport.hideCoverage && scene.coverage.at('cytoplasm',level) && unfinished);
      const {pattern,matrix}=field;
      pattern.setTransform(ctx.getTransform().inverse().multiply(matrix));
      ctx.save();
      ctx.globalAlpha=fade(110,290);
      if(width) stroke(path,width,pattern);
      else fill(path,pattern);
      ctx.restore();
    }
    let pattern;
    function markIncomplete(id,path,width) {
      if(viewport.hideCoverage || !scene.coverage.at(id,level)) return;
      pattern ??=ctx.createPattern(unfinished,'repeat');
      ctx.save();
      if(!path) ctx.resetTransform();
      pattern.setTransform(ctx.getTransform().inverse().scale(dpr));
      if(width) stroke(path,width,pattern);
      else if(path) fill(path,pattern);
      else {
        ctx.fillStyle=pattern;
        ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
      }
      ctx.restore();
    }
    const wash=(x,y,r,...colors)=>stops(ctx.createRadialGradient(x,y,0,x,y,r),colors);
    const linear=(x,y,u,v,...colors)=>stops(ctx.createLinearGradient(x,y,u,v),colors);
    function granum(p,stack) {
      const {x:u,y:v,n}=stack;
      // A sac repeats every 15.7 nm. Resolve the individual lanes as
      // their separation grows from about half a pixel to three pixels.
      const detail=refinement(res*repeat,.55,3);
      const {block,lipid,core,lumen}=paths(stack,detail>0);
      if(detail<1) {
        const half=(n-1)*repeat/2+sac/2;
        fill(block,linear(u,v-half,u,v+half,'#4e923f','#145839','#0b4834'));
      }
      if(!detail) return;
      ctx.save();
      ctx.globalAlpha=detail;
      fill(block,'#98be48');
      markIncomplete('stroma',block);
      fill(lipid,'#063b39');
      const alpha=fade(1050,6700);
      if(res>120) {
        ctx.globalAlpha=fade(120,390)*(1-alpha*.85);
        stroke(lipid,.00065,'#064137');
        stroke(core,.0019,'#2b8a65');
      }
      if(alpha>0) {
        const image=bilayer(k*repeat);
        const pattern=ctx.createPattern(image,'repeat');
        pattern.setTransform(new DOMMatrix().translate(u,v-n*repeat/2).scale(repeat/image.width));
        ctx.globalAlpha=alpha;
        fill(lipid,pattern);
      }
      ctx.globalAlpha=detail;
      markIncomplete('lipid',lipid);
      fill(lumen,'#f9d55d');
      if(viewport.pixel<1e-9) {
        ctx.clip(lumen);
        drawWater(ctx,viewport,dpr);
      }
      ctx.restore();
      drawAntenna(ctx,p,stack,{x,y,w,h},res,dpr,level===5 ? markIncomplete : null);
    }
    // At molecular scales the surrounding cell can span tens of millions
    // of pixels. Skip it when an opaque organelle covers the entire view.
    if(w+h<4) {
      const r=Math.hypot(w,h)/2;
      for(const o of mitochondria) {
        if(!visible(o.x,o.y,o.a+.2)) continue;
        const {u,v}=o.local(region.x,region.y);
        // Bound the viewport in unit-ellipse coordinates. Include the
        // opaque half-stroke outside the rim, but never the soft shadow.
        const extent=Math.hypot(u/o.a,v/o.b)+r/o.b;
        const {rim,folds}=scene.mitochondrialShape(o);
        const margin=rim.width*.0005, radius=r*1000;
        const allRim=rim.contains(u,v,-radius);
        if(!allRim && extent>1+margin/o.a) continue;
        ctx.save();
        const interior=extent<1-margin/o.b;
        // Avoid even the organelle's own strokes when they are far
        // outside a molecular view, or one band covers every pixel.
        const allFold=folds.contains(u,v,-radius);
        if(allFold || (allRim && !folds.contains(u,v,radius))) {
          ctx.resetTransform();
          ctx.fillStyle=allFold ? foldColor : rimColor;
          ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
        } else if(interior && viewport.pixel<=1e-9/16 && !folds.contains(u,v,radius)) {
          drawWater(ctx,viewport,dpr);
        } else {
          ctx.setTransform(k,0,0,k,-x*k,-y*k);
          o.apply(ctx);
          drawMitochondrion(o,interior);
        }
        markIncomplete('mitochondrion');
        ctx.restore();
        return;
      }
      for(const o of nuclei) {
        if(!visible(o.x,o.y,o.a)) continue;
        const {u,v}=o.local(region.x,region.y);
        if(Math.hypot(u/o.a,v/o.b)+(r+.07)/o.b>=1) continue;
        ctx.save();
        ctx.setTransform(k,0,0,k,-x*k,-y*k);
        o.apply(ctx);
        nucleus(o,null);
        ctx.restore();
        return;
      }
      for(const p of plastids) {
        if(!visible(p.x,p.y,p.a)) continue;
        const q=p.local(x+w/2,y+h/2);
        if(Math.hypot(q.u/p.a,q.v/p.b)+(r+.17)/p.b>=1) continue;
        ctx.save();
        ctx.setTransform(k,0,0,k,-x*k,-y*k);
        p.apply(ctx);
        ctx.fillStyle=stroma(p);
        ctx.fillRect(q.u-r,q.v-r,2*r,2*r);
        markIncomplete('stroma');
        stacks(p);
        ctx.restore();
        return;
      }
    }
    if(margin) {
      ctx.save();
      ctx.resetTransform();
      ctx.fillStyle='#113e36';
      ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
      drawAir(ctx,viewport,dpr);
      ctx.setTransform(k,0,0,k,-x*k,-y*k);
      for(const {x:u,y:v,path} of cells) {
        if(!visible(u,v,14)) continue;
        stroke(path,1.3,'#06252280');
        fill(path,wash(u-3,v-4,15,'#e1ed83','#9acc48','#328043'));
        ctx.save();
        ctx.clip(path);
        drawWater(ctx,viewport,dpr);
        if(level<4) markIncomplete('vacuole');
        stroke(path,9,'#40984344');
        paintCytoplasm(path,9);
        stroke(path,1.6,'#17553280');
        ctx.restore();
        stroke(path,.54,'#0c412f');
        stroke(path,.42,'#e5e887');
        markIncomplete('wall',path,.42);
      }
      contents(false);
      ctx.restore();
      return;
    }
    const {inside,u,v,inPore}=locate(region.x,region.y);
    const diameter=Math.hypot(w,h);
    const inGuard=inside && diameter<9 && !touches(guard,Math.abs(u),v,diameter);
    const walls=new Path2D();
    for(const e of edges) if(visible(e.x,e.y,e.r)) walls.addPath(e.edge);
    const nearWall=!inGuard && (diameter>12 || touches(walls,region.x,region.y,diameter+5.1));
    ctx.save();
    ctx.resetTransform();
    if(inPore && diameter<4.4 && !touches(pore,u,v,diameter+1.2) && k/dpr>=200) {
      // The pore fits inside the section. No plant paths reach this field.
      drawAir(ctx,viewport,dpr);
      ctx.restore();
      return;
    }
    ctx.setTransform(k,0,0,k,-x*k,-y*k);
    ctx.lineJoin=ctx.lineCap='round';
    ctx.fillStyle='#85c2a8';
    ctx.fillRect(x-1,y-1,w+2,h+2);
    for(const {x:u,y:v,seed} of cells) {
      if(!visible(u,v,16)) continue;
      fill(ellipse(u,v,16),wash(u-1,v-1,16,seed(22)<.48?'#e7f2ab':'#c6ebc6','#c7e298b3','#eaffad00'));
    }
    if(!inGuard) {
      drawWater(ctx,viewport,dpr);
      if(level<4) markIncomplete('vacuole');
    }
    if(nearWall) {
      // A soft cytoplasmic rim, tonoplast, and a shared triple-layer wall.
      for(const [width,col] of [[5,'#1064540d'],[3.6,'#21634024'],[3,'#ecffbf85'],
          [2.91,'#38857583'],[2.88,'#9cc46f'],[2.7,'#b4d976'],[1.9,'#a4d05d'],[1.25,'#4e9e56'],
          [.84,'#246f56'],[.59,'#125049']]) stroke(walls,width,col);
      paintCytoplasm(walls,2.9);
      stroke(walls,.35,'#0c5244');
      stroke(walls,.334,'#d7e899');
      if(res>45) {
        ctx.globalAlpha=fade(45,150);
        stroke(walls,.327,texture(ctx,fibrils,.43,dx,dy));
        ctx.globalAlpha=1;
      }
      stroke(walls,.044,'#74562d');
      stroke(walls,.034,'#e7aa42');
      stroke(walls,.012,'#fff093');
      markIncomplete('wall',walls,.35);
    }
    function stacks(p) {
      scene.prepare(p);
      // Thin bridges join successive stacks in each row.
      const centre=p.local(region.x,region.y);
      const halfHeight=(Math.abs(p.sn)*w+Math.abs(p.cs)*h)/2;
      for(const row of p.rows) {
        if(Math.abs(row[0].y-centre.v)>halfHeight+.14) continue;
        let arc=bridges.get(row);
        if(!arc) {
          arc=new Path2D();
          row.forEach(({x,y},i)=>i?arc.lineTo(x,y):arc.moveTo(x,y));
          bridges.set(row,arc);
        }
        stroke(arc,.016,'#165733');
        stroke(arc,.006,'#9bb748');
        markIncomplete('membrane',arc,.016);
        for(const stack of row) {
          const {x:u,y:v}=stack;
          if(!visible(p.x+u*p.cs-v*p.sn,p.y+u*p.sn+v*p.cs,.32)) continue;
          granum(p,stack);
        }
      }
    }
    function stroma({a,b}) {
      return wash(-.3*a,-.55*b,1.66*a,'#d7f358','#89cc3e','#23884b','#06433a');
    }
    function chloroplast(p,path) {
      fill(path,stroma(p));
      markIncomplete('stroma',path);
      ctx.save();
      ctx.clip(path);
      stroke(path,.32,'#083d2e33');
      stroke(path,.15,'#063c3860');
      stroke(path,.086,'#095637');
      stroke(path,.052,'#0e382d');
      stroke(path,.042,'#dbed86');
      stroke(path,.012,'#285844');
      const reveal=fade(4,17);
      if(reveal) {
        ctx.globalAlpha=reveal;
        stacks(p);
        ctx.globalAlpha=1;
      }
      stroke(path,.034,'#ceec8c');
      stroke(path,.022,'#13553c');
      stroke(path,.013,'#d6ee8f');
      markIncomplete('membrane',path,.052);
      ctx.restore();
      stroke(path,.007,'#0c4131');
    }
    function nucleus(o,path) {
      const {a,b}=o;
      const color=wash(-a*.32,-b*.4,a*1.35,'#daefe8','#93bbb8','#548997','#355769');
      if(path) {
        fill(path,color);
        stroke(path,.13,'#295b6480');
        stroke(path,.063,'#deffc9');
        stroke(path,.02,'#1b6064');
      } else {
        const {u,v}=o.local(region.x,region.y);
        const r=w+h;
        ctx.fillStyle=color;
        ctx.fillRect(u-r,v-r,2*r,2*r);
      }
      const {x,y,rx,ry}=scene.nucleolus(o);
      const spot=ellipse(x,y,rx,ry);
      fill(spot,wash(a*.18,b*.1,b*.51,'#8baeb0','#435b79','#303e5a'));
      stroke(spot,.026,'#e3ffde90');
      markIncomplete('nucleus',path);
    }
    function drawMitochondrion(o,interior=false) {
      const {rim,folds}=scene.mitochondrialShape(o);
      ctx.scale(.001,.001);
      ctx.lineCap='round';
      fill(rim.path,linear(0,-1000*o.b,0,1000*o.b,'#f2ae3d','#ffe99c','#dc743a'));
      if(viewport.pixel<=1e-9) {
        ctx.save();
        if(!interior) ctx.clip(rim.path);
        drawWater(ctx,viewport,dpr);
        ctx.restore();
      }
      if(!interior) stroke(rim.path,rim.width,rimColor);
      ctx.globalAlpha=fade(4,14);
      if(ctx.globalAlpha) stroke(folds.path,folds.width,foldColor);
      ctx.globalAlpha=1;
    }
    function contents(inside) {
      for(const [list,paint] of [[plastids,chloroplast],[nuclei,nucleus],[mitochondria,o=>drawMitochondrion(o)]]) {
        for(const o of list) {
          if(!!o.side!==inside || !visible(o.x,o.y,o.a+.2)) continue;
          ctx.save();
          o.apply(ctx);
          const path=ellipse(0,0,o.a,o.b);
          stroke(path,.33,'#0a534520');
          stroke(path,.17,'#00443339');
          paint(o,path);
          if(list===mitochondria) markIncomplete('mitochondrion',path);
          ctx.restore();
        }
      }
    }
    if(!inGuard) contents(false);
    for(const frame of stomata) {
      if(!visible(frame.x,frame.y,13)) continue;
      ctx.save();
      frame.apply(ctx);
      for(const side of [-1,1]) {
        ctx.save();
        ctx.scale(side,1);
        for(const [width,color] of [[2.3,'#00524518'],[1.54,'#00403429'],[.91,'#00443978'],[.63,'#063c31']])
          stroke(guard,width,color);
        ctx.restore();
      }
      for(const side of [-1,1]) {
        ctx.save();
        ctx.scale(side,1);
        fill(guard,linear(1,-8,8,9,'#d9ed55','#98cc33','#7abe35','#438934'));
        ctx.clip(guard);
        stroke(guard,3.8,'#cef6454f');
        stroke(guard,2.4,'#529e3982');
        stroke(guard,1.4,'#246c37a8');
        paintCytoplasm(guard);
        stroke(guard,.81,'#093d32');
        stroke(guard,.63,'#f3fa9a');
        stroke(guard,.37,'#89b44c');
        stroke(guard,.16,'#376f3b');
        markIncomplete('wall',guard,.63);
        ctx.restore();
      }
      fill(pore,wash(0,0,5,'#193d40','#08232b'));
      ctx.save();
      ctx.clip(pore);
      drawAir(ctx,viewport,dpr);
      ctx.restore();
      stroke(pore,1.18,'#154b3085');
      stroke(pore,.87,'#0a4637');
      stroke(pore,.75,'#879c44');
      stroke(pore,.54,'#e7f078');
      stroke(pore,.32,'#a5bf54');
      stroke(pore,.18,'#467438');
      markIncomplete('wall',pore,.75);
      ctx.restore();
    }
    contents(true);
    ctx.restore();
  }
  // The two cached plates share the section's coordinate system. Blend
  // in log space so changing phone resolution doesn't change the biology.
  // Generated from this geometry by bake-leaf.cjs. They only replace
  // distant views. All hit testing and close views use the original paths.
  function plates() {
    const tissue=document.createElement('canvas');
    tissue.width=pavement.width*4; tissue.height=pavement.height*4;
    // Show the same structures as the live view at the handoff, even
    // though the baked raster uses only four samples per micrometre.
    section(tissue.getContext('2d'),{min:scene.centre,pixel:1e-6/12},4/12);
    return {tissue,relief:surfaceRelief(scene)};
  }
  // The tear spans few pixels when zooming out. Save just that small
  // rectangle of intact skin so we can blend it back over the new drawing.
  const intact=document.createElement('canvas');
  const relief=scene.maps && filteredImage(scene.maps.relief);
  const tissue=scene.maps && filteredImage(scene.maps.tissue);
  function draw(ctx,viewport,dpr) {
    const {min,pixel}=viewport, {width:w,height:h}=ctx.canvas;
    const k=1e-6/pixel, scale=k*dpr;
    const x=(min.x-scene.centre.x)*1e6,y=(min.y-scene.centre.y)*1e6;
    const left=-min.x*scale*1e6,top=-min.y*scale*1e6;
    const surface=refinement(k,.041,.86), interior=refinement(k,.82,7);
    // Keep the large veins visible as variations in transmitted light
    // through the relief. The cutaway progressively removes that lighting.
    const light=surface*(1-refinement(k,.52,5.2));
    const relation=blade.relation(min,pixel*w/dpr,pixel*h/dpr);
    ctx.save();ctx.resetTransform();
    function background() {
      ctx.globalAlpha=1;
      const shade=ctx.createRadialGradient(w*.32,0,0,w*.5,h*.4,Math.hypot(w,h)*.75);
      shade.addColorStop(0,'#274939');shade.addColorStop(.58,'#112e2a');shade.addColorStop(1,'#061a20');
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
      if(k>2) drawAir(ctx,viewport,dpr);
    }
    if(relation!==1) {
      background();
      if(relation===-1) {ctx.restore();return;}
      const factor=blade.unit*1e6*scale;
      // Clip only near the edge. Transform the silhouette before drawing
      // any detail, including when a viewport straddles blade and air.
      ctx.setTransform(factor,0,0,factor,left,top);
      ctx.clip(blade.boundary);
      ctx.resetTransform();
    }
    if(surface<1) {
      ctx.fillStyle='#153629';ctx.fillRect(0,0,w,h);
      ctx.imageSmoothingQuality=scale<.025 ? 'medium' : 'low';
      ctx.drawImage(blade.source,left,top,scene.width*1e6*scale,scene.height*1e6*scale);
    }
    function plate(sample,alpha) {
      const image=sample(scale*pavement.width);
      const pattern=ctx.createPattern(image,'repeat');
      const sx=scale*pavement.width/image.width,sy=scale*pavement.height/image.height;
      pattern.setTransform(new DOMMatrix([sx,0,0,sy,-(x%pavement.width)*scale,-(y%pavement.height)*scale]));
      ctx.globalAlpha=alpha;ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
    }
    const detail=refinement(k,8,17);
    if(detail) {
      section(ctx,viewport,dpr);
      if(detail<1) plate(tissue,1-detail);
      if(interior<1) plate(relief,1-interior);
    } else {
      if(surface) plate(relief,surface);
      if(interior) plate(tissue,interior);
    }
    if(light) {
      ctx.globalCompositeOperation='soft-light';
      ctx.globalAlpha=.83*light;
      ctx.drawImage(blade.source,left,top,scene.width*1e6*scale,scene.height*1e6*scale);
    }
    const margin=scene.margin;
    if(margin?.enabled && k>.12) {
      const a=margin.local(min);
      if(margin.nearby(a.x+w/(2*scale),a.y+h/(2*scale),w/(2*scale),h/(2*scale))) {
        ctx.globalCompositeOperation='source-over';
        ctx.globalAlpha=1;
        const blend=refinement(k,.12,.75);
        const left=Math.floor((8-a.x)*scale)-2,top=Math.floor((-98-a.y)*scale)-2;
        if(blend<1) {
          intact.width=Math.ceil(84*scale)+4;
          intact.height=Math.ceil(188*scale)+4;
          intact.getContext('2d').drawImage(ctx.canvas,-left,-top);
        }
        ctx.setTransform(scale,0,0,scale,-a.x*scale,-a.y*scale);
        ctx.lineJoin='round';
        const {peel,missing}=margin;
        const outline=1-refinement(k,65,112);
        function rim(path,width,color) {
          if(!outline) return;
          ctx.globalAlpha=outline;
          ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(path);
        }
        ctx.save();
        ctx.clip(peel);
        section(ctx,viewport,dpr,margin);
        for(const [width,col] of [[6,'#10201940'],[3.4,'#10201966'],[1.65,'#081b1473']]) rim(peel,width,col);
        ctx.save();
        ctx.clip(missing);
        ctx.resetTransform();
        background();
        ctx.restore();
        rim(missing,.92,'#522e16');
        rim(missing,.52,'#d89845');
        ctx.restore();
        rim(peel,1.12,'#855424');
        rim(peel,.76,'#ffc471');
        rim(peel,.34,'#fff3bb');
        if(blend<1) {
          ctx.resetTransform();
          ctx.globalAlpha=1-blend;
          ctx.drawImage(intact,left,top);
        }
      }
    }
    ctx.restore();
  }
  // The first use of a large image can require a decode and a full
  // reduction chain. Pre-filter one plate at a time outside the gesture.
  const warm=scene.maps ? [()=>relief(128),()=>tissue(512)] : [];
  const render=interactiveRenderer(canvas,draw,v=>v.pixel<9e-6,{warm});
  render.plates=plates;
  return render;
}
