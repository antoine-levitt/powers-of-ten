// Sections through epithelia and glands. The pale side of a lining is
// the lumen. Keep the point being followed on the appropriate surface.
function visceralArt(art,g) {
  const {c,disc,oval,stroke,shape,line,base,rand,zone,segment}=g;
  const tau=Math.PI*2,ink='#673247',wine='#993e51',rose='#d77269',pink='#ee9479';
  const peach='#ffbc8f',light='#ffdda5',ivory='#fff1ca',teal='#388b89',deep='#245665';
  function eye(x,y,r,b=r,tilt=0) {
    zone('dna',x,y,r,b,tilt);
    oval(x,y,r,b,ink,tilt);
    oval(x-.12*r,y-.12*b,.73*r,.69*b,'#995773',tilt);
    disc(x-.15*r,y-.2*b,.31*Math.min(r,b),'#542847');
  }
  function ring(x,y,r,edge,fill,w=1) {
    disc(x,y,r,edge);disc(x,y,r-w,fill);
  }
  function around(x,y,a,fn) {
    c.save();c.translate(x,y);c.rotate(a);fn();c.restore();
  }
  // Use the same short segments for the painted bends and their masks.
  function channel(key,colour,width,points) {
    let path='';
    for(let i=0;i<points.length;i++) {
      const [x,y]=points[i];
      path+=(i?'L':'M')+x+' '+y;
      if(i) segment(key,...points[i-1],x,y,width);
    }
    stroke(path,colour,width);
    return path;
  }
  function bend(x,y,u,v,a,b) {
    return Array.from({length:9},(_,i)=>{
      const t=i/8,s=1-t;
      return [s*s*x+2*s*t*u+t*t*a,s*s*y+2*s*t*v+t*t*b];
    });
  }
  function granules(x,y,r,n,col,size) {
    for(let i=0;i<n;i++) {
      const t=rand()*tau,d=r*Math.sqrt(rand());
      disc(x+Math.cos(t)*d,y+Math.sin(t)*d,(.5+.65*rand())*size,col);
    }
  }
  function mitochondrion(x,y,a) {
    around(x,y,a,()=>{
      oval(0,0,6,2.4,wine);zone('lipid',0,0,6,2.4);oval(0,0,5.3,1.8,'#f9ba62');
      stroke('M-3 -1.5l.8 2.4 1.4 -1.8 1.5 2.4 1.3 -2.3 1.2 1.8 1.1 -2',wine,.6);
    });
  }
  if(art==='cilia'||art==='brush') {
    const airway=art==='cilia',pitch=airway?15:41;
    const top=airway?6:2.4,bottom=airway?84:105;
    base(ivory);
    if(airway) {
      shape('M-110 -19 C-40 -32 18 -10 110 -26V7H-110Z','#92cfc6','#65ada7',1.2);
      for(let i=0;i<42;i++) disc(rand()*200-100,-12-rand()*6,rand()*1.5,'#488b8a');
    }
    for(let j=-Math.ceil(100/pitch);j<=Math.ceil(100/pitch);j++) {
      const x=j*pitch,l=x-pitch/2,r=x+pitch/2;
      const mucus=airway && (j===-2||j===3);
      shape(`M${l} ${bottom}Q${l+4} 48 ${l} ${top}H${r}Q${r+4} 48 ${r} ${bottom}Z`,
        j%2?pink:peach,wine,.9);
      if(mucus) {
        oval(x,23,9,21,'#61a9a0');
        granules(x,20,7,18,ivory,1.6);
      } else if(airway) {
        for(let i=-3;i<=3;i++) {
          const u=x+i*1.94;
          stroke(`M${u} 6q-1 -5 1 -8t1 -5`,deep,.7);
          oval(u,6,.68,1.4,ink);
          zone('tubulin',u+.7,-.5,1.1,7,0,true);
        }
      } else {
        for(let i=-17;i<=17;i++) {
          const u=x+i*1.16;
          line(u,top,u,-2.5+.45*Math.sin(i),teal,.86);
          line(u,top,u,5,wine,.45);
          zone('actin',u,0,.43,2.5,0,true);
        }
        for(let i=0;i<16;i++) mitochondrion(x+rand()*28-12,11+rand()*44,rand()*tau);
      }
      eye(x+2,airway?43+rand()*26:75,airway?4.7:10,airway?10:17);
    }
    if(airway) {
      for(let i=-65;i<=65;i+=16) oval(i,bottom-4,6,4,ink);
      line(-100,bottom,100,bottom,wine,3);
    }
  } else if(art==='ciliaCross'||art==='tubule') {
    base('#f4d0a2');
    // At 460 nm radius each 25 nm microtubule is 5.4 units across.
    // Aim at the wall of one of the central pair, not the lumen.
    if(art==='ciliaCross') {
      function axoneme(x,y) {
        ring(x,y,25,deep,'#9bccc1',1.4);
        for(let j=0;j<9;j++) around(x,y,j*tau/9,()=>{
          line(6,0,17,0,'#468282',1);
          ring(18,3,2.6,deep,light,1.2);
          ring(17,-1,2.75,teal,ivory,1.2);
          stroke('M18 -3l3 -2 -1 -2',wine,1.1);
        });
        ring(x-4,y,2.75,deep,ivory,1.1);
        ring(x+4,y,2.75,deep,ivory,1.1);
      }
      for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++)
        axoneme(1.8+58*i+29*(j&1),j*52);
    } else {
      base('#abd7c9');
      for(const x of [-24.5,65]) {
        ring(x,0,30,deep,'#c4ead6',10);
        zone('tubulin',x,0,30);zone('water',x,0,19);
        for(let j=0;j<13;j++) around(x,0,tau*j/13,()=>{
          oval(24.5,0,6,5.65,deep);
          oval(24.5,0,5.2,4.7,j%2?'#e79c50':'#f3bf75');
          oval(23,-1,1.8,2.4,ivory);
        });
      }
    }
  } else if(art==='barrier') {
    // At 2 µm radius, 20 units represent 400 nm.
    base('#c3e2d6');
    zone('gas',0,-57,110,45,0,true);zone('water',0,60,110,46,0,true);
    shape('M-110 0 Q0 -3 110 0V110H-110Z','#edb278');
    const seam='M-110 3 Q-45 0 0 3T110 3';
    stroke(seam,ink,21);stroke(seam,pink,19);stroke(seam,wine,6);stroke(seam,light,4);
    stroke('M-110 -10 Q-45 -13 0 -10T110 -10',teal,2);
    shape('M-110 87Q-11 -29 110 65V110H-110Z','#ba343d','#85203b',2);
    stroke('M-110 92Q-11 -19 110 70','#ec6452',5);
    for(let j=-5;j<=5;j++) {
      const x=j*18;
      disc(x,-20+Math.sin(j)*4,1.45,deep);
      disc(x+2,-19+Math.sin(j)*4,1.45,teal);
    }
  } else if(art==='filter') {
    // Blood below, filtrate above. The feet rest on the basement membrane.
    base(ivory);
    shape('M-110 0H110V110H-110Z','#edaa71');
    zone('water',0,-78,110,20,0,true);zone('water',0,62,110,42,0,true);
    for(let j=-8;j<=8;j++) {
      const x=14*j;
      line(x-2,15,x+2,15,ink,7);line(x-2,15,x+2,15,rose,5);
    }
    line(-110,5,110,5,deep,14);line(-110,5,110,5,'#8fc1ae',12);
    for(let j=-6;j<=6;j++) {
      const x=j*20;
      line(x+6,-4,x+14,-4,ink,1.8);
      shape(`M${x-8} -2Q${x-10} -10 ${x-4} -14l2 -25h5l1 25Q${x+10} -10 ${x+8} -2Z`,
        j%2?pink:peach,wine,1.3);
      line(x-4,-6,x-1,-11,light,1.7);
    }
    stroke('M-101 -58Q-60 -29 0 -45T101 -41',wine,20);
    stroke('M-101 -58Q-60 -29 0 -45T101 -41',peach,17);
    stroke('M-100 100Q-20 1 101 68','#b93743',39);
  } else if(art==='duct') {
    base('#a34453');
    // Parallel section through collecting ducts, smaller limbs and vessels.
    for(let j=-3;j<=3;j++) {
      const x=36*j-7;
      line(x,-110,x,110,ink,25);line(x,-110,x,110,ivory,22);
      zone('URE',x,0,6,110,0,true);
      for(const sign of [-1,1]) for(let i=-15;i<=15;i++) {
        const y=i*7;
        oval(x+sign*9,y,2.8,4,peach);
        disc(x+sign*10,y,1.25,ink);zone('dna',x+sign*10,y,1.25);
      }
      line(x+18,-110,x+18,110,pink,6);line(x+18,-110,x+18,110,light,3);
    }
  } else if(art==='channel'||art==='opsin'||art==='pump') {
    // Cross section of the membrane seen face on, with one highlighted protein.
    base('#296367');
    const pitch=art==='opsin'?5:3.4,heads=[new Path2D(),new Path2D()];
    for(let j=-31;j<=31;j++) for(let i=-31;i<=31;i++) {
      const x=(i+.5*(j&1))*pitch,y=j*pitch*.9;
      if(x*x+y*y>10200) continue;
      const group=heads[rand()<.5?0:1];
      group.moveTo(x+pitch*.45,y);group.arc(x,y,pitch*.45,0,tau);
    }
    c.fillStyle='#619d91';c.fill(heads[0]);c.fillStyle='#70ac9d';c.fill(heads[1]);
    function protein(x,y,n,r,pore) {
      zone(art==='channel'?'aquaporin':art==='pump'?'protonPump':'retinal',x,y,r);
      if(pore) zone('water',x,y,.23*r);
      ring(x,y,r,ink,wine,1.1);
      for(let i=0;i<n;i++) around(x,y,i*tau/n,()=>{
        oval(.58*r,0,r*.39,r*.27,i%2?pink:peach);
        oval(.67*r,-.07*r,.21*r,.1*r,light);
      });
      if(pore) ring(x,y,.23*r,ink,ivory,.75);
    }
    if(art==='channel') {
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++)
        for(const x of [-7,6]) for(const y of [0,13]) protein(i*51+x,j*51+y,6,6.65,true);
    } else if(art==='opsin') {
      for(let i=-3;i<=3;i++) for(let j=-3;j<=3;j++) {
        const x=i*33+16*(j&1),y=j*30;
        protein(x,y,7,12,false);
        stroke(`M${x-5} ${y+1}l2 -2 2 2 2 -2 2 1`,'#ffde6b',1.4);
      }
    } else {
      for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++){
        const x=42*i,y=46*j;
        protein(x-6,y,10,13,false);protein(x+10,y-4,5,5,false);
      }
    }
  } else if(art==='liquid') {
    const grad=c.createRadialGradient(-30,-15,2,0,0,130);
    grad.addColorStop(0,'#fff6bb');grad.addColorStop(1,'#eeb254');base(grad);
  } else if(art==='lining') {
    base(light);
    shape('M-110 48H110V110H-110Z',pink);
    for(let j=-18;j<=18;j++) {
      const x=9*j-4.5,y=28*Math.sin(x/19);
      stroke(`M${x-3} ${y+8}l4 101`,pink,10);
    }
    const edge=x=>26*Math.sin(x/20);
    for(let i=-19;i<=19;i++) {
      const x=i*6,y=edge(x);
      for(let j=1;j<=4;j++) {
        const dx=x+(j%2)*2,dy=y+4*j;
        oval(dx,dy,4.3,3,rose);disc(dx,dy,1.1,ink);
      }
      oval(x,y+3,4,3.8,peach);oval(x,y+3,1.5,1,ink);
    }
    for(let i=-95;i<95;i++) line(i,edge(i),i+1,edge(i+1),wine,1.15);
  } else if(art==='villi'||art==='pits'||art==='colon') {
    // At low magnification, distinguish protruding villi, deep straight
    // colonic crypts and branched gastric glands beneath a shallow pit.
    base(ivory);
    if(art==='villi') {
      zone('water',0,-24,102,78,0,true);
      shape('M-110 54H110V110H-110Z',rose);
      for(let j=-7;j<=7;j++) {
        const x=16*j+5.4,y=j?12+19*Math.sin(5*j):-8;
        const path=`M${x} 60V${y}`;
        stroke(path,wine,13);stroke(path,pink,11.7);stroke(path,light,9);
        segment('gut',x,60,x,y,13);
        segment('fibres',x,60,x,y,9);
        channel('blood','#ba3547',1.25,[[x-2.8,59],...bend(x-2.8,y,x,y-4,x+2.8,y),[x+2.8,59]]);
        channel('water',teal,2.1,[[x,66],[x,y+4]]);
        for(let i=y;i<54;i+=1.3) for(const side of [-1,1]) {
          oval(x+5.3*side,i,.35,.21,ink);
          zone('dna',x+5.3*side,i,.35,.21);
        }
      }
      const vessel=y=>[...bend(-110,y,-53,y-20,0,y),...bend(0,y,53,y+20,110,y).slice(1)];
      channel('water',teal,3.8,vessel(73));
      channel('blood','#ad2844',3.3,vessel(79));
    } else {
      const stomach=art==='pits',top=stomach?-32:11,bottom=stomach?31:83;
      const pitch=stomach?7:15;
      zone('water',0,top-66,102,66,0,true);
      shape(`M-110 ${top}H110V110H-110Z`,pink);
      for(let j=-Math.ceil(100/pitch);j<=Math.ceil(100/pitch);j++) {
        const x=pitch*j+(stomach?2.3:0);
        const y=bottom+3*Math.sin(j*3.71);
        const groove=`M${x} ${top-1}V${stomach?top+13:y}`;
        if(stomach) for(const sign of [-1,1]) {
          const u=x+sign*1.65;
          const path=`M${x} ${top+11}Q${u} ${top+15} ${u} ${top+20}V${y}`;
          stroke(path,wine,3.2);stroke(path,rose,2.65);
          channel('water',light,1.05,[...bend(x,top+11,u,top+15,u,top+20),[u,y]]);
          for(let i=top+20;i<y;i+=1.7)
            disc(u+sign,i,.46,i>y-8?ink:peach);
        }
        stroke(groove,wine,pitch*.78);stroke(groove,peach,pitch*.64);
        channel('water',ivory,pitch*.35,[[x,top-1],[x,stomach?top+13:y]]);
        if(!stomach) for(let i=top+1;i<y;i+=3.1)
          for(const sign of [-1,1]) {
            disc(x+sign*3.7,i,1.1,rand()<.4?teal:light);
            disc(x+sign*4.8,i,.52,ink);
            zone('dna',x+sign*4.8,i,.52);
          }
      }
      if(!stomach) {
        for(let i=0;i<200;i++) {
          const x=rand()*200-100,y=10-rand()*95,t=rand()*tau;
          oval(x,y,.35,.13,wine,t);zone('bacterialRna',x,y,.35,.13,t);
        }
        oval(0,0,.4,.14,wine,-.3);
      } else {
        zone('smooth',0,68,102,33,0,true);
        for(let j=0;j<4;j++) stroke(`M-110 ${40+12*j}q53 -7 110 0t110 0`,j%2?rose:wine,10);
      }
    }
  } else if(art==='parietal'||art==='beta'||art==='liverCell') {
    const gastric=art==='parietal',beta=art==='beta';
    base('#ae495b');
    for(let i=0;i<7;i++) around(0,0,i*tau/7,()=>{
      ring(0,97,46,wine,pink,1.8);
      zone('lipid',0,97,46);zone('water',0,97,44.2);
      eye(0,87,11);
    });
    ring(0,0,66,wine,beta?light:peach,1.9);
    zone('lipid',0,0,66);zone('water',0,0,64.1);
    if(beta) {
      for(let i=0;i<340;i++) {
        const x=rand()*122-61,y=rand()*122-61;
        if(x*x+y*y>3600 || Math.hypot(x-32,y-2)<29) continue;
        ring(x,y,2.6,rose,ivory,.4);disc(x,y,1.65,teal);
        zone('lipid',x,y,2.6);zone('water',x,y,2.2);zone('insulin',x,y,1.65);
      }
      ring(0,0,2.8,rose,ivory,.4);disc(0,0,1.7,teal);
      eye(32,2,27,25);
    } else {
      granules(0,0,60,350,gastric?'#e68469':'#b65647',.8);
      for(let i=0;i<(gastric?67:26);i++) {
        const x=rand()*110-55,y=rand()*110-55;
        if(x*x+y*y<3150) mitochondrion(x,y,rand()*tau);
      }
      eye(-28,18,gastric?15:19);
      if(gastric) {
        const folds=[bend(4,-9,32,-26,33,-44),bend(6,17,-2,42,13,51),
          bend(8,16,40,13,44,31),bend(-18,-26,-30,-18,-46,-29),
          [...bend(-2,-67,-11,-29,4,-14),[4,21]]];
        for(const path of folds) channel('lipid',wine,11,path);
        for(const path of folds) channel('lipid',teal,9,path);
        for(const path of folds) channel('water',ivory,6.5,path);
        for(let j=-3;j<=4;j++) channel('protonPump',teal,.75,[[0,3*j],[2.5,3*j]]);
      } else {
        for(let j=0;j<9;j++) {
          const x=j?rand()*80-40:0,y=j?rand()*60-36:0;
          if(Math.hypot(x+28,y-18)>23) granules(x,y,7,70,'#865568',.51);
          if(Math.hypot(x+28,y-18)>23) zone('GLC',x,y,7);
        }
        disc(0,0,.3,ink);
      }
    }
  } else if(art==='microbe') {
    base(ivory);
    function rod(x,y,a) {
      around(x,y,a,()=>{
        line(-17,0,17,0,deep,21);line(-17,0,17,0,teal,19.5);line(-17,0,17,0,'#a4d5ba',17);
        segment('lipid',-17,0,17,0,21);segment('water',-17,0,17,0,17);
        stroke('M-18 2q-3 -7 5 -6t7 7t8 -2t7 2t7 -4q1 7 -6 5t-3 -6t-10 4t-4 -5t-9 5',deep,.55);
        for(let i=0;i<135;i++) {
          const x=rand()*41-20,y=rand()*13-6.5;
          disc(x,y,.32,wine);zone('bacterialRna',x,y,.32);
        }
        disc(0,0,.35,wine);
      });
    }
    for(let j=-3;j<=3;j++) for(let i=-1;i<=1;i++) rod(i*63+(j%2)*18,j*32,.21*Math.sin(i+j*3));
  } else if(art==='ribosome') {
    base('#a4d5ba');
    stroke('M-110 27C-59 31 -48 -7 0 0S58 34 110 7',wine,3);
    for(const x of [-70,0,70]) around(x,x?18:0,0,()=>{
      shape('M-22 -8Q-28 -27 -13 -25Q-5 -39 7 -24Q27 -25 24 -7Q22 5 10 1L0 5Q-16 5 -22 -8Z',teal,deep,1.8);
      shape('M-21 8Q-14 3 -5 5Q17 0 22 9Q29 19 5 22Q-24 26 -21 8Z','#7cb696',deep,1.6);
      stroke('M-17 -12q8 -20 11 0t12 -6q9 -5 5 11t8 -4M-15 13q10 8 21 -3t10 3',light,1.8);
      stroke('M-17 -6Q0 5 10 -6',light,1.9);
      for(let i=0;i<14;i++) disc(rand()*32-16,rand()*15-21,1.7,'#aadace');
    });
  } else if(art==='liver') {
    base('#ffc593');
    for(let j=-3;j<=3;j++) for(let i=-2;i<=2;i++) {
      const x=64*i+32*(j&1)-14,y=55.43*j;
      if(Math.hypot(x,y)>143) continue;
      around(x,y,0,()=>{
        shape('M0 -36L31 -18V18L0 36L-31 18V-18Z',rand()<.5?pink:rose,wine,1.1);
        for(let k=0;k<18;k++) around(0,0,(k+.5)*tau/18,()=>{
          const sinusoid=[[0,0],[8,-.7],[15,-1.1],[23,0],[29,2],[32,1]];
          stroke(channel('blood',wine,1.7,sinusoid),'#f5a28a',.6);
          for(let t=7;t<31;t+=1.65) disc(t,t*.17-.8,.38,ink);
        });
        ring(0,0,4,wine,light,1.2);zone('fibres',0,0,4);zone('blood',0,0,2.8);
        ring(0,34,2,ink,light,.6);disc(-3.2,32,1.3,wine);disc(3,32,1.2,teal);
        zone('blood',0,34,1.4);zone('blood',-3.2,32,1.3);zone('water',3,32,1.2);
      });
    }
  } else if(art==='glycogen') {
    base(peach);
    function branch(x,y,a,n) {
      for(let j=0;j<8;j++){
        const dx=Math.cos(a),dy=Math.sin(a);
        line(x,y,x+dx,y+dy,wine,.74);disc(x,y,.58,light);x+=dx;y+=dy;
        if(j===4 && n) branch(x,y,a+.46,n-1);
      }
      if(n) branch(x,y,a-.29,n-1);
    }
    for(const [x,y] of [[-8,0],[44,6],[9,48],[-38,-49],[5,-57],[-55,20],[65,-41],[-47,73]]) {
      for(let i=0;i<7;i++) branch(x,y,tau*i/7,3);
      disc(x,y,2.4,ink);
    }
  } else if(art==='islet') {
    // The sample radius is 340 µm. Use the same section at both scales.
    base(wine);
    glandShapes('acini',0,0,340,340,(key,col,x,y,a,b,rect,t)=>{
      if(x!==undefined && a>2) oval(x/3.4,y/3.4,a/3.4,b/3.4,col,t);
    });
    oval(0,0,34,30,light);zone('water',0,0,34,30);
    for(let j=-6;j<=6;j++) for(let i=-7;i<=7;i++) {
      const x=i*4.7+2.35*(j&1),y=j*4.4;
      if(x*x+y*y*1.3<970) {
        const beta=rand()<.7;
        disc(x,y,2.5,beta?'#ffc68f':'#e79b78');zone('water',x,y,2.5);
        if(beta) for(let n=0;n<8;n++) {
          const u=x+1.75*Math.cos(n*tau/8),v=y+1.75*Math.sin(n*tau/8);
          disc(u,v,.12,teal);zone('insulin',u,v,.12);
        }
        disc(x-.4,y,1,ink);zone('dna',x-.4,y,1);
      }
    }
    for(const s of [-1,1]) channel('blood',wine,2.1,[...bend(s*14,-26,s*25,-17,s*14,-9),
      ...bend(s*14,-9,s*3,-1,s*14,10).slice(1),...bend(s*14,10,s*25,21,s*14,26).slice(1)]);
  } else if(art==='granule') {
    base(light);
    ring(0,0,75,deep,'#f8eaca',2.3);
    zone('lipid',0,0,75);zone('water',0,0,71);zone('insulin',0,0,38);
    ring(0,0,71,teal,ivory,1.1);
    shape('M-36 -18L-6 -44L37 -21L43 14L10 42L-31 31Z','#42989b',deep,1.4);
    for(let j=-7;j<=7;j++) for(let i=-7;i<=7;i++) {
      const x=5*i+2.5*(j&1),y=4.5*j;
      if(x*x+y*y<1100) ring(x,y,2.4,deep,'#8fd4bf',.45);
    }
  } else if(art==='skin') {
    base('#e39778');
    for(let i=0;i<58;i++) {
      const x=rand()*200-100,y=rand()*160-49;
      stroke(`M${x} ${y}q18 -8 33 -2t32 0`,i%2?peach:rose,rand()*2.2+1);
    }
    shape('M-110 -73H110V-55Q75 -68 64 -51T36 -53T0 -50T-33 -54T-67 -51T-110 -52Z',wine);
    stroke('M-110 -68Q-55 -70 0 -67T110 -66',peach,6);
    stroke('M-110 -72Q-55 -74 0 -71T110 -70',light,3);
    const duct='M38 -73q-7 6 0 9t0 8Q24 -22 38 25C55 23 55 42 44 44S19 36 29 27S57 41 36 52S12 32 22 26Q52 14 55 39';
    stroke(duct,deep,4.8);stroke(duct,'#75b8aa',3.6);stroke(duct,ivory,1);
    shape('M-110 -73Q-55 -75 0 -72T110 -71V-110H-110Z',ivory);
    for(let i=0;i<9;i++) stroke(`M-37 ${i-5}q18 -4 37 0t33 1`,i%2?light:wine,.75);
  } else if(art==='rods') {
    base('#73b2a7');
    c.save();c.rotate(Math.PI/2);
    for(let i=-21;i<=21;i++) {
      const x=i*5,y=rand()*6-5;
      line(x,-98,x,99,'#2c5b62',.7);
      oval(x,y+47,2,7,deep);zone('dna',x,y+47,2,7);
      if(i%7===2) shape(`M${x-2} ${y+12}l2 -33 2 33Z`,peach);
      else {
        line(x,y-23,x,y+21,deep,3.8);line(x,y-23,x,y+21,'#ffd37b',2.7);
        zone('retinal',x,y-1,1.35,22,0,true);
        for(let j=0;j<20;j++) line(x-1,y+j*2-21,x+1,y+j*2-21,wine,.45);
      }
    }
    c.restore();
  } else if(art==='organ') {
    base('#f9d998');
    stroke('M-108 -73Q-45 -61 -5 -35T95 -31',teal,9);
    shape('M-110 48Q-61 8 -33 20L-18 4Q6 -4 19 24L60 43H110V50H-110Z',pink,wine);
    line(-102,49,100,49,deep,3);
    for(const x of [-18,0,9,18]) {
      oval(x,10,3.7,11,ivory);disc(x,16,2,ink);
      for(let j=-1;j<2;j++) line(x+1.3*j,0,x+1.3*j,-4+j,deep,.8);
      stroke(`M${x} 20q8 18 -52 28`,wine,1.3);
    }
  } else if(art==='ductCell') {
    base('#ffedc8');
    shape('M-110 -1H110V110H-110Z',peach);
    line(-110,0,110,0,deep,1);
    for(let i=-8;i<=8;i++) {
      line(i*15,0,i*15,1,teal,1.7);zone('aquaporin',i*15,.5,.85,1.35);
      ring(i*15,13+7*Math.sin(i),4,deep,ivory,.6);
    }
    for(let j=0;j<17;j++) mitochondrion(rand()*200-100,32+rand()*74,rand()*tau);
    eye(18,96,44,37);
  } else if(art==='thread') {
    base('#704567');
    for(let j=-6;j<=6;j++) {
      const path=`M-120 ${j*20} q32 -32 60 0t60 0 60 0 60 0`;
      stroke(path,ink,3.6);stroke(path,'#e1a1b4',2.2);
      for(let i=-13;i<=13;i++) {
        const x=i*9,y=j*20+15*Math.sin(x*Math.PI/60);
        disc(x,y,1.7,'#ffc586');
      }
    }
  } else if(art==='gland') {
    base('#db9576');
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) {
      const x=i*56-14+24*(j&1),y=j*50;
      ring(x,y,26,wine,ivory,2);
      for(let n=0;n<16;n++) around(x,y,tau*n/16,()=>{
        oval(16,0,8.5,3.7,n%3?teal:'#72bbac');disc(19,0,2,deep);zone('dna',19,0,2);
      });
    }
  } else if(art==='solute') {
    base('#235062');
    for(let j=-43;j<=43;j++) for(let i=-43;i<=43;i++) {
      const x=(i+.45*(j&1))*2.5+.35*rand(),y=j*2.35+.35*rand();
      if(x*x+y*y>10200 || x*x+y*y<9) continue;
      disc(x,y,1,rand()<.5?'#559392':'#6aa8a6');
    }
    disc(0,0,1.9,light);
  } else if(art==='trabeculae') {
    base('#d88b62');
    const net=new Path2D();
    for(let i=0;i<2200;i++) disc(rand()*200-100,rand()*200-100,.5,rand()<.5?peach:light);
    const point=(i,j)=>[11*i+3*Math.sin(19*i+3*j),10*j+2.7*Math.sin(13*j-5*i)];
    for(let i=-11;i<11;i++) for(let j=-12;j<12;j++) {
      const [x,y]=point(i,j);
      for(const [u,v] of [[i+1,j],[i,j+1],[i+1,j-1]]) {
        if((i||j) && rand()<.4) continue;
        net.moveTo(x,y);net.lineTo(...point(u,v));
        g.segment('bone',x,y,...point(u,v),2.9);
      }
    }
    for(const [w,col] of [[2.9,'#a55645'],[2.2,'#efca8d'],[1.2,'#fff0c1']]) {
      c.strokeStyle=col;c.lineWidth=w;c.stroke(net);
    }
  } else if(art==='kidneyBrush') {
    base('#ffe9b7');
    shape('M-110 8H110V110H-110Z',peach);
    for(let j=-40;j<=40;j++) {
      const x=j*2.7;
      line(x,9,x,-10+4*Math.sin(j),teal,2.1);line(x,13,x,-9+4*Math.sin(j),deep,.75);
      zone('actin',x,-.5+2*Math.sin(j),1.05,9.5-2*Math.sin(j),0,true);
    }
    for(let j=0;j<20;j++) mitochondrion(rand()*200-100,26+rand()*74,rand()*tau);
    eye(18,107,39,33);
  } else if(art==='ending') {
    base(pink);
    for(let j=0;j<10;j++) for(let i=-13;i<14;i++) {
      const x=i*9+4.5*(j%2),y=8+2*Math.cos(i)-j*8;
      oval(x,y,5,4.4,peach);oval(x,y,2,1.3,ink);
    }
    stroke('M-103 -67H103',wine,6);
    stroke('M-103 -83H103',light,24);
    const branches='M-14 120 Q-26 69 13 41 T43 12 Q48 -21 71 -36 M12 42 Q-12 22 0 0 T-24 -38 M4 34 Q-50 37 -42 -20';
    stroke(branches,deep,2);stroke(branches,'#ffd678',.95);
    stroke('M-14 120 Q-26 69 13 41',deep,6);
    stroke('M-14 120 Q-26 69 13 41',teal,4);
  } else if(art==='bronchus') {
    base('#b34f51');
    for(let i=0;i<2600;i++) disc(rand()*200-100,rand()*200-100,1.1,'#e98872');
    function branch(x,y,a,l,w,n) {
      const u=x+l*Math.cos(a),v=y+l*Math.sin(a);
      line(x,y,u,v,ink,w+1);line(x,y,u,v,ivory,w);
      g.segment('gas',x,y,u,v,w);
      if(n) for(const sign of [-1,1]) branch(u,v,a+sign*(.44+rand()*.32),l*.65,w*.59,n-1);
    }
    branch(0,0,-1.7,30,7,5);branch(0,0,1.3,70,12,4);branch(0,0,-.27,54,10,5);
    line(-108,-54,0,0,ink,30);line(-108,-54,0,0,ivory,25);g.segment('gas',-108,-54,0,0,25);
  } else if(art==='airSpaces') {
    base('#a24651');
    for(let j=-5;j<=5;j++) for(let i=-5;i<=5;i++) {
      const x=24*i+12*(j&1),y=21*j;
      oval(x,y,11.8,11.6,pink);oval(x,y,10.6,10.4,ivory);zone('gas',x,y,10.6,10.4);
    }
    stroke('M-104 22Q-42 -32 0 0T93 -22',pink,33);
    stroke('M-104 22Q-42 -32 0 0T93 -22',ivory,29);
    for(let i=-3;i<=3;i++) {
      const x=i*23,y=23*Math.sin(i*.66);
      line(x,y,x+12,y+23,ivory,15);
      line(x,y,x-12,y-23,ivory,15);
    }
    shape('M-54 -93Q-7 -29 -22 -12 Q-12 0 0 0 T23 -14 Q14 -31 45 -101Z',pink);
    zone('water',0,-42,25,40);zone('gas',0,14,54,12,0,true);
    stroke('M-22 -12Q-12 0 0 0T23 -14',teal,1.6);
  } else if(art==='surfactant') {
    base('#d6ede3');c.fillStyle='#205870';c.fillRect(-101,0,202,101);
    for(let i=-32;i<=32;i++) {
      const x=i*3.4;
      for(const d of [-.7,.7]) line(x+d,0,x+d,-8+rand(),peach,.92);
      disc(x,0,1.6,'#68ccba');
    }
  } else return false;
  return true;
}
