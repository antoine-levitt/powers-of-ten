// Repeating materials in nm. The display and hit test both use the same
// projected, depth-ordered atoms. The tile includes a period on either side
// of the edge to keep the molecular bonds continuous.
function forestChemistry({tile,fields,host,mod,oval,tau},leaf) {
  function atomic(key,w,h,sites,bonds,bg,topic,pitch=.00011) {
    let sample;
    const radius=s=>s.r??.053;
    function bake() {
      const tile=document.createElement('canvas'),k=480;
      tile.width=Math.round(k*w);tile.height=Math.round(k*h);
      const c=tile.getContext('2d');
      c.scale(tile.width/w,tile.height/h);
      c.fillStyle=bg;c.fillRect(0,0,w,h);
      c.lineCap='round';c.lineWidth=.027;c.strokeStyle='#cbe9df';
      c.beginPath();
      for(const [a,b] of bonds) for(const dx of [-w,0,w]) for(const dy of [-h,0,h]) {
        c.moveTo(a.x+dx,a.y+dy);c.lineTo(b.x+dx,b.y+dy);
      }
      c.stroke();
      for(const a of sites) for(const x of [a.x-w,a.x,a.x+w]) for(const y of [a.y-h,a.y,a.y+h])
        if(x>=-.09 && x<=w+.09 && y>=-.09 && y<=h+.09) chemistry.atom(c,x,y,a.el,0,radius(a));
      return filteredImage(tile);
    }
    const wrap=(x,w)=>x-w*Math.round(x/w);
    fields[key]={level:4,pitch,inspect(p,level,parent) {
      const target=topic?host(topic,[{name:parent.title,color:bg}]):parent;
      if(level===5) for(let i=sites.length-1;i>=0;i--) {
        const a=sites[i];
        const x=wrap(a.x-p.x*1e9,w),y=wrap(a.y-p.y*1e9,h);
        if(x*x+y*y>radius(a)**2) continue;
        const hit=chemistry.identify(a.el,target,atomOffset(x,y,radius(a)));
        // Translation to the matching site in the next basal repeat.
        // Keep this in crystal coordinates until the grain is positioned.
        if(key==='silicon') hit.repeat={x:x*1e-9,y:y*1e-9,length:w*1e-9};
        return hit;
      }
      return target;
    },paint(c,v,dpr,alpha) {
      const k=dpr*1e-9/v.pixel,img=(sample??=bake())(w*k);
      const pat=c.createPattern(img,'repeat');
      pat.setTransform(new DOMMatrix([w*k/img.width,0,0,h*k/img.height,
        -mod(v.min.x*1e9,w)*k,-mod(v.min.y*1e9,h)*k]));
      c.globalAlpha=alpha;c.fillStyle=pat;c.fillRect(0,0,c.canvas.width,c.canvas.height);
    }};
    if(key==='silicon' || key==='waxChain') {
      const atom=sites.findLast(a=>a.el===(key==='silicon'?'Si':'C'));
      fields[key].focus=(x=0,y=x)=>({
        x:(atom.x+w*Math.round(x/w))*1e-9,
        y:(atom.y+h*Math.round(y/h))*1e-9
      });
    }
  }

  // Basal projections. The rectangular repeat contains two hexagonal
  // surface cells. Quartz uses the entire cell, hematite one O–Fe layer.
  function crystal(iron) {
    const a=iron?.5035:.49137,H=a*Math.sqrt(3),sites=[],bonds=[];
    function add(el,u,v,z) {
      for(let j=0;j<2;j++) sites.push({el,x:mod(a*(u-(v+j)/2),a),
        y:mod(H*(v+j)/2,H),z:mod(z,1),r:el==='O'?.045:.062});
    }
    if(!iron) {
      // P 32 2 1. Apply the threefold screw to Si and the O pair
      // related by the twofold rotation about the first basal axis.
      for(let [el,x,y,z] of [['Si',.4697,0,0],['O',.4133,.2672,.1188],['O',.1461,-.2672,-.1188]])
        for(let i=0;i<3;i++) {
          add(el,x,y,z);
          [x,y,z]=[-y,x-y,z+2/3];
        }
    } else {
      add('Fe',0,0,.3553);add('Fe',1/3,2/3,2/3-.3553);
      for(const [x,y] of [[.306,0],[0,.306],[-.306,-.306]]) add('O',x,y,.25);
    }
    sites.sort((p,q)=>p.z-q.z);
    for(const p of sites) if(p.el!=='O') for(const q of sites) if(q.el==='O') {
      const x=wrap(q.x-p.x,a),y=wrap(q.y-p.y,H);
      const z=wrap(q.z-p.z,1)*(iron?1.375:.54047);
      if(Math.hypot(x,y,z)<(iron?.22:.17)) bonds.push([p,{x:p.x+x,y:p.y+y}]);
    }
    function wrap(x,w) {return x-w*Math.round(x/w);}
    atomic(iron?'iron':'silicon',a,H,sites,bonds,iron?'#503330':'#18394e',iron?'ironOxide':'silica');
  }
  crystal(false);crystal(true);

  // The positions within a sugar are from the CCD. The spacing between
  // units and the projected path of each polymer are illustrative.
  for(const [name,key,topic] of [['GLC','glucoseChain','starchUnit'],['NAG','chitinChain','chitinSugar']]) {
    const data=atomicSites[name],sites=[],bonds=[];
    const step=name==='GLC'?.59:.79;
    for(let i=0;i<2;i++) {
      const group=data.sites.map(([el,u,v])=>({el,x:step*(i+.48)+u*.001,
        y:.38+v*.001*(i?-1:1),r:.049}));
      for(const [a,b] of data.bonds) bonds.push([group[a],group[b]]);
      sites.push(...group);
    }
    atomic(key,2*step,.76,sites,bonds,name==='GLC'?'#674027':'#403260',topic);
  }
  for(const type of ['wax','suberin']) {
    const sites=[],bonds=[];
    for(let j=0;j<2;j++) {
      const row=[];
      for(let i=0;i<14;i++) {
        const p={el:type==='suberin'&&i===0?'O':'C',x:.127*i,y:.22+j*.45+.042*(i%2)};
        row.push(p);sites.push(p);
      }
      row.forEach((s,i)=>bonds.push([s,row[i+1]??{...row[0],x:.127*14}]));
    }
    atomic(type+'Chain',.127*14,.9,sites,bonds,'#354152',type);
  }
  const rings=[],links=[];
  for(const [x,y,theta] of [[.29,.29,.12],[.92,.47,.74],[.52,.98,1.3]]) {
    const atoms=[];
    for(let i=0;i<6;i++) {
      const t=theta+tau*i/6;
      atoms.push({el:'C',x:x+.14*Math.cos(t),y:y+.14*Math.sin(t)});
      if(i===1||i===4) {
        const oxygen={el:'O',x:x+.28*Math.cos(t),y:y+.28*Math.sin(t)};
        rings.push(oxygen);links.push([atoms[i],oxygen]);
      }
    }
    atoms.forEach((p,i)=>links.push([p,atoms[(i+1)%6]]));rings.push(...atoms);
  }
  atomic('aromatic',1.33,1.32,rings,links,'#663528','lignin');
  // The alternating bands give a sense of the roughly 9 nm repeat of
  // ordered and disordered regions inside a starch granule.
  tile('starch',2,.006,0.072,({c,size,fill,zone,stroke})=>{
    c.fillStyle='#965d37';c.fillRect(0,0,size,size);
    for(let j=-1;j<8;j++) {
      for(let i=-1;i<=45;i++) {
        const x=i*.0016,y=j*.009+.001;
        const p=new Path2D();
        p.moveTo(x,y);p.lineTo(x,y+.005);p.lineTo(x+.0016,y+.009);
        stroke(p,i%2?'#f0aa53':'#ffce7f',.0013);
        stroke(p,'#ffecaf',.00044);
      }
    }
    zone('amylopectin','glucoseChain');
  },512);
  for(const type of ['wax','suberin','chitin']) {
    tile(type,3,.0013,.024,({c,size,zone,stroke})=>{
      c.fillStyle='#27394a';c.fillRect(0,0,size,size);
      for(let j=0;j<30;j++) {
        const y=.0008*(j+.5),path=new Path2D();
        path.moveTo(0,y);path.bezierCurveTo(.006,y+.0008,.018,y-.0008,size,y);
        stroke(path,type==='chitin'?'#ba9fd9':'#89c0b9',.00068);
        stroke(path,'#ffeece',.00018);
      }
      zone(type,type+'Chain');
    },512);
  }
  // Existing cell models use the same point and viewport as these fields.
  let wall,cyto;
  function paintPattern(c,p,alpha) {
    c.globalAlpha=alpha;c.fillStyle=p;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  }
  for(const key of ['cellulose','woodWall']) {
    const timber=key==='woodWall';
    fields[key]={pitch:.006,level:2,
      inspect(point,level,parent) {
        const result=leaf.wall.inspect(point,level,parent);
        if(timber && (result.fluid || result.topic==='pectin' || result.host==='Pectin')) {
          const lignin=host('lignin',parent.layers);
          return level<4?lignin:fields.aromatic.inspect(point,level,lignin);
        }
        return result;
      },
      paint(c,v,dpr,alpha) {
        wall??=wallRenderer(leaf.wall);
        const lignin=refinement(.11e-9/v.pixel,.55,1.9);
        const wood=timber && (ctx=>{if(lignin) fields.aromatic.paint(ctx,v,dpr,lignin);});
        paintPattern(c,wall(c,v,dpr,false,wood),alpha);
      }};
  }
  fields.air={pitch:.052,opaqueAt:5e-9,level:4,inspect:(p,l,h)=>air.inspect(p,l,h.title,h.topic),paint:drawAir};
  // Resolve the gaps along with the leaf mask. Once resolved, their
  // dark backing replaces the detailed drawing of the entire moss tile.
  fields.mossAir={...fields.air,pitch:fields.mossCells.pitch,opaqueAt:Infinity,
    paint(c,v,dpr,alpha) {
      paintPattern(c,'#153927',alpha);
      if(v.pixel<.5e-6) drawAir(c,v,dpr);
    }};
  fields.water={pitch:.00055,opaqueAt:1e-9/16,level:4,inspect:water.inspect,paint:drawWater};
  fields.sap={pitch:.003,opaqueAt:1e-9/16,level:2,
    inspect:(p,l,h)=>leaf.fluids.vacuole.inspect(p,l,host('vacuole',h.layers)),
    paint:leaf.fluids.vacuole.paint};
  fields.cyto={pitch:.006,level:2,
    inspect:(p,l,h)=>cytoplasm.inspect(p,l,h.layers),
    paint(c,v,dpr,alpha) {
      cyto??=cytoplasmRenderer();
      const {pattern,matrix}=cyto(c,v,dpr);
      pattern.setTransform(matrix);paintPattern(c,pattern,alpha);
    }};
  // Resolve the thin outer edge against the water before the low
  // resolution colour sample stretches into a visible halo.
  fields.microbeWater={pitch:.009,level:4,inspect:water.inspect,
    paint(c,v,dpr,alpha) {
      paintPattern(c,'#145564',alpha);
      drawWater(c,v,dpr);
    }};
  fields.bacterialWall={pitch:.009,level:5,
    inspect:(p,l,h)=>materials.inspect('lipid',p,l,h),
    paint(c,v,dpr,alpha) {
      paintPattern(c,'#ffe7ab',alpha);
      materials.field('lipid').paint(c,v,dpr,p=>paintPattern(c,p,c.globalAlpha));
    }};
  for(const [key,material] of [['bacterialRNA','rna'],['nucleoid','dna']]) {
    fields[key]={opacity:materials.atomOpacity,opaqueAt:0,level:5,
      inspect:(p,l,h)=>materials.inspect(material,p,l,h),
      paint(c,v,dpr){materials.field(material).paint(c,v,dpr,p=>paintPattern(c,p,c.globalAlpha));}};
  }
}
