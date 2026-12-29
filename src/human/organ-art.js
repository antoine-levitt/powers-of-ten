// The section radius is 100 drawing units. Register the same contours
// with the picker as we use for the cut surfaces.
function organArt(art,g) {
  const {c,base,disc,oval,stroke,shape,line,rand,zone,boundary}=g;
  const tau=Math.PI*2;
  if(art==='tooth') {
    base('#7c3746');zone('water',0,0,150);
    const enamel='M-47 -110 Q-73 -55 -56 6 Q-55 12 -46 12 L49 12 Q60 11 60 0 Q68 -65 46 -110Z';
    const dentine='M-42 -110 Q-63 -56 -44 -7 Q-9 -4 46 -8 Q59 -51 40 -110Z';
    const pulp='M-14 -110 Q-15 -61 -28 -34 Q-4 -46 26 -35 Q13 -73 13 -110Z';
    shape(enamel,'#fff5ce','#e6c594',2);boundary('apatite',enamel);
    for(let i=-25;i<=25;i++) line(i*1.78,-8,i*2.1,10,i%3?'#d4c393':'#fffcef',.8);
    shape(dentine,'#eaa760','#ce874b',2);boundary('bone',dentine);
    for(let i=0;i<34;i++) for(const s of [-1,1]) {
      const t=i/33;
      stroke(`M${s*(25-12*t)} ${-36-72*t} q${s*15} 0 ${s*26} ${14-15*t}`,'#f8cb81',.8);
    }
    shape(pulp,'#c45b59','#8e4046',1.5);boundary('cells',pulp);
    for(const s of [-1,1]) {
      const col=s<0?'#943341':'#485a78';
      stroke(`M${s*5} -108 L${s*4} -70 L${s*16} -43`,col,4);
      g.segment('blood',s*5,-108,s*4,-70,4);
      g.segment('blood',s*4,-70,s*16,-43,4);
    }
  } else if(art==='enamelRods') {
    base('#a18358');
    for(let j=-9;j<=9;j++) for(let i=-7;i<=7;i++) {
      const x=16*i+8*(j&1),y=13*j;
      c.save();c.translate(x,y);
      shape('M-3 5 C-14 -10 14 -10 3 5 L4 11 Q0 9 -4 11Z','#f1cd8d','#bb925d',.8);
      oval(-1,-1,4,3.8,'#ffecb3');
      for(let n=0;n<12;n++) disc(rand()*6-3,rand()*8-4,.55,'#ac875b');
      c.restore();
    }
  } else if(art==='crystallites') {
    base('#416d7b');
    for(let i=-8;i<=8;i++) {
      const x=i*14;
      shape(`M${x-6} -110 l12 4 v210 l-12 -4Z`,i%2?'#80c6c1':'#9ed6c4');
      line(x-4,-105,x-4,105,'#d7f0cc',1.7);
      for(let j=-16;j<=16;j++) line(x-1,j*7,x+4,j*7+2,'#549ea4',1);
    }
  } else if(art==='follicles' || art==='follicle') {
    base('#b76970');zone('cells',0,0,150);
    const single=art==='follicle';
    for(let j=single?0:-3;j<=(single?0:3);j++) for(let i=single?0:-3;i<=(single?0:3);i++) {
      const x=49*i+(j&1)*24.5,y=43*j,r=single?95:i||j?18+6*rand():22;
      const n=Math.round(2*tau*r/(single?17:4));
      disc(x,y,r,'#6c364d');zone('water',x,y,r);
      for(let k=0;k<n;k++) {
        const a=tau*k/n,u=x+.88*r*Math.cos(a),v=y+.88*r*Math.sin(a);
        oval(u,v,.107*r,3.1*r/n,k%2?'#e59288':'#f3b49b',a);
        disc(u,v,.058*r,'#653856');zone('dna',u,v,.058*r);
      }
      disc(x,y,.79*r,'#f0ab90');zone('T44',x,y,.79*r);
      for(let k=0;k<65;k++) {
        const a=tau*rand(),d=.74*r*Math.sqrt(rand());
        disc(x+d*Math.cos(a),y+d*Math.sin(a),.018*r,k%2?'#ffdab3':'#d7837f');
      }
    }
  } else if(art==='bile') {
    base('#9c424c');zone('smooth',0,0,150);
    for(const [r,col,key] of [[94,'#e99168','cells'],[85,'#f6c486','cells'],[81,'#7f963c','CLR']]) {
      let d='';
      for(let i=0;i<=320;i++) {
        const a=tau*i/320,u=r-(100-r)*(.7+.3*Math.cos(5*a))*Math.pow(Math.cos(11*a),6);
        d+=(i?'L':'M')+u*Math.cos(a)+' '+u*Math.sin(a);
      }
      shape(d+'Z',col);boundary(key,d+'Z');
    }
    for(let i=0;i<240;i++) {
      const a=tau*rand(),r=62*Math.sqrt(rand());
      disc(r*Math.cos(a),r*Math.sin(a),.35+rand(),i%2?'#9aac46':'#d7d872');
    }
  } else if(art==='spleen') {
    base('#91354c');
    for(let i=0;i<1600;i++) oval(rand()*202-101,rand()*202-101,1+rand()*2,1.3,i%3?'#c55757':'#742843',rand()*tau);
    for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) {
      const x=43*i+(j&1)*20,y=36*j,r=i||j?7+rand()*7:10;
      disc(x,y,r,'#cc8da1');zone('cells',x,y,r);
      for(let k=0;k<80;k++) {
        const a=tau*rand(),d=r*Math.sqrt(rand());
        disc(x+d*Math.cos(a),y+d*Math.sin(a),.75,k%2?'#74416b':'#9b5279');
      }
    }
  } else if(art==='lymphoid') {
    base('#edb0b0');
    for(let i=0;i<3300;i++) {
      const x=rand()*204-102,y=rand()*204-102;
      disc(x,y,1.96,'#dc9dab');zone('water',x,y,1.96);
      disc(x,y,1.48,i%2?'#663c6a':'#905280');zone('dna',x,y,1.48);
    }
    disc(53,-26,19,'#9b4458');zone('smooth',53,-26,19);
    disc(53,-26,13,'#ec7665');zone('blood',53,-26,13);
    for(let i=0;i<16;i++) disc(53+16*Math.cos(tau*i/16),-26+16*Math.sin(tau*i/16),1.6,'#62334f');
    disc(0,0,2.4,'#ecc6bd');zone('water',0,0,2.4);
    disc(0,0,1.85,'#613561');zone('dna',0,0,1.85);
  } else return false;
  return true;
}
