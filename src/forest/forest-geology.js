function forestGeology({tile,polygon,oval,tau,random,threads}) {
  const grains=(size,count,fn)=>periodicCells(size,count,442,fn);
  tile('pebble',-3,16,3200,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#653a32';c.fillRect(0,0,size,size);
    zone('hematite','ferric');
    const quartz=[],dark=[];
    grains(size,11,({x,y,t,r,path})=>{
      const p=path(.964);
      const iron=t<.115;
      fill(p,iron?radial(x,y,r,'#b67750','#6c3e36','#301e2a'):
        radial(x,y,r,t<.4?'#fff5ce':'#f6eddc',t<.67?'#c2986b':'#9db4b7','#5c5658'));
      stroke(p,'#ffecb388',4);
      const facet=path(.79);
      stroke(facet,iron?'#ffe1ac44':'#fff4cd99',4);
      (iron?dark:quartz).push(p);
    });
    for(const p of quartz) zone('quartz','siliceous',p);
    for(const p of dark) zone('hematite','ferric',p);
  });

  // A concrete surface with exposed mineral fragments. The large
  // quartz fragment contains the reference point. Its smaller neighbours
  // and the intervening sand use the same crystal renderer.
  tile('concrete',-4,470,28000,({c,size,zone,fill,stroke})=>{
    const rand=random(651);
    c.fillStyle='#bcad99';c.fillRect(0,0,size,size);
    zone('concrete','mortar');
    for(let i=0;i<3200;i++) {
      const x=rand()*size,y=rand()*size,r=12+rand()**3*109;
      fill(oval(x,y,r,.78*r,rand()*tau),i%3?'#68544455':'#fff4d996');
    }
    // Place large fragments first, then fill gaps with smaller chips.
    // Test distances on a torus so fragments cannot overlap at a seam.
    const fragments=[{x:1100,y:1850,r:1790}];
    const distance=d=>d-size*Math.round(d/size);
    for(let i=0;i<520;i++) {
      const x=rand()*size,y=rand()*size,r=290+1600*(1-i/520)**3;
      if(fragments.some(p=>distance(p.x-x)**2+distance(p.y-y)**2<(p.r+r+65)**2)) continue;
      fragments.push({x,y,r});
    }
    for(const {x,y,r} of fragments) {
      const aspect=.67+.31*rand();
      const phi=rand()*tau,points=[];
      for(let m=0;m<9;m++) {
        const a=phi+tau*(m+.3*rand())/9,d=r*(.84+.16*rand());
        points.push([Math.cos(a)*d,Math.sin(a)*d*aspect]);
      }
      const shade=rand();
      const copies=a=>a<r?[a,a+size]:a+r>size?[a,a-size]:[a];
      for(const u of copies(x)) for(const v of copies(y)) {
        const corners=points.map(([a,b])=>[u+a,v+b]);
        const p=polygon(corners);
        const tone=c.createLinearGradient(u-.6*r,v-r,u+.6*r,v+r);
        tone.addColorStop(0,shade<.5?'#e4cca4':'#c3d1c8');
        tone.addColorStop(1,shade<.5?'#957451':'#5c737c');
        fill(p,tone);
        fill(polygon(corners.slice(1,5)),'#fff6d633');
        fill(polygon(corners.slice(5,9)),'#45384825');
        stroke(p,'#57453c99',42);
        zone('quartz','siliceous',p);
      }
    }
  },1024,2000);
  tile('mortar',-3,19,3600,({c,size,fill,zone,radial})=>{
    c.fillStyle='#a59c8d';c.fillRect(0,0,size,size);
    zone('concrete','silicaSteps');
    grains(size,13,({path,x,y,t,r})=>{
      const p=path(.48+.42*t);
      fill(p,radial(x,y,r,'#fbedd5',t<.42?'#c2976c':'#84999e','#58504a'));
      zone('quartz','siliceous',p);
    });
  });
  // Colour changes within a crystal represent lighting. Dark fissures
  // have a separate, air-filled interior.
  for(const iron of [false,true]) tile(iron?'ferric':'siliceous',-1,2.1,185,({size,c,zone,stroke,fill,radial})=>{
    const tint=iron?'#9e563f':'#729597',highlight=iron?'#e79a58':'#c6ebdb';
    c.fillStyle=tint;c.fillRect(0,0,size,size);
    zone(iron?'hematite':'quartz',iron?'ironSteps':'silicaSteps');
    const rand=random(725);
    for(let i=0;i<38;i++) {
      const x=rand()*size,y=rand()*size,a=rand()*37,b=rand()*6;
      for(const u of [x-size,x,x+size]) for(const v of [y-size,y,y+size])
        fill(oval(u,v,a,b,-.49),highlight+'35');
    }
    if(!iron) for(let i=0;i<22;i++) {
      const x=11+rand()*(size-22),y=11+rand()*(size-22),r=rand()*5+1;
      const p=oval(x,y,r,r*.75,.34);
      fill(p,radial(x,y,r,'#c7ebed','#60b0c1','#1d4b68'));stroke(p,'#c6eadc',.21);
      zone('inclusion','water',p);
    }
    for(let i=0;i<11;i++) {
      const x=10+rand()*(size-50),y=27+rand()*(size-50),points=[[x,y]];
      let u=x,v=y;
      for(let j=0;j<7;j++) {
        u+=rand()*7;v+=rand()*5-4;points.push([u,v]);
      }
      const p=polygon([...points,...points.reverse().map(([a,b],n)=>[a,b+.18*Math.min(n,7-n)])]);
      stroke(p,'#f3f5e797',.43);fill(p,'#273042');zone('rockCrack','air',p);
    }
  });

  // Nested surface steps and dissolution pits on a representative
  // crystal face. Shading describes relief, not different minerals.
  for(const iron of [false,true]) tile(iron?'ironSteps':'silicaSteps',1,.065,7,({size,c,zone,fill,stroke})=>{
    const relief=[];
    const tint=iron?'#854933':'#3e6e82',light=iron?'#ed9a65':'#91c5c7';
    zone('steps',iron?'iron':'silicon');
    for(let i=-1;i<=45;i++) {
      const p=new Path2D();
      for(let j=-1;j<=33;j++) {
        const a=tau*j/32;
        p.lineTo(j*size/32,(i+.5)*size/45+.16*Math.sin(a+i*tau/45)+.035*Math.cos(3*a));
      }
      relief.push({p,light:light+'95'});
    }
    if(!iron) {
      const rand=random(720);
      for(let j=0;j<20;j++) {
        const x=.6+rand()*5.8,y=.6+rand()*5.8,r=.09+rand()*.45;
        for(let i=0;i<5;i++) {
          const p=polygon([0,1,2].map(n=>[x+r*(1-i*.17)*Math.sin(tau*n/3),y+r*(1-i*.17)*Math.cos(tau*n/3)]));
          relief.push({p,pit:true,light:'#acd9d985'});
          if(!i) zone('etchPit','silicon',p);
        }
      }
    }
    c.fillStyle=tint;c.fillRect(-.01,-.01,size+.02,size+.02);
    for(const {p,pit,light} of relief) {
      if(pit) {fill(p,'#193a5340');stroke(p,'#19304155',.035);}
      stroke(p,light,.016);
    }
  },1024);

  // Reveal the grains around ten pixels per grain spacing. The fine
  // outlines are much smaller than the objects the labels refer to.
  const soilSize=4000,soilCount=9;
  tile('soil',-3,soilSize/soilCount/10,soilSize,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#261d29';c.fillRect(0,0,size,size);
    zone('poreSpace','pores');
    const grainsOfSand=[],clumps=[];
    grains(size,soilCount,({x,y,t,r,path})=>{
      const sand=t<.23,p=path(.64+t*.34);
      fill(p,sand?radial(x,y,r,'#efd5a2','#bb9d79','#473639'):
        radial(x,y,r,'#a76c47','#724531','#39262b'));
      stroke(p,sand?'#c6bb98':'#d2844c88',7);
      (sand?grainsOfSand:clumps).push(p);
    });
    for(const p of grainsOfSand) zone('sand','siliceous',p);
    for(const p of clumps) zone('aggregate','clod',p);
  });
  tile('clod',-2,5,280,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#1f5256';c.fillRect(0,0,size,size);
    zone('film','pores');
    const grainsOfSand=[],litter=[];
    grains(size,12,({x,y,t,r,path})=>{
      const p=path(.92);
      fill(p,radial(x,y,r,t<.4?'#abccbc':'#eb9b43',t<.4?'#657d83':'#8c4a26','#3e2e2e'));
      (t<.4?grainsOfSand:litter).push(p);
    });
    for(const p of grainsOfSand) zone('sand','siliceous',p);
    for(const p of litter) zone('woodWall','woodWall',p);
  });
  tile('pores',-1,3.8,84,api=>{
    const {size,c,zone,fill,stroke,radial}=api;
    // Bake the colour of the submerged grains through the water once.
    // These are below the plane we inspect, so they receive no labels.
    c.fillStyle='#352634';c.fillRect(0,0,size,size);
    grains(size,4,({x,y,t,r,path})=>{
      fill(path(.99),radial(x,y,r,t<.5?'#bea676':'#779892','#543e32','#2a252b'));
    });
    c.fillStyle='#0a5463ba';c.fillRect(0,0,size,size);
    zone('film','microbes');
    const rand=random(938);
    for(let i=0;i<9;i++) {
      const position=()=>11+rand()*(size-22);
      const x=position(),y=position(),r=rand()*7+4;
      const p=oval(x,y,r,r*.75,rand()*tau);
      fill(p,radial(x,y,r,'#2b4252aa','#142a3ae6','#438689'));
      stroke(p,'#b3e4da92',.16);
      zone('poreSpace','air',p);
    }
    threads(api,4);
  });
  tile('microbes',1,.086,18,({c,size,zone,fill,stroke,radial})=>{
    c.fillStyle='#145564';c.fillRect(0,0,size,size);zone('film','microbeWater');
    const rand=random(712),list=[];
    for(let i=0;i<80;i++) {
      const x=1.2+rand()*(size-2.4),y=1.2+rand()*(size-2.4),a=rand()*tau;
      if(list.some(p=>Math.hypot(p.x-x,p.y-y)<2.25)) continue;
      list.push({x,y,a});
      const p=oval(x,y,1.08,.41,a);
      fill(p,radial(x,y,1.15,'#ffe7a7','#e48144','#862a30'));stroke(p,'#ffe7ab',.05);
      zone('bacterialWall','bacterialWall',p);
    }
    for(const {x,y,a} of list) {
      const p=oval(x,y,1.036,.368,a);
      zone('bacterium','bacterialInterior',p,{frame:placement(x,y,a)});
    }
  });
  tile('bacterialInterior',2,.014,2.2,({c,size,zone,fill,stroke,radial,medium})=>{
    c.fillStyle='#c98545';c.fillRect(0,0,size,size);
    const body=oval(1.1,1.1,1.036,.368);
    fill(body,radial(1.1,1.1,1.04,'#ffcb7a','#d97842','#a84a30'));
    stroke(body,'#ffe7a7ac',.043);
    medium('bacterium','water');
    const rand=random(706);
    // Sweep each bundle perpendicular to its centreline. Offsetting in
    // just one direction pinched the ribbon shut on every turn and gave
    // crossing bundles opposite winding in the combined picking path.
    const count=128;
    for(let i=0;i<26;i++) {
      const centre=1.1+.008*(i-12.5),phase=rand()*tau;
      const pts=[];
      for(let j=0;j<count;j++) {
        const a=tau*j/count,cs=Math.cos(a),sn=Math.sin(a);
        const r=.58+.048*Math.cos(5*a+phase),dr=-.24*Math.sin(5*a+phase);
        const dx=dr*cs-r*sn,dy=.088*cs+.45*Math.cos(10*a+phase);
        const m=1/Math.hypot(dx,dy);
        pts.push({x:1.1+r*cs,y:centre+.088*sn+.045*Math.sin(10*a+phase),u:-dy*m,v:dx*m});
      }
      function strand(path,d,sign=1) {
        const point=j=>{
          const index=(2*count+sign*j)%count;
          const {x,y,u,v}=pts[index];
          const offset=Math.abs(d)>.004?d:d+.00038*Math.sin(13*tau*index/count+phase+900*d);
          return [x+offset*u,y+offset*v];
        };
        let [x,y]=point(0);
        for(let j=1;j<=count+1;j++) {
          const [a,b]=point(j);
          if(j===1) path.moveTo((x+a)/2,(y+b)/2);
          else path.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2);
          x=a;y=b;
        }
        path.closePath();
      }
      const p=new Path2D();
      strand(p,-.0048);strand(p,.0048,-1);
      fill(p,i%2?'#25507a':'#286d8b');
      stroke(p,'#92dcedaa',.00055,.0009);
      const lines=new Path2D(),glints=new Path2D();
      for(const d of [-.003,0,.003]) {
        strand(lines,d);strand(glints,d-.00052);
      }
      stroke(lines,i%2?'#4587b7':'#4d9bb4',.0021,.00072);
      stroke(glints,'#9bdef0',.00055,.0004);
      zone('nucleoid','nucleoid',p);
    }
    for(let i=0;i<870;i++) {
      const x=.1+rand()*2,y=.75+rand()*.7;
      if(Math.hypot((x-1.1)/1.01,(y-1.1)/.35)>1 ||
          Math.hypot((x-1.1)/.69,(y-1.1)/.26)<1) continue;
      const p=oval(x,y,.011,.009);
      fill(p,radial(x,y,.011,'#fcefa8','#b24652'));zone('bacterialRNA','bacterialRNA',p);
    }
  });
}
