// Fixed overhead projections. All lengths here are in micrometres.
// The leaf's organelles can be placed in any living cell in these fields.
const forestNames={
  vascularBundle:'Vascular bundle',xylem:'Xylem vessel',phloem:'Phloem sieve tube',companionCell:'Companion cell',
  mesophyll:'Spongy mesophyll',leafAir:'Air space in a leaf',
  atomSi:'Silicon · Si',atomFe:'Iron · Fe',
  outside:'Air between moss leaves',mossLeaf:'Moss leaf',costa:'Moss midrib',mossCell:'Moss leaf cell',grassCell:'Grass leaf cell',
  chloroplast:'Chloroplast',nucleus:'Nucleus',mitochondrion:'Mitochondrion',
  cytoplasm:'Cytoplasm',vacuole:'Vacuole',primaryWall:'Primary cell wall',
  lobe:'Lichen lobe',hypha:'Fungal hypha',fungalWall:'Fungal cell wall',
  alga:'Green alga',chitin:'Chitin',chitinSugar:'N-acetylglucosamine',
  cup:'Acorn cup',shell:'Acorn shell',cotyledon:'Seed leaf',reserveCell:'Storage cell',
  starch:'Starch granule',amylopectin:'Amylopectin',starchUnit:'Glucose in starch',
  coneScale:'Cone scale',sclereid:'Stone cell',woodFibre:'Wood fibre',woodWall:'Secondary wall',
  lignin:'Lignin',cork:'Cork',corkCell:'Cork cell',suberin:'Suberin',wood:'Wood',
  tracheid:'Tracheid',pit:'Bordered pit',lumenWood:'Cell cavity',
  needleCell:'Needle epidermal cell',sunken:'Sunken stoma',wax:'Surface wax',
  inclusion:'Fluid inclusion',etchPit:'Etch pit',steps:'Crystal steps',
  aggregate:'Soil aggregate',poreSpace:'Soil pore',film:'Water film',sand:'Sand grain',
  quartz:'Quartz',hematite:'Hematite',silica:'Silicon–oxygen network',
  ironOxide:'Iron oxide lattice',rockCrack:'Fracture',bacterium:'Soil bacterium',
  bacterialWall:'Bacterial envelope',bacterialRNA:'Bacterial ribosome',nucleoid:'Nucleoid'
};

