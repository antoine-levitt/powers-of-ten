// Botanical section. Paths stay in micrometres down to the individual sacs.
function leafRenderer(canvas,scene,invalidate) {
  const {guard,pore,repeat,sac,membrane,blade,pavement}=scene;
  const planet=scene.globe && planetRenderer(scene,invalidate,{draw:drawBlade,section});
  const ground=scene.floor && lazy(()=>forestRenderer(scene,section));
  // Molecular sprites and membrane tiles are unnecessary overhead for
  // a visitor who stays on the globe or enters another material.
  function lazy(create) {
    let render;
    return (...args)=>(render??=create())(...args);
  }
  const tau=Math.PI*2;
  const foldColor='#b3511f',rimColor='#984c22';
  const cytoplasmField=lazy(cytoplasmRenderer);
  const drawChromatin=lazy(()=>chromatinRenderer(scene.chromatin));
  const drawAntenna=lazy(()=>antennaRenderer(scene.antenna));
  const ellipse=(x,y,a,b=a,angle=0)=>{
    const shape=new Path2D();
    shape.ellipse(x,y,a,b,angle,0,tau);
    return shape;
  };
  const stops=(grad,colors)=>{
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  };
  const wallField=lazy(()=>wallRenderer(scene.wall));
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
  const bilayer=lazy(()=>filteredImage(lipidTile()));
  // The unresolved silhouette is the envelope of the actual sacs.
  // Cache it separately so a cell viewed from afar never builds thousands
  // of subpixel membrane paths. Bridges also stay in the plastid frame.
  const outlines=new WeakMap(), bridges=new WeakMap(), silhouettes=new WeakMap();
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
  // The epidermis uses a small set of recurring organelle sizes. At
  // cell scale, reuse one drawing per size. Each stamp is painted by the
  // same section renderer, in the organelle's own frame.
  const stamps=new Map();
  function stamp(ctx,kind,{a,b}) {
    const key=kind+','+a+','+b;
    let tile=stamps.get(key);
    const density=32;
    if(!tile) {
      tile=document.createElement('canvas');
      tile.width=2*Math.ceil((a+.25)*density);
      tile.height=2*Math.ceil((b+.25)*density);
      const patch={plastids:[],nuclei:[],mitochondria:[]};
      patch[kind].push({...placement(0,0),a,b});
      const v={min:{x:0,y:0},pixel:1e-6/density};
      section(tile.getContext('2d'),v,1,false,{x:0,y:0,patch,stamp:true});
      stamps.set(key,tile);
    }
    const w=tile.width/density,h=tile.height/density;
    ctx.drawImage(tile,-w/2,-h/2,w,h);
  }
  function section(ctx,viewport,dpr,ridge=false,custom) {
    const res=1e-6/viewport.pixel;
    const k=res*dpr;
    const w=ctx.canvas.width/k,h=ctx.canvas.height/k;
    const mid={x:viewport.min.x+w*.5e-6,y:viewport.min.y+h*.5e-6};
    const region=custom ?? scene.neighbourhood(mid,w,h,ridge);
    const {edges,stomata,cells,plastids,mitochondria,nuclei,locate,stroke:touches}=region.patch;
    const x=region.x-w/2,y=region.y-h/2;
    const visible=(u,v,r)=>u+r>=x && u-r<=x+w && v+r>=y && v-r<=y+h;
    const fade=(a,b)=>refinement(res,a,b);
    function fill(path,color) {
      ctx.fillStyle=color;
      ctx.fill(path);
    }
    function stroke(path,width,color) {
      // Paths may be in µm or nm. Compare lengths in the path's own frame.
      if(res>1600) {
        const m=ctx.getTransform(),scale=Math.hypot(m.a,m.b);
        if(width*scale>300*dpr) {
          const extent=strokeRegion(ctx,path,width,Math.hypot(ctx.canvas.width,ctx.canvas.height)/scale);
          if(extent<0) return;
          if(extent>0) {
            ctx.fillStyle=color;
            // Preserve the local transform for patterns and gradients.
            const inv=ctx.getTransform().inverse();
            const centre=inv.transformPoint({x:ctx.canvas.width/2,y:ctx.canvas.height/2});
            const r=(ctx.canvas.width+ctx.canvas.height)/scale;
            ctx.fillRect(centre.x-r,centre.y-r,2*r,2*r);
            return;
          }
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
      field ??=cytoplasmField(ctx,viewport,dpr);
      const {pattern,matrix}=field;
      ctx.save();
      ctx.globalAlpha=fade(110,290);
      if(path) {
        pattern.setTransform(ctx.getTransform().inverse().multiply(matrix));
        stroke(path,width,pattern);
      } else {
        // The guard cell clip is already in device space. Keep the
        // molecular image there too, even for reflected, rotated cells.
        ctx.resetTransform();
        pattern.setTransform(matrix);
        ctx.fillStyle=pattern;
        ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
      }
      ctx.restore();
    }
    // Resolve the wall only if this stroke reaches the viewport. In a
    // molecular view the enclosing cell is millions of pixels across.
    const wallPatterns=[];
    function paintWall(path,width,middle=false) {
      const alpha=middle ? fade(520,1150) : fade(150,720);
      if(!alpha || strokeRegion(ctx,path,width,Math.hypot(w,h))<0) return;
      const pattern=wallPatterns[+middle] ??=wallField(ctx,viewport,dpr,middle);
      pattern.setTransform(ctx.getTransform().inverse());
      ctx.save();
      ctx.globalAlpha=alpha;
      stroke(path,width,pattern);
      ctx.restore();
    }
    function coat(path,width,kind='lipid') {
      if(res<1000) return;
      materials.field(kind).paint(ctx,viewport,dpr,pattern=>{
        if(width) stroke(path,width,pattern);
        else if(path) fill(path,pattern);
        else {
          ctx.fillStyle=pattern;
          ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
        }
      });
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
      if(res>1000) {
        ctx.save();ctx.clip(block);drawWater(ctx,viewport,dpr);ctx.restore();
      }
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
      scene.lipids.paint(ctx,stack,res,dpr,lipid);
      fill(lumen,'#f9d55d');
      if(viewport.pixel<1e-9) {
        ctx.clip(lumen);
        drawWater(ctx,viewport,dpr);
      }
      ctx.restore();
      drawAntenna(ctx,p,stack,{x,y,w,h},res,dpr);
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
          coat();
          if(allFold) {
            ctx.setTransform(k,0,0,k,-x*k,-y*k);
            o.apply(ctx);ctx.scale(.001,.001);
            synthases(o);
          }
        } else if(interior && viewport.pixel<=1e-9/16 && !folds.contains(u,v,radius)) {
          scene.fluids.matrix.paint(ctx,viewport,dpr);
        } else {
          ctx.setTransform(k,0,0,k,-x*k,-y*k);
          o.apply(ctx);
          drawMitochondrion(o,interior);
        }
        ctx.restore();
        return;
      }
      for(const o of nuclei) {
        if(!visible(o.x,o.y,o.a)) continue;
        const {u,v}=o.local(region.x,region.y);
        if(Math.hypot(u/o.a,v/o.b)+(r+.09)/o.b>=1) continue;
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
        scene.fluids.stroma.paint(ctx,viewport,dpr);
        stacks(p);
        ctx.restore();
        return;
      }
    }
    if(custom) {
      // The surrounding tissue has already painted the cell and clipped
      // this layer to its organelles. Reuse the full molecular renderers.
      ctx.save();
      ctx.setTransform(k,0,0,k,-x*k,-y*k);
      contents(false);
      ctx.restore();
      return;
    }
    const {inside,u,v,inPore}=locate(region.x,region.y);
    const diameter=Math.hypot(w,h);
    const inGuard=inside && diameter<9 && !touches(guard,Math.abs(u),v,diameter);
    // At atomic scale a guard cell can span millions of pixels. When
    // both walls are out of frame, draw the cytoplasm in screen space
    // instead of clipping the molecular pattern to that huge path.
    if(inGuard && level>=3 && !touches(guard,Math.abs(u),v,.63+diameter+.002)
        && !touches(pore,u,v,.75+diameter+.002)) {
      ctx.save();
      paintCytoplasm();
      ctx.lineJoin=ctx.lineCap='round';
      ctx.setTransform(k,0,0,k,-x*k,-y*k);
      contents(true);
      ctx.restore();
      return;
    }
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
      scene.fluids.vacuole.paint(ctx,viewport,dpr);
    }
    if(nearWall) {
      // A soft cytoplasmic rim, tonoplast, and a shared triple-layer wall.
      if(res<24) {
        // Merge the narrow highlights while the middle lamella is
        // less than a pixel wide. All bands follow the same cell edges.
        for(const [width,col] of [[2.93,'#c7dd85'],[1.9,'#a4d05d'],[1.2,'#4e9e56'],
            [.68,'#175843'],[.34,'#d7e899'],[.05,'#c59a47']]) stroke(walls,width,col);
      } else {
        ctx.globalAlpha=1-fade(250,620);
        if(ctx.globalAlpha) for(const [width,col] of [[5,'#1064540d'],[3.6,'#21634024'],[3,'#ecffbf85'],
            [2.91,'#38857583'],[2.88,'#9cc46f'],[2.7,'#b4d976'],[1.9,'#a4d05d'],[1.25,'#4e9e56'],
            [.84,'#246f56'],[.59,'#125049']]) stroke(walls,width,col);
        ctx.globalAlpha=1;
        if(res>250) {
          ctx.globalAlpha=fade(250,620);
          stroke(walls,2.912,'#357567');
          coat(walls,2.912);
          ctx.globalAlpha=1;
        }
        paintCytoplasm(walls,2.9);
        stroke(walls,.35,'#0c5244');
        coat(walls,.35);
        stroke(walls,.334,'#d7e899');
        paintWall(walls,.334);
        if(res<1150) stroke(walls,.034+.010*(1-fade(520,1150)),'#74562d');
        stroke(walls,.034,'#e7aa42');
        stroke(walls,.012,'#fff093');
        paintWall(walls,.034,true);
      }
    }
    function stacks(p) {
      scene.prepare(p);
      // Below the resolution of individual membranes, batch all the
      // silhouettes into a single path in the chloroplast's own frame.
      if(res*repeat<.55) {
        let shape=silhouettes.get(p);
        if(!shape) {
          shape=new Path2D();
          for(const row of p.rows) for(const stack of row) shape.addPath(paths(stack,false).block);
          silhouettes.set(p,shape);
        }
        fill(shape,'#195831');
        return;
      }
      // Thin bridges join successive stacks in each row.
      const centre=p.local(region.x,region.y);
      const halfHeight=(Math.abs(p.sn)*w+Math.abs(p.cs)*h)/2;
      for(const row of p.rows) {
        if(Math.abs(row[0].y-centre.v)>halfHeight+.25) continue;
        let arc=bridges.get(row);
        if(!arc) {
          arc=new Path2D();
          row.forEach(({x,y},i)=>i?arc.lineTo(x,y):arc.moveTo(x,y));
          bridges.set(row,arc);
        }
        stroke(arc,.016,'#165733');
        stroke(arc,.006,'#9bb748');
        coat(arc,.016);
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
      // A thin translucent rim separates the plastid from its host.
      stroke(path,.22,'#f3ffe643');
      fill(path,stroma(p));

      ctx.save();
      ctx.clip(path);
      scene.fluids.stroma.paint(ctx,viewport,dpr);
      stroke(path,.32,'#083d2e33');
      stroke(path,.2,'#deffad3d');
      stroke(path,.15,'#063c3860');
      stroke(path,.086,'#095637');
      stroke(path,.052,'#0e382d');
      stroke(path,.042,'#dbed86');
      stroke(path,.012,'#285844');
      const reveal=custom?.stamp ? 0 : fade(4,17);
      if(reveal) {
        ctx.globalAlpha=reveal;
        stacks(p);
        ctx.globalAlpha=1;
      }
      stroke(path,.034,'#ceec8c');
      stroke(path,.022,'#13553c');
      stroke(path,.013,'#d6ee8f');
      coat(path,.052);
      ctx.restore();
      if(res<1000) stroke(path,.007,'#0c4131');
    }
    function nucleus(o,path) {
      const {a,b}=o;
      const color=wash(-a*.32,-b*.4,a*1.35,'#daefe8','#93bbb8','#548997','#355769');
      const {u,v}=o.local(region.x,region.y);
      const radius=Math.hypot(w,h)/2;
      if(path) fill(path,color);
      else {
        ctx.fillStyle=color;
        ctx.fillRect(u-radius,v-radius,2*radius,2*radius);
      }
      const {x,y,rx,ry,path:spot}=scene.nucleolus(o);
      const distance=Math.hypot((u-x)/rx,(v-y)/ry);
      if(distance+radius/ry<=.90) {
        ctx.fillStyle=wash(a*.18,b*.1,b*.51,'#8baeb0','#435b79','#303e5a');
        ctx.fillRect(u-radius,v-radius,2*radius,2*radius);
        scene.fluids.nucleolus.paint(ctx,viewport,dpr);
        return;
      }
      if(res>110) {
        ctx.save();
        if(path) ctx.clip(path);
        if(res>1000) drawWater(ctx,viewport,dpr);
        ctx.globalAlpha=fade(110,430);
        ctx.translate(scene.nuclearOrigin,0);
        drawChromatin(ctx,u-scene.nuclearOrigin,v,radius,res,dpr);
        ctx.restore();
      }
      if(distance-radius/ry<=1.10) {
        fill(spot,wash(a*.18,b*.1,b*.51,'#8baeb0','#435b79','#303e5a'));
        ctx.save();ctx.clip(spot);scene.fluids.nucleolus.paint(ctx,viewport,dpr);ctx.restore();
      }
      if(path) {
        stroke(path,.13,'#295b6480');
        stroke(path,.063,'#deffc9');
        stroke(path,.02,'#1b6064');
        coat(path,.063);
        if(res>26) {
          for(const pore of scene.nuclearRim(o).pores) {
            if(Math.hypot(pore.x-u,pore.y-v)>radius+.055) continue;
            const ring=ellipse(pore.x,pore.y,.05);
            fill(ring,'#204854');
            for(let j=0;j<8;j++) {
              const t=pore.rotation+j*tau/8;
              const x=pore.x+.035*Math.cos(t),y=pore.y+.035*Math.sin(t);
              fill(ellipse(x,y,.014),wash(x-.004,y-.004,.019,'#fcecca','#d39461','#504462'));
            }
            coat(ring,null,'actin');
            const channel=ellipse(pore.x,pore.y,.021);
            fill(channel,'#193247');
            if(res>1000) {
              ctx.save();ctx.clip(channel);drawWater(ctx,viewport,dpr);ctx.restore();
            }
          }
        }
      }
    }
    function synthases(o) {
      if(res<240) return;
      const {heads}=scene.mitochondrialShape(o);
      const {u,v}=o.local(region.x,region.y),r=Math.hypot(w,h)*500+5.5;
      ctx.save();
      ctx.globalAlpha=fade(240,1100);
      for(const {x,y} of heads) {
        if(Math.abs(x-u*1000)>r || Math.abs(y-v*1000)>r) continue;
        const head=ellipse(x,y,5.5);
        fill(head,'#532548');
        for(let i=0;i<6;i++) {
          const a=i*tau/6;
          chemistry.sphere(ctx,x+3.45*Math.cos(a),y+3.45*Math.sin(a),1.99,i%2?'#ffcd68':'#ff9671','#762d32');
        }
        chemistry.sphere(ctx,x,y,1.66,'#cc9add','#532449');
        coat(head,null,'synthase');
      }
      ctx.restore();
    }
    function drawMitochondrion(o,interior=false) {
      const {rim,folds}=scene.mitochondrialShape(o);
      ctx.scale(.001,.001);
      ctx.lineCap='round';
      fill(rim.path,linear(0,-1000*o.b,0,1000*o.b,'#f2ae3d','#ffe99c','#dc743a'));
      if(viewport.pixel<=1e-9) {
        ctx.save();
        if(!interior) ctx.clip(rim.path);
        scene.fluids.matrix.paint(ctx,viewport,dpr);
        ctx.restore();
      }
      if(!interior) {
        stroke(rim.path,rim.width,rimColor);
        coat(rim.path,rim.width);
      }
      ctx.globalAlpha=fade(4,14);
      if(ctx.globalAlpha) stroke(folds.path,folds.width,foldColor);
      coat(folds.path,folds.width);
      ctx.globalAlpha=1;
      synthases(o);
    }
    function contents(inside) {
      for(const [list,paint] of [[plastids,chloroplast],[nuclei,nucleus],[mitochondria,o=>drawMitochondrion(o)]]) {
        for(const o of list) {
          if(!!o.side!==inside || !visible(o.x,o.y,o.a+.2)) continue;
          ctx.save();
          o.apply(ctx);
          if(!custom && res<26) {
            stamp(ctx,list===plastids?'plastids':list===nuclei?'nuclei':'mitochondria',o);
            // Each chloroplast has its own stack layout and orientation.
            if(list===plastids) {
              ctx.globalAlpha=fade(4,17);
              stacks(o);
            }
            ctx.restore();
            continue;
          }
          const path=list===nuclei ? scene.nuclearRim(o).path : ellipse(0,0,o.a,o.b);
          stroke(path,.33,'#0a534520');
          stroke(path,.17,'#00443339');
          paint(o,path);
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
        if(level>=3) paintWall(guard,.63);
        fill(guard,linear(1,-8,8,9,'#d9ed55','#98cc33','#7abe35','#438934'));
        ctx.clip(guard);
        stroke(guard,3.8,'#cef6454f');
        stroke(guard,2.4,'#529e3982');
        stroke(guard,1.4,'#246c37a8');
        paintCytoplasm();
        if(level<3) stroke(guard,.81,'#093d32');
        stroke(guard,.63,'#f3fa9a');
        stroke(guard,.37,'#89b44c');
        stroke(guard,.16,'#376f3b');
        paintWall(guard,.63);
        ctx.restore();
      }
      fill(pore,wash(0,0,5,'#193d40','#08232b'));
      ctx.save();
      ctx.clip(pore);
      drawAir(ctx,viewport,dpr);
      ctx.restore();
      if(level<3) {
        stroke(pore,1.18,'#154b3085');
        stroke(pore,.87,'#0a4637');
      }
      stroke(pore,.75,'#879c44');
      stroke(pore,.54,'#e7f078');
      stroke(pore,.32,'#a5bf54');
      stroke(pore,.18,'#467438');
      paintWall(pore,.75);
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
  const stream=scene.maps && leafPlates(scene.maps,invalidate);
  let ribPlate;
  function elongatedPlate() {
    const tile=document.createElement('canvas');
    tile.width=pavement.width*2;tile.height=pavement.height*2;
    section(tile.getContext('2d'),{min:scene.centre,pixel:1e-6/12},2/12,true);
    return filteredImage(tile);
  }
  let litter;
  function draw(ctx,viewport,dpr,trace,moving) {
    if(viewport.site?.atom) return scene.atomic.paint(ctx,viewport,dpr,moving,draw);
    const {min,pixel}=viewport, {width:w,height:h}=ctx.canvas;
    const material=viewport.site && (viewport.site.habitat || viewport.site.kind!=='wood');
    if(planet && (material || pixel>.00048)) {
      // A late background must never paint over the reference leaf.
      planet(ctx,!material && pixel<.003 ? {...viewport,defer:null} : viewport,dpr,moving);
      if(material || pixel>=.003) return;
      // The ground illustration and leaf have their own shadows and
      // opaque passes. Fade them in as a single layer over the clearing.
      if(pixel>.0008) {
        litter??=document.createElement('canvas');
        if(litter.width!==w || litter.height!==h) {litter.width=w;litter.height=h;}
        const layer=litter.getContext('2d');
        layer.clearRect(0,0,w,h);
        drawBlade(layer,viewport,dpr,false);
        ctx.save();ctx.resetTransform();
        ctx.globalAlpha=1-refinement(pixel,.0008,.003);
        ctx.drawImage(litter,0,0);ctx.restore();
        return;
      }
      litter=null;
    }
    drawBlade(ctx,viewport,dpr,false);
  }
  function drawBlade(ctx,viewport,dpr,clipped=true) {
    const {min,pixel}=viewport, {width:w,height:h}=ctx.canvas;
    const k=1e-6/pixel, scale=k*dpr;
    const x=(min.x-scene.centre.x)*1e6,y=(min.y-scene.centre.y)*1e6;
    const left=-min.x*scale*1e6,top=-min.y*scale*1e6;
    const surface=refinement(k,.041,.86), interior=refinement(k,.82,7);
    // Keep the large veins visible as variations in transmitted light
    // through the relief. The cutaway progressively removes that lighting.
    const light=surface*(1-refinement(k,.52,5.2));
    const relation=clipped ? 1 : blade.relation(min,pixel*w/dpr,pixel*h/dpr);
    ctx.save();ctx.resetTransform();
    function background() {
      if(ground) return ground(ctx,viewport,dpr);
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
    // Prefetch only on the blade. Far beyond the tissue transition the
    // procedural section stands on its own, including on deep links.
    const {relief,tissue}=stream.at(k);
    const ridge=surface ? blade.ridgeRelation(min,w/scale*1e-6,h/scale*1e-6) : -1;
    // The reduced-resolution gesture preview can use the tissue image
    // longer. Keep the same settled transition on high-DPI screens.
    const detail=refinement(Math.min(scale,k),4.8,14);
    if(ridge!==1) {
      if(detail) {
        section(ctx,viewport,dpr);
        if(detail<1) plate(tissue,1-detail);
      } else {
        if(surface && interior<1) plate(relief,surface);
        if(interior) plate(tissue,interior);
      }
    }
    if(ridge!==-1) {
      ctx.save();
      if(!ridge) {
        const factor=blade.unit*1e6*scale;
        ctx.setTransform(factor,0,0,factor,left,top);
        ctx.clip(blade.ridge);ctx.resetTransform();
      }
      if(detail) section(ctx,viewport,dpr,true);
      if(detail<1) plate(ribPlate??=elongatedPlate(),surface*(1-detail));
      ctx.restore();
    }
    // A broad, translucent highlight follows the waxy outer surface.
    if(light) {
      const sheen=ctx.createLinearGradient(left,top,left+scene.width*1e6*scale,top+scene.height*1e6*scale*.28);
      sheen.addColorStop(0,'#eaffe900');sheen.addColorStop(.4,'#eaffe92d');sheen.addColorStop(1,'#eaffe906');
      ctx.globalAlpha=light;ctx.fillStyle=sheen;ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='soft-light';
      ctx.globalAlpha=.83*light;
      ctx.drawImage(blade.source,left,top,scene.width*1e6*scale,scene.height*1e6*scale);
    }
    ctx.restore();
  }
  function usesRaster({min,max,site,pixel}) {
    return scene.globe?.usesRaster({x:(min.x+max.x)/2,y:(min.y+max.y)/2,site},pixel);
  }
  function budget({min,max,pixel,site}) {
    // Once plants cover the ground most detail is drawn from cached
    // crown sprites or paths, independent of the terrain sample budget.
    if(site?.habitat && pixel<.014 && pixel>=.0001) return 520000;
    if(usesRaster({min,max,pixel,site})) return 100000;
    // Spend the GPU savings on a sharper moving view. Avoid charging
    // unrelated subjects for an accelerated field elsewhere in the scene.
    if(scene.floor?.detail.accelerated(pixel)) {
      const centre={x:(min.x+max.x)/2,y:(min.y+max.y)/2};
      if(scene.inspect(centre,-4).topic==='soil') return 1680000;
    }
    return 420000;
  }
  const refine=scene.globe && landscapeRefinement(scene.globe,planet.satellite);
  const render=interactiveRenderer(canvas,draw,v=>!v.site?.atom && (v.pixel<9e-6 || usesRaster(v)),{reuse:true,budget,refine});
  const cancel=render.cancel;
  render.cancel=()=>{
    cancel();
    stream?.cancel();
    planet?.cancel();
    scene.floor?.detail.composite.release();
  };
  render.plates=plates;
  return render;
}

// Both repeats have the same physical extent. Until enough pixels are
// visible to justify a full sheet, sample its half of the small atlas.
function leafPlates(maps,invalidate) {
  const request=new AbortController();
  const {preview}=maps, samplers={}, loading=new Set(), retryAfter={};
  function small(index) {
    let sample;
    return width=>{
      if(!sample) {
        const c=document.createElement('canvas');
        c.width=preview.width;c.height=preview.height/2;
        c.getContext('2d').drawImage(preview,0,-index*c.height);
        sample=filteredImage(c);
      }
      return sample(width);
    };
  }
  samplers.relief=small(0);
  samplers.tissue=small(1);
  function want(name) {
    if(loading.has(name) || performance.now()<retryAfter[name] || request.signal.aborted) return;
    loading.add(name);
    loadImage(maps[name],request.signal).then(image=>{
      if(request.signal.aborted) return;
      samplers[name]=filteredImage(image);
      invalidate?.();
    },error=>{
      if(request.signal.aborted) return;
      console.warn('Using low-resolution '+name,error);
      loading.delete(name);
      retryAfter[name]=performance.now()+5000;
    });
  }
  return {
    at(k) {
      if(k>=.11 && k<7) want('relief');
      if(k>=.32 && k<14) want('tissue');
      return samplers;
    },
    cancel:()=>request.abort()
  };
}
