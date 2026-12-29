// Circular fields in section coordinates. The next cut lies at (0,0).
function neuralArt(art,g) {
  const {c,disc,oval,stroke,shape,line,base,rand,zone,segment}=g;
  const ink='#493453',plum='#824164',rose='#cb7175',salmon='#ee9578',
        cream='#ffe3ad',ivory='#fff4d4',gold='#ecb34f',teal='#397576',
        aqua='#85c5b2',marine='#234955',tau=2*Math.PI;
  // Use the same sampled curve for the visible stroke and each
  // material mask. Keep all segments of a material together.
  function band(points,colour,width,key) {
    const path=new Path2D();
    for(let i=0;i<points.length;i++) {
      const [x,y]=points[i];
      path.lineTo(x,y);
      if(i && key) segment(key,...points[i-1],x,y,width);
    }
    c.strokeStyle=colour;c.lineWidth=width;c.stroke(path);
  }
  function fibre(x,y,r) {
    zone('lipid',x,y,r);zone('water',x,y,.6*r);
    disc(x,y,r,marine);
    disc(x,y,.91*r,teal);
    disc(x,y,.77*r,aqua);
    disc(x,y,.68*r,ink);
    disc(x,y,.6*r,cream);
    if(r>3) {
      disc(x-r*.16,y-r*.05,r*.19,gold);
      zone('tubulin',x-r*.16,y-r*.05,r*.19);
    }
  }
  switch(art) {
    case 'cord': {
      base('#c37d62');
      // Dorsal horns above, anterior median fissure below. The centre
      // of the field cuts the lateral white column on the right.
      c.save();c.translate(-43,0);
      for(const s of [-1,1]) {
        c.save();c.scale(s,1);
        for(let i=0;i<5;i++) {
          const y=i*4;
          stroke('M38 '+(y-49)+' Q83 -66 122 -49',cream,2);
          stroke('M40 '+(y+28)+' Q87 78 117 52',cream,2);
        }
        c.restore();
      }
      const half='M0 -46 Q12 -71 58 -45 C94 -23 77 57 16 59 Q4 60 3 48 L0 21Z';
      for(const s of [-1,1]) {
        c.save();c.scale(s,1);shape(half,'#f9d797',plum,2);
        stroke('M6 -47 Q43 -63 65 -29 Q85 18 42 43',ivory,3);
        for(let i=0;i<240;i++) {
          const x=rand()*65,y=rand()*96-47;
          if((x/68)**2+(y/49)**2<1 && (x>6 || y<21)) disc(x,y,.45+rand()*.65,'#bf814f90');
        }
        shape('M-1 -5 C18 -4 21 -34 39 -44 Q29 -26 29 -15 C26 4 57 16 40 30 Q28 40 17 26 Q11 9 -1 8Z',
          '#ae5a60','#7c3c4b',1.4);
        for(const [x,y,a,b,t] of [[11,2,12,6,0],[24,-10,5,17,.42],[32,17,13,16,-.6],[21,12,6,14,-.46]])
          zone('cortex',x,y,a,b,t);
        stroke('M12 0 Q20 -5 28 -29 M16 6 Q19 21 29 24',salmon,3.8);
        c.restore();
      }
      line(0,-45,0,-6,'#a97a64',.8);disc(0,1,3.1,plum);disc(0,1,1.8,ivory);zone('water',0,1,1.8);
      c.restore();break;
    }
    case 'nerves': case 'peripheral': {
      const bundles=art==='peripheral';
      base(bundles?'#de8f7e':'#c6d9bb');
      if(bundles) zone('fibres',0,0,101);
      // At fascicle scale individual myelin sheaths are unresolved.
      if(bundles) {
        for(const [x,y,r] of [[-8,-2,49],[68,47,38],[76,-36,36],[-21,78,32],
          [-41,-75,29],[26,-72,31],[-76,-36,21],[-81,25,26],[-70,69,19]]) {
          disc(x,y,r,plum);disc(x,y,r-1,cream);disc(x,y,r-3,teal);
          disc(x,y,r-4,'#a4c4a4');zone('nerve',x,y,r-4);
          for(let i=0;i<r*r*.6;i++) {
            const t=rand()*tau,d=Math.sqrt(rand())*(r-5);
            disc(x+Math.cos(t)*d,y+Math.sin(t)*d,.24+rand()*.37,'#285f6199');
          }
        }
        for(const [x,y] of [[36,-37],[37,25],[-57,34]]) {
          disc(x,y,5,plum);disc(x,y,3.9,cream);disc(x,y,2.4,'#be3b4c');zone('blood',x,y,2.4);
        }
      } else {
        const pitch=11;
        for(let i=-10;i<=10;i++) for(let j=-9;j<=9;j++) {
          const x=j*pitch+(i%2)*5.5+rand()*1.7,y=i*9.6+rand()*1.7;
          if(Math.hypot(x+5,y)<13) continue;
          if(rand()<.09) {
            const t=rand()*tau;
            oval(x,y,3.7,2.6,plum,t);zone('dna',x,y,3.7,2.6,t);
          }
          else fibre(x,y,2+rand()*3);
        }
        fibre(-5,0,6.45);
      }
      break;
    }
    case 'axon': {
      base('#e7c491');
      for(const [x,y,r] of [[44,76,45],[55,-53,51],[-48,-92,35],[96,12,22],[-54,95,34]])
        fibre(x,y,r);
      // The right side of the wrap, not the axoplasm, is under the pin.
      const x=-40;
      zone('lipid',x,0,53);zone('water',x,0,29);
      disc(x,0,53,marine);disc(x,0,51,aqua);
      for(let j=0;j<20;j++) disc(x,0,50-j,j%2?'#69a09b':'#325f6a');
      disc(x,0,31,marine);disc(x,0,29,cream);
      for(let i=0;i<115;i++) {
        const a=tau*rand(),d=27*Math.sqrt(rand());
        disc(x+d*Math.cos(a),d*Math.sin(a),.25+rand()*.63,'#ad6846');
      }
      for(const [u,v] of [[-57,-8],[-44,14],[-27,-13]]) {
        zone('lipid',u,v,4,2.8);zone('water',u,v,3,1.9);
        oval(u,v,4,2.8,plum);oval(u,v,3,1.9,salmon);
        line(u-1,v-1,u-1,v+.6,plum,.6);line(u+1,v+1,u+1,v-.6,plum,.6);
      }
      break;
    }
    case 'myelin': {
      base('#f8dfac');
      // About 16 nm per pair of membranes, with a gentle curvature.
      for(let j=-7;j<=7;j++) {
        const x=j*16.5-2.25;
        const gap=Array.from({length:11},(_,i)=>[x+8.25-3*((i-5)/5)**2,(i-5)*22]);
        band(gap,'#f8dfac',3.65,'water');
        for(const [d,w,col] of [[0,12.5,'#438387'],[0,2.5,marine],[-4,3.5,aqua],[4,3.5,aqua],
          [-6,.8,marine],[6,.8,marine]]) {
          stroke('M'+(x+d-3)+' -110 q6 110 0 220',col,w);
        }
      }
      break;
    }
    case 'bilayer': {
      base('#264b62');
      // 42 nm field, with the polar head of the near leaflet at zero.
      for(let i=-27;i<=27;i++) {
        const x=3.92*i;
        for(const s of [-1,1]) {
          const y=9.6+s*9.6+.5*Math.sin(i*1.35);
          for(const d of [-.7,.7]) {
            const end=y-s*8.6;
            line(x+d,y,x+d,y-s*4.1,'#e3ac68',.9);
            line(x+d,y-s*4.1,x+d+.75,end,'#e3ac68',.9);
          }
          disc(x,y,1.86,marine);disc(x,y,1.61,aqua);disc(x-.45,y-.42,.74,ivory);
        }
      }
      break;
    }
    case 'cortex': {
      base('#f6d692');
      zone('nerve',0,0,101);
      // The centre lies on the left bank of the right-hand sulcus.
      const fold=[[-116,-35]];
      for(const [a,b,d,e,x,y] of [[-98,-78,-79,-54,-80,-5],[-81,48,-46,55,-45,-6],
          [-43,-85,14,-77,14,-12],[14,60,55,60,57,3],[59,-46,77,-68,119,-48]]) {
        const [u,v]=fold.at(-1);
        for(let i=1;i<=16;i++) {
          const t=i/16,s=1-t;
          fold.push([s**3*u+3*s*s*t*a+3*s*t*t*d+t**3*x,s**3*v+3*s*s*t*b+3*s*t*t*e+t**3*y]);
        }
      }
      band(fold,plum,45,'cortex');band(fold,rose,42);band(fold,salmon,31);
      band(fold,'#ffd3a0',16);band(fold,'#78374b',8,'water');
      c.save();c.translate(-17,0);
      for(let i=0;i<11;i++) {
        const x=i*6-38,y=-30+Math.abs(i-5)*3+rand()*7;
        stroke('M'+x+' 108 Q'+(x*.42)+' 61 '+(x*.32+6)+' '+y,i%2?ivory:'#c68f5f',1.1);
      }
      c.restore();break;
    }
    case 'neuron': {
      base('#f6d49d');
      for(let i=0;i<145;i++) {
        const x=rand()*204-102,y=rand()*204-102;
        oval(x,y,1.1+rand()*1.1,1,'#a6636877',rand()*tau);
      }
      function branch(x,y,a,d,n) {
        const u=x+d*Math.cos(a),v=y+d*Math.sin(a);
        line(x,y,u,v,ink,.42+.43*n);
        segment('tubulin',x,y,u,v,.42+.43*n);
        if(n) for(const s of [-1,1]) branch(u,v,a+s*(.17+.39*rand()),d*.73,n-1);
        else disc(u,v,.67,plum);
      }
      for(const a of [-2.26,-2.83,2.69,.2,.77,-.94]) branch(-17,36,a,24,4);
      band([[-17,37],[-13,53],[-13,68],[-16,88],[-21,105]],ink,1.4,'tubulin');
      band([[-13,68],[1,72],[15,83],[26,97]],ink,1.4,'tubulin');
      band([[-17,38],[-14,24],[-9,11],[0,0],[7,-9],[11,-24],[10,-44]],ink,2.3,'tubulin');
      branch(10,-44,-1.7,20,4);branch(7,-9,-.6,24,3);
      shape('M-27 44 Q-22 35 -16 21 Q-16 34 -6 44 Q-18 40 -27 44Z',rose,ink,1.2);
      zone('water',-17,37,6,6);
      disc(-17,37,4.2,ink);zone('dna',-17,37,4.2);disc(-18,36,2,plum);
      band([[104,-57],[89,-51],[78,-40],[60,-8],[49,4],[37,10],[24,11],[12,7],[2,3]],teal,1.4,'tubulin');
      zone('lipid',1.3,1.8,2.8,1.9,-.59);zone('water',1.4,1.8,1.1);
      oval(1.3,1.8,2.8,1.9,marine,-.59);disc(1.4,1.8,1.1,aqua);
      break;
    }
    case 'synapse': {
      base('#d3e2cf');
      shape('M-31 -112 L-22 -80 C-74 -39 -57 -1 -26 -1 L24 -1 C69 -1 62 -66 14 -79 L23 -112Z',
        '#77aba0',marine,1.1);
      shape('M-112 69 Q-58 72 -32 9 Q-29 1 -21 1 L22 1 Q33 1 36 13 C54 66 8 49 17 105 L-17 106 Q-7 58 -46 104 L-110 104Z',
        '#efaa82',ink,1.2);
      segment('lipid',-26,-1,24,-1,1.1);segment('lipid',-21,1,22,1,1.2);
      zone('GLU',0,0,21,.4,0,true);
      for(let i=0;i<5;i++) for(let j=-5;j<=5;j++) {
        const x=(i?6:4.7)*j+rand()*1.5,y=-4-i*5-rand()*1.7;
        zone('lipid',x,y,1.92);zone('GLU',x,y,1.35);
        disc(x,y,1.92,marine);disc(x,y,1.35,cream);
      }
      zone('lipid',4,-52,21,8,.3);zone('water',4,-52,19,6,.3);
      oval(4,-52,21,8,marine,.3);oval(4,-52,19,6,gold,.3);
      for(let i=-4;i<=4;i++) line(i*3.4-1,-54+i,i*3.4+1,-50+i,marine,1.4);
      line(-22,3,22,3,plum,2.4);
      for(let i=-4;i<=4;i++) {
        line(i*5,1.3,i*5,4,marine,1.2);
        disc(i*4,0,.32,'#b85c39');
      }
      break;
    }
    case 'retina': {
      // A section along the optical axis. Put the rod layer at the
      // back of the eye, at the centre of this off-axis field.
      base('#643844');
      const curve='M-20 -118 Q20 0 -20 118';
      stroke(curve,'#e9b38b',23);
      stroke(curve,ink,11);
      shape('M-110 -118 H-20 Q20 0 -20 118 H-110Z','#92c9bc');
      const surface=Array.from({length:25},(_,i)=>[-20*((i-12)/12)**2,118*(i-12)/12]);
      band(surface.map(([x,y])=>[x-55,y]),'#92c9bc',104,'water');
      stroke(curve,plum,6);
      stroke(curve,'#ffc471',3.3);
      stroke(curve,'#a64650',.85);
      for(let i=-38;i<=38;i++) {
        const y=i*2.7,x=-20*(y/118)**2;
        line(x-1.6,y,x+.7,y,ivory,.63);
      }
      break;
    }
    case 'discs': {
      base('#183c52');
      segment('lipid',0,-110,0,110,47);segment('water',0,-110,0,110,44);
      line(0,-110,0,110,teal,47);line(0,-110,0,110,'#21485a',44);
      // Roughly 30 nm disc spacing in an 8 µm field.
      for(let j=-132;j<=132;j++) {
        const y=j*.76;
        segment('lipid',-20,y,20,y,.46);
        line(-20,y,20,y,j%2?'#f0ab50':'#ffd78b',.46);
      }
      break;
    }
    case 'cochlea': {
      base('#d6a46d');
      // Offset the turn so that the middle of the sensory strip
      // runs through the centre of the field.
      const spiral=[];
      for(let j=0;j<=300;j++) {
        const a=(j-240)*tau/120,r=23-(j-240)*.218;
        spiral.push([-23+r*Math.cos(a),r*Math.sin(a)]);
      }
      for(const [width,col] of [[27,plum],[24,cream],[20,marine],[18,aqua],[6,teal],[2.5,gold]]) {
        band(spiral,col,width,width===18?'water':width===6?'cells':undefined);
      }
      break;
    }
    case 'hairCell': {
      base('#35626b');
      for(let i=-2;i<=2;i++) {
        c.save();c.translate(i*46,0);
        shape('M-15 9 H15 Q14 26 19 43 C24 68 13 81 0 81 C-18 81 -22 60 -17 40Z',
          '#efac77',ink,1.7);
        oval(0,57,11,13,plum);zone('dna',0,57,11,13);oval(-2,55,7,9,rose);
        for(let j=-3;j<=3;j++) {
          const x=j*3.2,y=-9+j*2;
          line(x,9,x,y,marine,3.1);line(x,7,x,y,aqua,2.2);line(x,6,x,y,ivory,.63);
          zone('actin',x,(9+y)/2,1.55,(9-y)/2,0,true);
          if(j<3) line(x,y,x+3.2,y+4,cream,.47);
        }
        line(-14,10,14,10,plum,3);
        stroke('M-7 78 Q5 80 13 108',cream,3.4);
        c.restore();
      }
      break;
    }
    case 'actin': {
      base('#244959');
      // Longitudinal cut through a bundle of parallel actin filaments.
      const pitch=3.74,beads=[new Path2D(),new Path2D()];
      for(let i=-26;i<=26;i++) {
        const x=i*pitch,v=rand();
        segment('actin',x,-106,x,106,2.24);
        line(x,-106,x,106,'#5da99b',2.24);
        for(let j=-54;j<=54;j++) {
          const y=j*1.9+v;
          const path=beads[j&1],u=x+.4*Math.sin(j*2.1);
          path.moveTo(u+.89,y);path.arc(u,y,.89,0,tau);
        }
      }
      c.fillStyle=aqua;c.fill(beads[0]);c.fillStyle=cream;c.fill(beads[1]);
      break;
    }
    default: return false;
  }
  return true;
}