function forestBiology({tile,polygon,oval,tau,random}) {
  // A displaced grid of six-sided cells. Vertices are shared, including
  // across a tile seam. Insetting each outline leaves a continuous wall.
  function cells(S,cols,rows,fn) {
    const w=S/cols,h=S/rows;
    const edge=(i,j,dy)=>{
      const x=i+(j&1)*.5;
      const t=tau*(x/cols*3+j/rows);
      // Seed each junction, including the side, in tile coordinates.
      // Neighbours share endpoints but opposite walls can taper.
      const key=((i+cols)%cols)*rows+(j+rows)%rows;
      const jitter=random(Math.imul(2*key+(dy>0?1:0),0x9e3779b1));
      return [w*(x+.09*Math.sin(t)+.07*Math.sin(tau*(x/cols-j*2/rows))+.23*(jitter()-.5)),
        h*(j+dy+.08*Math.sin(t*2)+.045*Math.cos(tau*x/cols)+.19*(jitter()-.5))];
    };
    for(let i=-1;i<cols;i++) for(let j=-1;j<=rows;j++) {
      const l=i+(j&1)-1;
      const points=[edge(i,j,-.32),edge(l+1,j-1,.32),edge(i+1,j,-.32),
        edge(i+1,j,.32),edge(l+1,j+1,-.32),edge(i,j,.32)];
      const x=points.reduce((s,p)=>s+p[0],0)/6,y=points.reduce((s,p)=>s+p[1],0)/6;
      const inset=d=>polygon(points.map(([u,v])=>[x+(u-x)*(1-d/w),y+(v-y)*(1-d/h)]));
      fn({x,y,inset,points,seed:random(518+((i+cols)%cols)*31+(j+rows)%rows)});
    }
  }

  // The repeat offset keeps the leaf, costa and chloroplast landmarks
  // inside the same shoots at the tissue scale.
  tile('moss',-3,19,9200,({c,size,zone,stroke,fill})=>{
    const rand=random(3551);
    c.fillStyle='#153927';c.fillRect(0,0,size,size);
    const leaves=new Path2D(),veins=new Path2D();
    for(let j=0;j<3;j++) for(let i=0;i<3;i++) {
      const x=(i+.18+.55*rand())*size/3,y=(j+.21+.56*rand())*size/3;
      for(let n=0;n<21;n++) {
        const a=n*2.39996+i+j,h=(2300-n*91)*(.85+rand()*.32);
        const b=h*(.055+.045*rand()),bend=b*(rand()-.5);
        const mat=new DOMMatrix().translate(x,y).rotate(a*360/tau);
        const p=new Path2D();
        p.moveTo(0,0);p.bezierCurveTo(h*.37,-b*1.6,h*.5,-b,h,bend);
        p.bezierCurveTo(h*.53,b,h*.26,b*1.3,0,0);
        const rib=polygon([[0,-b*.1],[h*.98,bend],[0,b*.1]]);
        for(const u of [x-size,x,x+size]) for(const v of [y-size,y,y+size]) {
          if(u< -h||v< -h||u>size+h||v>size+h) continue;
          mat.e=u;mat.f=v;
          c.save();c.transform(mat.a,mat.b,mat.c,mat.d,u,v);
          const shade=c.createLinearGradient(0,-b,0,b);
          for(const [t,col] of [[0,'#1c4529'],[.46,n<8?'#598023':'#abc93a'],[.51,'#e1e963'],[.57,'#48802d'],[1,'#153f31']])
            shade.addColorStop(t,col);
          c.globalAlpha=.84;
          fill(p,shade);stroke(p,'#cbe47788',10);fill(rib,'#deea7999');c.restore();
          leaves.addPath(p,mat);veins.addPath(rib,mat);
        }
      }
    }
    // Retain the spaces between shoots through the tissue transition.
    // The nonzero union of leaf outlines is the footprint of the sample.
    zone('outside','mossAir');
    zone('mossLeaf','mossCells',leaves);
    zone('costa','mossCells',veins,{embedded:true});
  },768,6060);

  // Stretch the cells along the grass blade. Place the organelles
  // inside the same convex contours used for the wall and picking.
  function leafCells(grass=false) {
    return ({c,size,zone,fill,stroke,radial,organelle})=>{
      c.fillStyle='#427442';c.fillRect(0,0,size,size);
      zone('primaryWall','cellulose');
      const chloroplasts=[],nuclei=[],mitos=[];
      periodicCells(size,grass?10:9,grass?387:844,({vertices,t})=>{
        const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1]);
        const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
        if(left>size || right<0 || top>size || bottom<0) return;
        const seed=random(t*4294967296);
        const x=xs.reduce((a,b)=>a+b)/xs.length,y=ys.reduce((a,b)=>a+b)/ys.length;
        const inner=vertices.map(([u,v])=>[x+(u-x)*.969,y+(v-y)*.981]);
        const outline=polygon(inner);
        fill(outline,grass ? radial(x,y,32+seed()*17,'#c7e494','#90c76a','#619659') :
          radial(x,y,27+seed()*11,'#d7f0a3','#96ce70','#568351'));
        stroke(outline,'#ffffb953',1.8);
        stroke(outline,'#eefaba',.42);
        zone(grass?'grassCell':'mossCell','sap',outline);

        // A disc fits if its centre is at least its radius inside every
        // edge and it clears the organelles already placed in this cell.
        const edges=inner.map(([u,v],i)=>{
          const [a,b]=inner[(i+1)%inner.length],d=Math.hypot(a-u,b-v);
          return [(v-b)/d,(a-u)/d,u,v];
        });
        const placed=[];
        function scatter(list,count,a,b) {
          for(let tries=0;count && tries<170;tries++) {
            const u=left+seed()*(right-left),v=top+seed()*(bottom-top);
            let gap=Infinity;
            for(const [nx,ny,p,q] of edges) gap=Math.min(gap,(u-p)*nx+(v-q)*ny);
            const r=a*(.92+.16*seed());
            if(gap<r+.35 || list===chloroplasts && gap>6) continue;
            if(placed.some(([p,q,s])=>(p-u)**2+(q-v)**2<(s+r)**2)) continue;
            placed.push([u,v,r]);
            const angle=seed()*tau;
            if(u+r>=0 && v+r>=0 && u-r<=size && v-r<=size)
              list.push([u,v,r,b,angle]);
            count--;
          }
        }
        scatter(nuclei,1,3.05,2.4);
        scatter(chloroplasts,9+Math.floor(seed()*7),2.08,1.42);
        scatter(mitos,5+Math.floor(seed()*5),.68,.28);
      },grass?4:5);
      for(const [name,items] of [['chloroplast',chloroplasts],['nucleus',nuclei],['mitochondrion',mitos]])
        for(const p of items) organelle(name,...p);
    };
  }
  tile('mossCells',-2,4,216,leafCells(),1024);

  // The actual veins belong to the curved blade at the larger scale.
  // Fade straight into a representative strip of mesophyll here.
  tile('grass',-2,7,240,leafCells(true),1024);

  tile('lichen',-3,21,4200,({c,size,zone,fill,stroke,radial})=>{
    const rand=random(512);
    c.fillStyle='#31453e';c.fillRect(0,0,size,size);
    for(let i=0;i<36;i++) {
      const x=rand()*size,y=rand()*size;
      const points=[];
      for(let j=0;j<90;j++) {
        const a=tau*j/90,r=650+180*Math.sin(a*6+i)+78*Math.cos(a*11);
        points.push([x+r*Math.cos(a),y+r*Math.sin(a)]);
      }
      const p=polygon(points);
      for(const u of [-size,0,size]) for(const v of [-size,0,size]) {
        if(x+u< -930||x+u>size+930||y+v< -930||y+v>size+930) continue;
        c.save();c.translate(u,v);
        fill(p,radial(x,y,810,'#577670','#8da693','#edf0b7'));
        stroke(p,'#d7eaba',20);c.restore();
      }
    }
    zone('lobe','symbiosis');
  });

  // A network of septate fungal threads. The inner and outer paths
  // remain distinct on both sides of each transverse partition.
  function threads({size,zone,fill,stroke},count) {
    const walls=[new Path2D(),new Path2D()],cores=[new Path2D(),new Path2D()];
    for(let n=0;n<count;n++) {
      const vertical=n%3===0,wall=walls[+vertical],inside=cores[+vertical];
      function path(l,r,d) {
        const pts=[];
        for(let i=0;i<=64;i++) {
          const u=l+(r-l)*i/64;
          const v=(.11+n/count)*size+size*.088*Math.sin(tau*u/size+n*8)
            +size*.031*Math.sin(2*tau*u/size+n);
          pts.push([u,v]);
        }
        const band=[...pts.map(([u,v])=>[u,v-d]),...pts.reverse().map(([u,v])=>[u,v+d])];
        for(const offset of [0,-size,size]) {
          const p=polygon(band.map(([u,v])=>vertical?[v+offset,u]:[u,v+offset]));
          if(d===2) {wall.addPath(p);fill(p,'#6a5246ba');}
          else {inside.addPath(p);fill(p,'#ffe0a6a4');stroke(p,'#fff6d1e6',.3);}
        }
      }
      path(0,size,2);
      for(let i=0;i<4;i++) path(i*size/4+.23,(i+1)*size/4-.23,1.63);
    }
    // Clip the two directions separately so opposite winding cannot
    // punch a hole where threads cross.
    for(const wall of walls) zone('fungalWall','chitin',wall,{separate:true});
    for(const core of cores) zone('hypha','fungus',core,{separate:true});
  }
  tile('symbiosis',-2,3.2,96,api=>{
    const {size,c,zone,fill,stroke,radial,organelle}=api;
    c.fillStyle='#214847';c.fillRect(0,0,size,size);
    zone('film','water');
    threads(api,13);
    const algae=[];
    const rand=random(497);
    for(let i=0;i<5;i++) for(let j=0;j<5;j++) {
      const x=(i+.5)*size/5+4*rand()-2,y=(j+.5)*size/5+4*rand()-2;
      if(rand()<.18) continue;
      const r=6+rand()*1.5;
      const p=oval(x,y,r);
      // Keep the thread behind the cell faintly visible through the
      // cytoplasm. The cell wall and its organelles have distinct edges.
      fill(p,radial(x,y,r,'#d5fa79c9','#90d34f82','#237c4b95','#135643df'));
      stroke(p,'#c9ffb365',.68);stroke(p,'#edffd2',.21);
      zone('alga','cyto',p);algae.push({x,y});
    }
    for(const {x,y} of algae) organelle('chloroplast',x-1.6,y,3.8,2.58,1.55);
    for(const {x,y} of algae) organelle('nucleus',x+2.64,y+.4,1.45,1.35,.1);
  });
  tile('fungus',1,.054,16,({size,c,fill,zone,organelle})=>{
    c.fillStyle='#dfb57f';c.fillRect(0,0,size,size);
    zone('hypha','cyto');
    for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
      fill(oval(2+i*4,j*4+2,1.1,.81,.8),'#ffedab9e');
      zone('vacuole','sap',oval(2+i*4,j*4+2,1.1,.81,.8));
    }
    for(let i=0;i<5;i++) organelle('mitochondrion',1.5+3*i,4+4*(i%3),.82,.31,.3*i);
    organelle('nucleus',8,8,1.29,1.15,.85);
  });

  // The cup and nut have separate outlines on the forest plate. The
  // opaque shell gives way to a seed leaf with starch-rich storage cells.
  tile('cup',-3,22,6200,({size,c,fill,stroke,zone,radial})=>{
    c.fillStyle='#492b23';c.fillRect(0,0,size,size);
    for(let j=-1;j<5;j++) for(let i=-1;i<4;i++) {
      const x=(i+.5+(j&1)*.5)*1550,y=j*1550;
      const p=polygon([[x-759,y-300],[x-681,y-850],[x+680,y-850],[x+760,y-300],[x+478,y+391],[x,y+957],[x-478,y+391]]);
      fill(p,radial(x,y,1040,'#edd0a3','#b5855d','#573026'));stroke(p,'#51281e',38);
    }
    zone('cup','stoneCells');
  });
  tile('acorn',-3,13,820,({size,c,fill,stroke,zone,radial})=>{
    c.fillStyle='#723324';c.fillRect(0,0,size,size);
    cells(size,20,10,({x,y,inset})=>{
      const p=inset(1.4);
      fill(p,radial(x,y,50,'#d98d51','#a55733','#81402e'));stroke(p,'#efba7755',1);
    });
    zone('shell','seed');
  });
  tile('seed',-2,7,320,({size,c,fill,stroke,zone,radial})=>{
    c.fillStyle='#a26132';c.fillRect(0,0,size,size);
    zone('primaryWall','cellulose');
    cells(size,5,4,({x,y,inset})=>{
      const p=inset(1.4);
      fill(p,radial(x,y,44,'#ffecb6','#eab462','#b1693f'));stroke(p,'#fff1c1',.9);
      zone('cotyledon','storage',p);
    });
  });
  // Use the same cell vertices and period as the seed. Fit a bounding
  // circle inside every wall before drawing the oval and its growth rings.
  tile('storage',-1,1.15,320,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#c38644';c.fillRect(0,0,size,size);
    zone('reserveCell','cyto');
    cells(size,5,4,({x:cx,y:cy,points,seed})=>{
      const grains=[];
      const edges=points.map(([x,y],i)=>{
        const [u,v]=points[(i+1)%points.length];
        return {x,y,dx:u-x,dy:v-y,length:Math.hypot(u-x,v-y)};
      });
      for(let i=0;i<240;i++) {
        const r=1.6+seed()*6.41,x=cx+(seed()-.5)*68,y=cy+(seed()-.5)*86;
        if(edges.some(e=>e.dx*(y-e.y)-e.dy*(x-e.x)<(r+1.6)*e.length)) continue;
        if(grains.some(g=>Math.hypot(x-g.x,y-g.y)<r+g.r+.3)) continue;
        grains.push({x,y,r});
        const t=seed()*tau;
        if(x< -r || x>size+r || y< -r || y>size+r) continue;
        const p=oval(x,y,r,r*.83,t);
        fill(p,radial(x,y,r,'#fffef2','#f9df92','#916038'));stroke(p,'#633923',.095);
        for(let s=.2;s<.95;s+=.148) stroke(oval(x+r*.24*(1-s),y,r*s,r*.83*s,t),'#9e642760',.072);
        fill(oval(x+.24*r,y,.24),'#975827');
        zone('starch','starch',p);
      }
    });
  },1536);
  forestTimber({tile,polygon,oval,tau,random,cells});
  return threads;
}

