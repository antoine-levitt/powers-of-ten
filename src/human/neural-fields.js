// Grey matter in a 160 µm square. Axons and dendrites can cross the
// edges. Repeat each mark before drawing the next to preserve occlusion.
const neuralField=(()=>{
  const period=160;
  let marks;
  function build() {
    const rand=sampleRandom(119),cells=[],field=[];
    function oval(key,col,x,y,a,b,angle=0,rect=false) {
      field.push({key,col,x,y,a,b,angle,rect,r:Math.hypot(a,b)});
    }
    // A dark line along a branch represents its microtubules. The
    // wider trunks also have a visible rim and a strip of cytoplasm.
    function branch(x,y,t,d,r,n) {
      const dx=d*Math.cos(t),dy=d*Math.sin(t),u=x+dx,v=y+dy;
      const strip=(key,col,b)=>oval(key,col,x+dx/2,y+dy/2,d/2+b*.4,b,t,true);
      if(r>.52) {
        strip('lipid','#813f59',r);
        strip('water','#ed936f',r*.79);
      }
      strip('tubulin',r>.52?'#873d54':'#774057',Math.min(r,.32));
      if(n) for(const s of [-1,1])
        branch(u,v,t+s*(.19+.57*rand()),d*(.58+rand()*.28),r*.57,n-1);
      else oval('lipid','#a55660',u,v,.56,.4,t);
    }
    // Smaller profiles between the large neurons include glial nuclei.
    for(let i=0;i<380;i++)
      oval('water',i%2?'#e4ad85':'#ffe6b0',period*rand(),period*rand(),.8+rand()*2,.56,rand()*Math.PI);
    for(let j=0;j<4;j++) for(let i=0;i<4;i++) {
      const x=40*i+10+20*rand()+20*(j%2),y=40*j+10+20*rand();
      const t=rand()*.65-.32,r=6+rand()*2;
      cells.push({x,y,r,t});
      oval('water','#80af98',x+20,y,4.7,5.7,t);
      oval('dna','#385667',x+20,y,3.3,4.1,t);
      oval('dna','#62838c',x+19.7,y-.6,2.2,2.8,t);
    }
    for(const {x,y,t} of cells) {
      branch(x,y,t-Math.PI/2,15+8*rand(),1.7,3);
      branch(x,y,Math.PI/2-t,17,.47,1);
      for(const a of [-2.7,-.51,.59,2.48]) branch(x,y,t+a,9+6*rand(),1.1,2);
    }
    for(const {x,y,t,r} of cells) {
      oval('lipid','#713d57',x,y,r,r*1.23,t);
      oval('water','#e58870',x,y,r-.56,r*1.23-.56,t);
      for(let j=0;j<8;j++) {
        const a=j*Math.PI/4+t;
        oval('water','#ffbe82',x+r*.71*Math.cos(a),y+r*.88*Math.sin(a),1,.41,a+1.57);
      }
      oval('dna','#533354',x,y,r*.54,r*.64,t);
      oval('dna','#a05a77',x,y-.35,r*.45,r*.51,t);
      oval('dna','#472e4a',x+.6,y-.8,1.15,1.15);
    }
    return field;
  }
  function visit(x,y,w,h,add) {
    add('water','#f7cf98');
    for(const p of marks??=build()) {
      const u=p.x-x,v=p.y-y;
      const i=Math.round(-u/period),j=Math.round(-v/period);
      if(Math.abs(u+i*period)>w+p.r || Math.abs(v+j*period)>h+p.r) continue;
      for(let a=Math.ceil((-w-p.r-u)/period);a<=(w+p.r-u)/period;a++)
        for(let b=Math.ceil((-h-p.r-v)/period);b<=(h+p.r-v)/period;b++)
          add(p.key,p.col,u+a*period,v+b*period,p.a,p.b,p.rect,p.angle);
    }
  }
  return {width:period,height:period,visit};
})();
