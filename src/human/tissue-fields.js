// Coordinates and half-extents are in µm. visit emits materials from
// back to front, relative to the centre of the requested rectangle.
// A point query is the same traversal with zero width and height.
const tissueFields=(()=>{
  const fields={cortex:neuralField};
  function grid(kind,draw,dx,dy=dx*.875) {
    fields[kind]={
      width:8*dx,height:8*dy,
      visit(x,y,w,h,add) {draw(kind,dx,dy,x,y,w,h,add);}
    };
  }
  function uniform(material,colour) {
    fields[material]={visit(x,y,w,h,add) {add(material,colour);}};
  }
  function fibres(k,pitch,step,x,y,w,h,add) {
    const mineral=k==='bone';
    add('collagen','#ad6454');
    for(let j=Math.floor((y-h)/step);j<=(y+h)/step;j++) {
      const v=j*step-y;
      add('collagen',j&1?'#e79c6d':'#f6c887',0,v+step*.48,w+.01,step*.41,true);
      if(!mineral) continue;
      const shift=(j&1)*.025;
      for(let i=Math.floor((x-w-shift)/pitch);i<=(x+w-shift)/pitch;i++) {
        const u=i*pitch+shift-x;
        for(let l=0;l<3;l++) add('apatite',l===1?'#609f9d':'#99ceba',u+.025,v+.016+l*.023,.023,.008,true);
      }
    }
  }
  function profiles(k,sx,sy,x,y,w,h,add) {
    const nerve=k==='nerve',duct=k==='duct';
    add('water',nerve?'#bfdac4':duct?'#b9666c':'#8c454f');
    for(let j=Math.ceil((y-h)/sy-.6);j<=(y+h)/sy+.6;j++) {
      const shift=(j&1)*.5;
      for(let i=Math.ceil((x-w)/sx-shift-.5);i<=(x+w)/sx-shift+.5;i++) {
        const seed=terrain.hash(i&7,j&7),u=(i+shift)*sx-x,v=j*sy-y;
        const a=sx*(.4+(seed&15)*.004),b=sy*(.41+((seed>>4)&15)*.004);
        const oval=(key,col,r)=>add(key,col,u,v,a*r,b*r);
        oval('lipid',nerve?'#23465c':'#833e54',1);
        if(nerve) {
          oval('lipid','#438c89',.92);oval('lipid','#98c6ab',.79);
          oval('lipid','#345061',.68);oval('water','#ffdfa0',.59);
          add('tubulin','#dda450',u-a*.12,v,.19*a,.2*b);
        } else if(duct) {
          oval('water','#eead86',.96);
          for(let n=0;n<12;n++) {
            const t=n*Math.PI/6;
            add('dna','#894864',u+a*.74*Math.cos(t),v+b*.74*Math.sin(t),a*.106,b*.13);
          }
          oval('lipid','#a76457',.53);oval('water','#ffedc4',.48);
        } else {
          oval('actin','#de6a62',.952);
          const cx=u+a*((seed>>9&15)-7)*.036;
          add('dna','#643757',cx,v,a*.19,b*.44);
          add('dna','#a45a77',cx,v-b*.035,a*.16,b*.35);
          add('dna','#522f4e',cx+a*.075,v-b*.1,a*.083,b*.13);
        }
      }
    }
  }

  grid('redPulp',glandShapes,80);
  grid('follicles',glandShapes,186);
  grid('hepatic',glandShapes,24);
  grid('acini',glandShapes,74.8);
  grid('gut',glandShapes,32);
  grid('gastric',glandShapes,72);
  grid('crypt',glandShapes,64);
  grid('nerve',profiles,9);
  grid('duct',profiles,46);
  grid('smooth',profiles,66,7);
  grid('bone',fibres,.056,.085);
  grid('fibres',fibres,1.6,1.6);
  uniform('CLR','#9fa548');
  uniform('apatite','#5c969f');
  uniform('URE','#edb851');
  uniform('water','#76adae');
  return fields;
})();

// Rotate only the containment test. Blood uses the displacement from
// the channel centre in the original axes, as it does when painted.
function tissueAt(field,x,y) {
  let hit;
  field.visit(x,y,0,0,(material,colour,u,v,a,b,rect,t)=>{
    if(u!==undefined) {
      const cs=t?Math.cos(t):1,sn=t?Math.sin(t):0;
      const dx=u*cs+v*sn,dy=v*cs-u*sn;
      if(rect ? Math.abs(dx)>a || Math.abs(dy)>b : (dx/a)**2+(dy/b)**2>1) return;
    }
    hit={material,u,v};
  });
  return hit;
}