// A fallen needle and woody tissues share dry walls and empty lumina.
// The exposed wood is viewed along its length, beside surviving bark.
function forestTimber({tile,polygon,oval,tau,random,cells}) {
  tile('twig',-3,19,4000,({c,size,zone,stroke,fill})=>{
    c.fillStyle='#775441';c.fillRect(0,0,size,size);
    const rand=random(228);
    for(let i=0;i<800;i++) {
      const x=rand()*size,y=rand()*size;
      fill(oval(x,y,rand()*260,13+rand()*22,.57),i%2?'#c9ac8477':'#39242166');
    }
    zone('cork','cork');
    const strip=new Path2D();
    for(let i=-1;i<=1;i++) {
      const pts=[];
      for(let j=0;j<=60;j++) {
        const x=size*j/60;
        pts.push([x,size*i+x+270*Math.sin(j*tau/20)+122*Math.cos(j*tau/10)]);
      }
      const p=polygon([...pts,...pts.reverse().map(([x,y])=>[x,y+1160+211*Math.sin(tau*x/size)])]);
      fill(p,'#c18247');stroke(p,'#402525',44);strip.addPath(p);
      c.save();c.clip(p);
      for(let j=-80;j<80;j++) {
        const path=new Path2D();path.moveTo(0,j*67);path.lineTo(size,j*67+size);
        stroke(path,j%3?'#8f4c2b':'#f5cb86',18);
      }
      c.restore();
    }
    zone('wood','wood',strip);
  });
  tile('cork',-2,7,288,({c,size,zone,radial,fill,stroke})=>{
    c.fillStyle='#613f2a';c.fillRect(0,0,size,size);
    zone('suberin','suberin');
    cells(size,9,10,({x,y,inset,seed})=>{
      const p=inset(3);
      fill(p,radial(x,y,17,seed()<.4?'#bf714a':'#d0975b','#946340','#522e26'));
      stroke(p,'#ffcb83',1.1);zone('corkCell','air',p);
    });
  });
  tile('cone',-3,15,6400,({c,size,zone,radial,fill,stroke})=>{
    c.fillStyle='#5e3827';c.fillRect(0,0,size,size);
    const rand=random(230);
    for(let i=0;i<138;i++) {
      const x=i*size/138;
      c.fillStyle=i%2?'#c4844844':'#41252455';c.fillRect(x,0,18+rand()*35,size);
    }
    zone('coneScale','bundles');
    for(let j=-1;j<3;j++) for(let i=-1;i<=2;i++) {
      const x=(i+.5*(j&1))*3200,y=j*3200;
      const p=polygon([[x-1570,y-330],[x-1130,y-1180],[x+800,y-1690],[x+1570,y-424],
        [x+1070,y+920],[x-240,y+1460],[x-1280,y+680]]);
      fill(p,radial(x,y,1610,'#5e3121','#bd8050','#e4ab6c','#886043'));
      stroke(p,'#48271f',42);
      for(let s=.28;s<1;s+=.16) stroke(oval(x,y,1260*s,1170*s,-.48),'#65352144',14);
    }
  });
  tile('bundles',-2,7,480,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#d5a367';c.fillRect(0,0,size,size);
    cells(size,14,14,({inset,x,y})=>fill(inset(1),radial(x,y,21,'#693925','#d39251','#e8af72')));
    zone('sclereid','stoneCells');
    const p=new Path2D('M115 0 C47 156 183 309 115 480 L315 480 C383 309 247 156 315 0Z');
    fill(p,'#9b512e');stroke(p,'#683126',5);
    c.save();c.clip(p);
    for(let j=0;j<39;j++) fill(oval(70+j*7,240,290,2.1,1.53),'#f4b65e');
    c.restore();zone('woodFibre','wood',p);
  });
  tile('stoneCells',-1,1.4,210,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#593729';c.fillRect(0,0,size,size);zone('sclereid','woodWall');
    cells(size,6,6,({x,y,seed,inset})=>{
      const p=inset(1.3);
      fill(p,radial(x,y,19,'#713824','#ba6b3b','#f2ca7e'));
      for(let d=4;d<23;d+=3.8) stroke(inset(d),'#5f372c99',.5);
      const q=oval(x,y,2.7+seed()*3,4,seed()*tau);
      fill(q,'#47342d');zone('lumenWood','air',q);
    });
  });
  // Longitudinal wood. Keep the taper and the pits attached to each
  // cell, including copies of cells that cross the repeat boundary.
  tile('wood',-1,5,768,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#96532e';c.fillRect(0,0,size,size);
    zone('woodWall','woodWall');
    const pits=[];
    const rand=random(132);
    for(let i=0;i<size/32;i++) {
      const y=16+i*32+(rand()-.5)*4,offset=rand()*size;
      const a=9.6+rand()*3.8,bend=rand()*5-2.5;
      const rise=rand()*4-2,tip=rand()*5-2.5;
      const tone=['#e3b470','#d7a262','#ebbe7c','#dbab6d'][Math.floor(4*rand())];
      const row=[];
      for(let u=63+rand()*64;u<size-46;u+=32+rand()*74) {
        const side=rand()<.5?1:-1;
        row.push([u,side*(a-2.5)+bend*Math.sin(u/size*Math.PI),3.7+rand()*1.8]);
      }
      for(const x of [offset-size,offset]) {
        const p=new Path2D();
        p.moveTo(x,y+tip);
        p.bezierCurveTo(x+37,y-a,x+41,y-a+rise,x+92,y-a+rise);
        p.bezierCurveTo(x+269,y-a+bend*2,x+size-164,y-a,x+size-85,y-a);
        p.quadraticCurveTo(x+size-41,y-a,x+size-4,y-tip);
        p.bezierCurveTo(x+size-42,y+a,x+size-68,y+a+rise,x+size-118,y+a+rise);
        p.bezierCurveTo(x+size-277,y+a+bend,x+183,y+a,x+73,y+a);
        p.quadraticCurveTo(x+35,y+a,x,y+tip);p.closePath();
        stroke(p,'#70361f',5);stroke(p,'#f1bd76',3.3);
        fill(p,tone);stroke(p,'#aa642f',1.1);
        zone('tracheid','air',p);
        for(const [u,v,r] of row) if(x+u>=-r && x+u<size+r) pits.push([x+u,y+v,r]);
      }
    }
    for(const [x,y,r] of pits) {
      const p=oval(x,y,r,r*.94);
      fill(p,radial(x,y,r,'#6e371f','#c78b4b','#f2ca85','#87461f'));
      fill(oval(x,y,r*.33),'#683219');zone('pit','cellulose',p);
    }
  },768,277); // Keep the existing twig, pit and lignin bookmarks.

  for(const green of [false,true]) {
    const skin=green?'greenNeedleSkin':'needleSkin';
    tile(green?'greenNeedle':'needle',-3,25,580,({c,size,zone,fill,stroke,radial})=>{
      c.fillStyle=green?'#1f5343':'#894423';c.fillRect(0,0,size,size);
      zone('needleCell',skin);
      // Slanted rows on the exposed face of the needle.
      for(let i=-16;i<32;i++) {
        const path=new Path2D();path.moveTo(i*size/16,0);path.lineTo((i-16)*size/16,size);
        stroke(path,green?'#528844':'#c28544',19);stroke(path,'#f6cf8155',6);
      }
      for(let j=0;j<6;j++) for(let i=0;i<3;i++) {
        const x=(i/3-j/6+.08)*size,y=(j+.43)*size/6;
        for(const u of [x,x+size]) {
          const p=oval(u,y,37,22,-.785);
          fill(p,radial(u,y,29,'#462d2a','#906045','#e2c991'));
          stroke(p,'#efd297',2);
          for(const s of [-1,1]) fill(oval(u+5*s,y+5*s,24,7,-.785),green?'#356951':'#98562b');
          zone('sunken','waxLayer',p);
        }
      }
    });
    tile(skin,-1,2.5,160,({c,size,zone,stroke,fill})=>{
      c.fillStyle=green?'#285840':'#623f28';c.fillRect(0,0,size,size);
      zone('woodWall','woodWall');
      for(let i=-8;i<16;i++) for(let j=-1;j<=1;j++) {
        const x=i*20,y=(j+.5*(i&1))*size;
        const p=polygon([[x-y+3,y],[x-y+18,y],[x-y-140,y+157],[x-y-154,y+157]]);
        fill(p,green?(i%2?'#71a251':'#528446'):(i%2?'#c89151':'#ad7438'));stroke(p,'#f7d683',.84);
        zone('needleCell','waxLayer',p);
      }
    });
  }
  tile('waxLayer',0,.22,22,({c,size,zone,fill,stroke})=>{
    c.fillStyle='#20616b';c.fillRect(0,0,size,size);zone('wax','wax');
    const rand=random(364);
    for(let j=0;j<900;j++) {
      const x=rand()*size,y=rand()*size;
      const a=.23+rand()*.63,b=.066+rand()*.11,t=rand()*tau;
      for(const u of [x-size,x,x+size]) for(const v of [y-size,y,y+size]) {
        const pad=a+.024;
        if(u< -pad || u>size+pad || v< -pad || v>size+pad) continue;
        const p=oval(u,v,a,b,t);
        fill(p,'#73b596');stroke(p,'#b5e3d2',.047);
      }
    }
  });
}
