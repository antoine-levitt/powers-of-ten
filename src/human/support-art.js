// Fields centred on the next sample. One field radius is 100 drawing
// units. Keep the 67 nm collagen bands and 2.2 µm muscle repeat in scale.
function supportArt(art,g) {
  const {c,disc,oval,stroke,shape,line,base,rand}=g;
  const tau=Math.PI*2,ink='#643447',wine='#822e46',cream='#ffedbb',plum='#58335a';
  function nucleus(x,y,r,b,angle=0) {
    oval(x,y,r,b,plum,angle);
    oval(x,y-b*.14,r*.81,b*.59,'#91516f',angle);
    disc(x,y,b*.35,'#d0818b');
  }
  function waves(y,h) {
    return `M-120 ${y} q30 ${h} 60 0 t60 0 t60 0 t60 0`;
  }
  function collagenBundle(y,h,w,col) {
    stroke(waves(y,h),'#8e564b',w+1);
    stroke(waves(y,h),col,w);
    stroke(waves(y-w*.28,h),'#fff4bf91',w*.21);
  }
  function cellThreads(x,y,w,b,col) {
    const d=`M${x-w} ${y} q${w*.62} ${-b*2} ${w*2} 0 q${-w*1.1} ${b*2} ${-w*2} 0`;
    shape(d,col,ink,.65);
    nucleus(x,y,w*.18,b*.42);
  }
  switch(art) {
    case 'collagen': {
      base('#865452');
      const repeat=67/3.2;
      for(let j=-3;j<=3;j++) {
        const y=j*33;
        c.fillStyle=j%2?'#d2966d':'#edb979';c.fillRect(-105,y-15,210,30);
        for(let i=-6;i<=6;i++) {
          const x=(i+.28*Math.sin(j*23))*repeat;
          for(const [dx,w,col] of [[-5,8,'#a0513e76'],[-4,1.3,'#894637ab'],[4,3,'#ffe7a4c0'],[9,1,'#993e3388']]) {
            c.fillStyle=col;c.fillRect(x+dx,y-15,w,30);
          }
        }
        for(let i=-7;i<=7;i++) line(-103,y+i*2,103,y+i*2,'#ffecb54f',.7);
        line(-103,y-13,103,y-13,cream,1.3);
      }
      break;
    }
    case 'smooth':
      base('#f6b088');
      c.save();c.rotate(-.25);
      for(let j=-6;j<=6;j++) {
        const y=25*j+5,x=(j%3)*55-58;
        cellThreads(x,y,200,16,j%2?'#ca5256':'#eb7864');
        for(const t of [-1,1]) stroke(waves(y+t*8,2),'#ffd6a076',1);
      }
      c.restore();
      break;
    case 'plates':
      base('#99604f');
      for(let j=-4;j<=4;j++) collagenBundle(j*33,3,31,j%2?'#d18a58':'#c27a5d');
      // Thin, roughly aligned plates, some seen edge-on.
      for(let j=-6;j<=6;j++) for(let i=-2;i<=2;i++) {
        const x=i*66+(j%2)*27,y=j*18;
        c.save();c.translate(x,y);c.rotate(.14*(rand()-.5));c.scale(.7+.4*rand(),j && rand()<.4 ? .26 : .86);
        shape('M-28 3 L-26 -7 -12 -10 23 -9 29 -6 28 8 -19 10Z','#8cbeb9','#345867',1.3);
        shape('M-28 3 L-19 6 28 4 28 8 -19 10Z','#528384','#345867',.6);
        for(let t=-5;t<=3;t+=3) line(-22,t,24,t-1,'#dcf7dc',.7);
        c.restore();
      }
      break;
    case 'crystal': {
      // Indicate the lattice repeat until the projected sites resolve.
      base('#245362');
      const step=.941844/.06,h=step*Math.sqrt(3)/2;
      for(let j=-8;j<=8;j++) for(let i=-8;i<=8;i++) {
        const x=(i+.5*(j%2))*step,y=(j-2/3)*h;
        line(x,y,x+step,y,'#659997',.6);
        for(const s of [-1,1]) line(x,y,x+s*step*.5,y+h,'#659997',.6);
        disc(x,y,1.35,'#ec8e77');
        for(const t of [0,1]) disc(x+(1-t)*step/2,y+(1+t)*h/3,1.85,'#d9b6ed');
      }
      break;
    }
    case 'fibrils':
    case 'tendon': {
      base('#a2564c');
      const w=art==='fibrils'?4:12;
      c.save();c.rotate(art==='fibrils'?-.28:.22);
      for(let i=-Math.ceil(110/w);i<=Math.ceil(110/w);i++) {
        collagenBundle(i*w,w*(.5+.25*Math.sin(i)),w-.65,i%3?'#dda369':'#f3c686');
        if(art==='tendon' && i%3===1) nucleus(78*Math.sin(i*53),i*w-w*.48,9,1.7,-.15);
      }
      c.restore();
      break;
    }
    case 'osteocyte':
      base('#eac486');
      // A section along a process. Place membrane at the origin.
      for(let j=-5;j<=5;j++) stroke(waves(j*19,3),'#bc814c',.85);
      for(let j=-4;j<=4;j++) {
        const y=j*38;
        const d=`M-51 -3 Q-17 ${y*.14-3} 33 ${y*.5-3} T122 ${y}`;
        stroke(d,'#8e5144',9);stroke(d,'#ffc397',5);stroke(d,'#935555',3);
      }
      oval(-68,-7,42,102,'#8e5144',-.08);
      oval(-68,-7,38,95,'#db876c',-.08);
      nucleus(-69,-12,21,54,-.06);
      for(let i=0;i<32;i++) disc(-47+9*rand(),(rand()-.5)*118,1.5,ink);
      break;
    case 'fat':
      base('#a95244');
      for(let j=-7;j<=7;j++) for(let i=-6;i<=6;i++) {
        const x=i*18+9*(j%2)+rand()-.5,y=j*15.6+rand()-.5,r=8.2+rand();
        disc(x,y,r+1,'#b36042');disc(x,y,r,'#ffeeae');disc(x,y,r-1.25,'#ffc35c');
        oval(x-2,y-3,3.8,1.6,'#ffe592',-.25);
        oval(x,y+r-1,2.7,.78,plum);
      }
      break;
    case 'droplet':
      base('#ffcc62');
      // Only part of a single lipid droplet fits in this field.
      for(let i=0;i<350;i++) {
        const x=rand()*200-100,y=rand()*200-100;
        oval(x,y,2.9,.63,'#e7953c7c',rand()*tau);
      }
      stroke('M49 -108 Q122 -8 50 108','#9f5139',9);
      stroke('M48 -108 Q121 -8 49 108',cream,5);
      break;
    case 'compact':
      base('#d69562');
      // An osteon spans about 5 drawing units here.
      for(let j=-24;j<=24;j++) for(let i=-21;i<=21;i++) {
        const x=(i+.5*(j%2))*5.25+1.6+rand()*.45,y=j*4.62+rand()*.55;
        if(x*x+y*y>10609) continue;
        disc(x,y,1.95+.56*rand(),i%3?'#f4cd8a':'#ffe6b1');disc(x,y,.76,'#92384a');
      }
      break;
    case 'cartilage':
      base('#f1d89e');
      for(let j=-4;j<=4;j++) for(let i=-3;i<=3;i++) {
        const x=i*34+rand()*17,y=j*26;
        oval(x,y,14,10,'#c67556',rand());
      }
      stroke(waves(18,9),'#5c5962',7);
      shape('M-120 18 q30 9 60 0 t60 0 t60 0 t60 0 V-49 H-120Z','#93c4b8','#4b7575',1);
      for(let i=-5;i<=5;i++) {
        stroke(`M${i*23} 16 q0 -48 25 -48`,'#ddf0c6',1.3);
        for(let j=-1;j<=1;j++) oval(i*23+6+rand()*4,-13+j*16,2,3.8,'#446875',j*.38);
      }
      c.fillStyle='#336376';c.fillRect(-104,-111,208,64);
      for(let i=-3;i<=0;i++) stroke(waves(-46+i*3,3),'#d0ecdb',1.35);
      break;
    case 'matrix':
      base('#84b7b1');
      for(let i=0;i<70;i++) {
        c.save();c.rotate(i*2.39);stroke(waves(rand()*192-96,35),i%2?'#afd9c5':'#598d8e',.76);c.restore();
      }
      for(const [x,y,a] of [[-57,-32,-.4],[36,-61,.79],[48,36,-.33],[-42,60,-.41]]) {
        oval(x,y,25,15,'#426375',a);oval(x,y,22,12,'#c9e6c6',a);
        for(const sign of [-1,1]) nucleus(x+10*sign*Math.cos(a),y+10*sign*Math.sin(a),6,7);
      }
      stroke(waves(0,8),cream,1.2);
      break;
    case 'striated':
      base('#f7bb8e');
      for(let j=-2;j<=2;j++) {
        const y=41*j;
        c.fillStyle=j%2?'#de685e':'#c94d4d';c.fillRect(-105,y-19,210,38);
        // Long, multinucleate fibres. A small gap separates neighbours.
        for(let i=-54;i<=54;i++) {
          const x=i*2.2/1.15+.55/1.15;
          c.fillStyle='#ffd2a75c';c.fillRect(x+.8/1.15,y-19,.6/1.15,38);
          c.fillStyle='#773240';c.fillRect(x+1.06/1.15,y-19,.08/1.15,38);
        }
        for(let i=-18;i<19;i+=2) line(-105,y+i,105,y+i,'#f9d1a153',.36);
        for(let i=-1;i<=1;i++) nucleus(i*78+26*Math.sin(j+i*53),y+15*(i%2?1:-1),7,2.7);
      }
      break;
    case 'fascicle':
      base('#f2c48f');
      for(let j=-3;j<=3;j++) {
        const y=j*39;
        stroke(waves(y,7),'#942f42',36);
        for(let i=-6;i<=6;i++) {
          const d=waves(y+2.55*i,7);
          stroke(d,['#bd4148','#eb7960','#cc5550'][Math.floor(rand()*3)],2.3);
          stroke(d,'#ffc78677',.6);
        }
        stroke(waves(y+19,7),'#fff0bd',1.25);
      }
      break;
    case 'motor':
      base('#fadeab');
      stroke('M-120 85 Q-65 76 -48 30',wine,37);
      stroke('M-120 85 Q-65 76 -48 30','#e37562',28);
      for(const [x,y,r] of [[-37,27,43],[-42,-28,36],[6,-41,37],[44,-22,35],[35,26,40],[-8,51,26]]) {
        disc(x,y,r+2,wine);disc(x,y,r,'#c55153');disc(x-3,y-6,r*.73,'#ee8667');
        oval(x-8,y-11,r*.34,r*.19,'#ffb37d',-.35);
      }
      oval(0,0,23,13,ink,-.43);
      for(let i=0;i<3;i++) disc(i*6-13,6-i*2.4,3.4,'#ffb628');
      oval(8,-4,9,5,'#81d1cb',-.4);
      break;
    case 'artery':
      base('#f4bf91');
      disc(-56,0,79,'#924540');disc(-56,0,75,'#df8a64');
      for(let i=0;i<10;i++) disc(-56,0,65-1.8*i,i%2?'#c95450':'#a73b46');
      for(let j=0;j<20;j++) {
        const a=tau*rand(),r=50+rand()*12;
        oval(-56+r*Math.cos(a),r*Math.sin(a),5,1.25,plum,a+Math.PI/2);
      }
      disc(-56,0,46,cream);disc(-56,0,43,'#7f2138');
      break;
    case 'vein':
      base('#eab38c');
      for(const side of [-1,1]) {
        const x=side*67;
        line(x,-110,x,110,ink,23);line(x,-110,x,110,'#ba685f',18);
        line(x-6*side,-110,x-6*side,110,cream,4);
      }
      c.fillStyle='#5e3857';c.fillRect(-59,-105,118,210);
      for(const side of [-1,1]) {
        c.save();c.scale(side,1);
        const tip=side>0?-7:7;
        shape(`M58 62 Q38 53 24 31 Q${5+tip} 1 ${tip} -49 Q${19+tip} 7 39 15 Q50 21 58 22Z`,'#ffc98e',ink,2);
        stroke(`M55 48 Q${18+tip} 28 ${6+tip} -19`,cream,2.4);
        c.restore();
      }
      break;
    case 'ureter':
      base('#d77e60');
      for(let j=0;j<7;j++) for(let i=0;i<20;i++) {
        const a=tau*(i+j*.5)/20,r=53+j*8;
        oval(-70+r*Math.cos(a),r*Math.sin(a),14,3.6,j%2?'#b74646':'#e56354',a+Math.PI/2);
      }
      disc(-70,0,48,'#ffcb8d');
      c.beginPath();
      for(let i=0;i<16;i++) {
        const r=i%2?11:38;
        c.lineTo(-70+r*Math.cos(tau*i/16),r*Math.sin(tau*i/16));
      }
      c.closePath();c.strokeStyle=wine;c.lineWidth=6;c.stroke();c.fillStyle=cream;c.fill();
      break;
    case 'white':
      base('#f8c580');
      oval(2,2,89,85,plum);oval(2,2,85,81,'#ada8cf');
      for(let i=0;i<60;i++) disc(rand()*140-70,rand()*106-53,rand()*2,'#745688');
      oval(-5,-6,72,66,'#55375e');oval(-5,-6,67,61,'#78517f');
      for(let i=0;i<60;i++) {
        const a=rand()*tau;
        disc(-5+57*Math.cos(a),-6+51*Math.sin(a),rand()*6+2,'#542c56');
      }
      break;
    case 'nucleus':
      base('#805586');
      for(let i=0;i<49;i++) {
        c.save();c.rotate(i*.68);
        stroke(waves((i%13)*15-90,44),i%2?'#a8789a':'#5f3868',3);c.restore();
      }
      for(let i=-4;i<=4;i++) {
        const x=i*21,y=12*Math.sin(i);
        disc(x,y,12,'#563362');disc(x,y,9.5,'#d19bb1');disc(x-1,y-2,7,'#8f5c99');
      }
      break;
    case 'helix':
      base('#49345c');
      // A strand of nucleosomes, with a linker crossing the centre.
      for(const s of [-1,1]) for(let i=0;i<4;i++) {
        const x=s*(23+24*i),y=i%2?17:-6;
        line(x,y,x-s*24,i%2?-6:17,'#7acabc',3);
        disc(x,y,11,'#443152');disc(x,y,9,'#d07aa1');
        for(const dy of [-3,3]) oval(x,y+dy,10,1.9,'#ffe194',-.31);
      }
      for(let i=-14;i<=14;i++) {
        const y=1.8*Math.sin(i);
        line(i,y,i+1,1.8*Math.sin(i+1),'#79cece',1.4);
        line(i,-y,i+1,-1.8*Math.sin(i+1),cream,1.4);
      }
      break;
    case 'platelet':
      base('#edb37c');
      oval(0,0,94,83,'#71374d',-.44);oval(0,0,90,79,'#be8394',-.44);
      oval(0,0,82,71,'#dda8a3',-.44);oval(0,0,76,65,'#bf8190',-.44);
      for(let i=0;i<48;i++) {
        const a=rand()*tau,r=17+44*rand(),x=r*Math.cos(a),y=r*Math.sin(a);
        disc(x,y,5.3,plum);disc(x-1,y-1,3.1,i%3?'#91619b':'#f8ce96');
      }
      break;
    default:return false;
  }
  return true;
}
