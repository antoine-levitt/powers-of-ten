// Fixed anterior projection in mm. The cutaway opens on either side
// of a strip of outer wall that carries the coronary artery.
function heartPlate() {
  const shape=d=>new Path2D(d);
  const wall=shape('M-38 -55 C-69 -60 -76 -27 -56 -3 C-43 16 -21 38 28 55 Q60 68 54 37 C52 -1 30 -42 9 -53 Q-8 -64 -38 -55Z');
  const join={x:1,y:1},coronary=new Path2D();
  coronary.moveTo(-11,-48);
  coronary.bezierCurveTo(-22,-30,1,-13,join.x,join.y);
  coronary.bezierCurveTo(1,24,27,28,33,48);
  const branches=shape('M-10 -27 Q-43 -24 -55 -6 M1 1 Q-22 4 -26 12 M5 14 Q14 6 31 9 M-11 -47 Q8 -29 31 -27');
  const blue=['#302f54','#304f78','#689fbc','#9fd2ce'];
  const red=['#6c1f3a','#9f263c','#da4a42','#ff9973'];
  // Each pair of branches joins a lung on its own side of the chest.
  // The return from the right lung passes behind the heart.
  const behind=[
    ['pulmonaryVein',red,shape('M-91 -20 Q-108 -10 -140 -16 Q-111 -18 -99 -25 Q-114 -35 -136 -32 Q-113 -41 -93 -28Z M52 -22 Q69 -34 86 -30 Q69 -27 63 -19 Q79 -14 89 6 Q72 -10 54 -14Z')],
    ['pulmonaryArtery',blue,shape('M-89 -47 Q-105 -41 -128 -47 Q-115 -47 -104 -52 Q-111 -70 -131 -81 Q-107 -76 -94 -55Z M51 -45 Q54 -67 40 -88 Q58 -71 60 -52 Q69 -61 91 -62 Q69 -55 59 -40Z')],
    ['pulmonaryVein',red,shape('M-100 -23 Q-79 -44 -4 -39 L19 -38 L16 -26 Q-64 -33 -94 -15Z M9 -41 Q33 -39 62 -22 L57 -13 Q35 -27 13 -26Z')],
    ['venaCava',blue,shape('M-61 -93 Q-51 -97 -43 -93 L-43 -36 L-58 -33Z M-62 30 Q-63 2 -53 -28 L-41 -25 Q-50 -1 -46 30Z')],
    ['aorta',red,shape('M-11 -39 L-12 -69 C-13 -103 32 -105 37 -73 L38 -49 L22 -49 L20 -73 C19 -86 4 -85 4 -69 L5 -39Z')],
    ['aorta',red,shape('M-8 -86 L-15 -104 L-8 -107 L0 -90Z M5 -90 L4 -111 L11 -111 L13 -92Z M18 -91 L23 -106 L30 -103 L26 -84Z')],
    ['pulmonaryArtery',blue,shape('M-29 -34 Q-29 -53 -39 -57 Q-71 -61 -96 -42 L-102 -53 Q-63 -80 -24 -69 Q17 -79 62 -49 L56 -39 Q28 -60 -7 -57 Q-17 -56 -16 -34Z')]
  ];
  // The inlet and outlet of each ventricle are separated by a leaflet.
  // The left ventricle retains the thicker muscle wall towards the apex.
  const inside=[
    ['rightAtrium',blue,shape('M-56 -54 L-43 -54 L-43 -49 Q-31 -47 -32 -35 Q-35 -22 -30 -17 L-46 -11 Q-50 -15 -54 -14 L-56 -10 L-61 -19 Q-67 -38 -56 -46Z')],
    ['rightVentricle',blue,shape('M-46 -12 L-30 -18 Q-24 -8 -22 -24 L-27 -43 L-17 -46 Q-18 -26 -8 -8 Q-1 0 -3 13 Q-1 24 9 37 Q-26 24 -43 1 Q-49 -7 -46 -12Z')],
    ['leftAtrium',red,shape('M4 -44 Q13 -49 22 -39 L29 -36 L34 -28 L27 -26 Q22 -19 25 -15 L11 -12 Q2 -24 4 -44Z')],
    ['leftVentricle',red,shape('M-6 -51 L2 -51 Q1 -30 11 -12 L25 -16 C40 -2 41 18 42 39 Q39 48 32 40 C19 23 11 22 9 2 Q7 -11 -4 -27Z')]
  ];
  // Open the ends where vessels and chambers meet. In this projection
  // the pulmonary trunk crosses in front of the ascending aorta.
  const necks=[
    ['venaCava',blue,shape('M-56 -60 L-44 -58 L-44 -42 L-56 -42Z M-56 -22 L-47 -19 L-51 -3 L-59 -4Z')],
    ['pulmonaryArtery',blue,shape('M-28 -60 L-17 -59 L-18 -37 L-25 -37Z')],
    ['aorta',red,shape('M-8 -56 L2 -56 L1 -40 L-6 -40Z')],
    ['pulmonaryVein',red,shape('M16 -36 L38 -32 L38 -25 L17 -27Z')],
    ['rightVentricle',blue,shape('M-45 -16 L-33 -20 L-29 -14 L-41 -9Z')],
    ['leftVentricle',red,shape('M11 -16 L23 -19 L26 -13 L13 -9Z')]
  ];
  const leaves=[
    ['tricuspid','M-47 -13 Q-45 -8 -39 -7 Q-44 -11 -44 -15Z M-31 -18 Q-29 -14 -31 -9 L-34 -17Z'],
    ['mitral','M10 -12 Q15 -8 16 -3 Q11 -5 8 -13Z M25 -17 Q21 -12 23 -6 Q25 -12 28 -15Z'],
    ['pulmonaryValve','M-27 -43 Q-23 -43 -24 -48 L-27 -47Z M-17 -45 Q-21 -43 -21 -50 L-17 -50Z'],
    ['aorticValve','M-8 -48 Q-4 -46 -4 -53 L-8 -55Z M2 -48 Q-1 -46 -1 -53 L3 -54Z']
  ].map(([key,d])=>[key,null,shape(d)]);
  const openings=[...necks,...leaves];
  const probe=sectionProbe(),coronaryWidth=2.8,rimWidth=2.2;
  // Diagram outlines recede before tissue becomes visible. They have
  // no physical thickness at cellular scales.
  const outline=span=>refinement(span,.002,.012);
  const open=span=>1-refinement(span,.254,.347);
  // Walk the painted layers from front to back. A disc crossing a
  // boundary needs the composited view (null). A miss (undefined)
  // lets the caller continue behind the heart into the lung.
  function at(x,y,span,r=0) {
    y+=450;
    const muscle=probe(wall,x,y,r);
    if(muscle===0) return null;
    if(muscle>0) {
      // Chromium can miss the shared endpoint of two cubics. Their
      // round join contains this disc at every magnification.
      if(Math.hypot(x-join.x,y-join.y)+r<coronaryWidth/2) return 'coronary';
      const artery=probe(coronary,x,y,r,coronaryWidth);
      if(artery>=0) return artery?'coronary':null;
    }
    if(open(span)>=.5) {
      for(let i=openings.length-1;i>=0;i--) {
        const [key,,path]=openings[i],hit=probe(path,x,y,r);
        if(hit>=0) return hit?key:null;
      }
    }
    if(muscle>0 && open(span)<.5) return 'heart';
    const layers=muscle>0?inside:behind;
    for(let i=layers.length-1;i>=0;i--) {
      const [key,,path]=layers[i],hit=probe(path,x,y,r);
      if(hit>=0) return hit?key:null;
      if(muscle<0 && outline(span)>=.5 && probe(path,x,y,r,rimWidth)>=0) return r?null:key;
    }
    if(muscle>0) return 'myocardium';
  }
  const arrows=[
    [-51,-85,90],[-54,12,-86],[-38,-18,68],[-22,-31,-98],
    [-67,-62,165],[31,-60,19],[-77,-29,-17],[45,-25,200],
    [18,-15,75],[-2,-33,-96],[10,-90,-7]
  ];
  const marker=shape('M-5 -.92 L.7 -.92 L.1 -3.2 L5 0 L.1 3.2 L.7 .92 L-5 .92Z');
  // At tissue scale reject entire layers in millimetres, before Canvas
  // clips them. A disc around the viewport includes its corners.
  const coverage=(path,{x,y,r},extra=0)=>probe(path,x,y+450,r+extra);
  function paint(c,span,detail,view) {
    c.save();c.translate(0,-450);
    c.lineJoin=c.lineCap='round';
    const ink=outline(span);
    function line(path,tint,width) {
      if(!ink) return;
      const alpha=c.globalAlpha;
      c.globalAlpha=alpha*ink;c.lineWidth=width;c.strokeStyle=tint;c.stroke(path);
      c.globalAlpha=alpha;
    }
    const fill=(path,tint)=>{c.fillStyle=tint;c.fill(path);};
    const alpha=open(span);
    function cavity([key,col,path],rim=true) {
      if(view && coverage(path,view,1.2)<0) return;
      const g=c.createLinearGradient(-18,-45,10,37);
      g.addColorStop(0,col[1]);g.addColorStop(.58,col[2]);g.addColorStop(1,col[1]);
      if(rim) line(path,col[0],rimWidth);
      fill(path,g);
      if(detail) {
        c.save();c.clip(path);detail(key);c.restore();
      }
    }
    if(!view || !view.inside) for(const entry of behind) cavity(entry);
    const shade=c.createRadialGradient(-19,-24,0,-13,-10,86);
    shade.addColorStop(0,'#e66758');shade.addColorStop(.67,'#b23343');shade.addColorStop(1,'#701d37');
    line(wall,'#642139',4);fill(wall,shade);
    c.save();c.clip(wall);
    for(let i=0;i<17;i++) {
      const y=-52+7*i;
      line(shape('M-66 '+y+'q42 -25 131 0'),'#62193431',1.8);
    }
    if(alpha) {
      // The exposed muscle is a much lighter cut surface than the
      // intact heart. Keep its relief distinct from the blood inside.
      c.save();c.globalAlpha*=alpha;
      const cut=c.createLinearGradient(-18,-45,10,37);
      cut.addColorStop(0,'#ef8c63');cut.addColorStop(.63,'#ffb37e');cut.addColorStop(1,'#da6150');
      fill(wall,cut);
      for(let y=-70;y<85;y+=3.8) line(shape('M-69 '+y+'q53 -22 130 21'),'#8b2a426b',.85);
      line(wall,'#8e3739',2.4);
      c.restore();
    }
    if(detail && (!view || coverage(wall,view)>=0)) detail('myocardium');
    if(alpha) {
      c.save();c.globalAlpha*=alpha;
      for(const entry of inside) {
        line(entry[2],'#ffe4a9',5.3);
        cavity(entry);
      }
      c.restore();
    }
    if(alpha<1) {
      c.save();c.globalAlpha*=1-alpha;
      const vein=shape('M-17 -53 Q-31 -32 -6 0 Q-3 15 23 43 M-7 -2 Q13 -3 26 -18 M-3 12 Q-24 0 -43 4');
      line(vein,'#641e3a',3.3);line(vein,'#86709a',2.1);
      line(branches,'#681b32',4);line(branches,'#f6ba83',3.3);line(branches,'#cd4740',2);
      c.restore();
    }
    c.restore();
    if(alpha) {
      c.save();c.globalAlpha*=alpha;
      for(const entry of necks) cavity(entry,false);
      for(const [,,path] of leaves) {
        line(path,'#562639',1.2);fill(path,'#ffecbb');
      }
      c.restore();
    }
    c.save();c.clip(wall);
    line(coronary,'#6e1730',6);line(coronary,'#ffba80',4.1);
    c.lineWidth=coronaryWidth;c.strokeStyle='#cc3c34';c.stroke(coronary);
    if(detail && (!view || probe(coronary,view.x,view.y+450,view.r,coronaryWidth)>=0)) detail('coronary',coronary,coronaryWidth);
    c.restore();
    // Direction symbols describe a full cardiac cycle. They disappear
    // before microscopic blood resolves, and never intercept a tap.
    c.globalAlpha*=alpha*refinement(span,.033,.072);
    if(c.globalAlpha) for(const [x,y,a] of arrows) {
      c.save();c.translate(x,y);c.rotate(a*Math.PI/180);
      line(marker,'#43173094',1.15);fill(marker,'#fff5cf');c.restore();
    }
    c.restore();
  }
  return {at,paint,covers:view=>coverage(wall,view)>0};
}
