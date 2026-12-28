// Fixed overhead view, in millimetres. Body, clothing and hands are
// layered paths. The topmost filled path also owns the point under it.
// Pose, clothing and features vary independently of the regional map.
// Keep the upward-facing hand and chest in the same local coordinates.
const skinTones=[
  {skin:'#734331',shade:'#432625',light:'#955d44',palm:'#bc805f',ridge:'#d89972'},
  {skin:'#e7ae89',shade:'#aa654b',light:'#fac7a3',palm:'#f8bc99',ridge:'#ffdbb3'},
  {skin:'#96573a',shade:'#5e3229',light:'#bc7950',palm:'#cd8a61',ridge:'#eca77b'},
  {skin:'#be744f',shade:'#854432',light:'#dd9568',palm:'#dd9568',ridge:'#f4b184'}
];
function figureId(site) {
  const code=site?.code??0;
  return ((code>>>5)^(code>>>15)^15)&15;
}
function restingFigure(id=0,child=false) {
  const woman=!!(id&1),pose=(id>>1)%4,longHair=woman?pose!==3:pose===2;
  const sleeves=[['#d98927','#ad551f','#f0ac40'],['#357c80','#1c505c','#67b4a1'],
    ['#b74647','#7b293e','#e77955'],['#705279','#483657','#9f80a0']];
  const layers=[];
  let topic='grass';
  function shape(d,fill,stroke,width=1) {
    // Move each trouser leg at knee and ankle. Coordinates of the
    // seams and the cuffs follow the same bend as the silhouette.
    if(topic==='denim' && pose) d=d.replace(/(-?\d+) (-?\d+)/g,(_,x,y)=>
      (+x+shift(+x,+y))+' '+y);
    const path=typeof d==='string'?new Path2D(d):d;
    layers.push({path,fill,stroke,width,topic});
    return path;
  }
  function oval(x,y,a,b,fill,angle=0) {
    const path=new Path2D();
    path.ellipse(x,y,a,b,angle,0,Math.PI*2);
    return shape(path,fill);
  }
  const pen=(d,color,width)=>shape(d,null,color,width);
  const lawn=new Path2D();
  lawn.rect(-1050,-1410,2100,2820);
  shape(lawn,'#82994a');
  topic='blanket';
  const blanket=new Path2D();blanket.rect(-650,-1060,1300,2120);
  shape(blanket,'#eee0bc');
  for(const s of [-1,1]) {
    const edge=s*605;
    pen('M'+edge+' -1060v2120','#248182',45);
    pen('M'+(edge-44*s)+' -1060v2120','#bd5738',9);
    pen('M'+(edge-61*s)+' -1060v2120','#377e77',6);
    for(let i=0;i<60;i++) {
      const x=-640+i*21.6;
      pen('M'+x+' '+s*1057+'l'+(5*Math.sin(i))+' '+s*(12+6*Math.cos(i)),'#eedfba',9);
    }
    for(const y of [971,1012]) pen('M-650 '+s*y+'h1300','#407e76',y===971?9:35);
  }
  for(let i=-5;i<6;i++) for(const s of [-1,1])
    pen('M'+(90*i-22)+' '+s*920+'l22 '+(-18*s)+'l22 '+(18*s),'#cc744a',9);
  const bedding=layers.length;
  // A folded jacket under the head.
  shape('M-263 -816 Q-243 -917 -190 -911 L210 -846 Q240 -837 219 -778 L194 -619 L-259 -649Z','#b98559');
  shape('M-273 -713 L-250 -875 Q-246 -909 -196 -918 L190 -873 Q233 -873 224 -819 L200 -659 Q187 -625 102 -639 L-251 -684Z','#8a4441','#753531',5);
  pen('M-245 -754 Q-214 -823 -134 -796 M126 -833 L202 -839 M99 -744 L200 -699','#b9664f',13);
  topic='person';
  const skin='skin',shade='shade',light='light',line='#573125';
  const jeans='#27516a',deep='#143547',seam='#6990a1';
  const [ochre,fold,sun]=sleeves[(id^(id>>2))&3];
  const hair=['#392a2e','#5c3726','#312429','#6b5650'][id>>2];
  function shift(x,y) {
    const t=Math.max(0,Math.min(1,y/700));
    const ankle=(x<0?[0,52,-98,-55]:[0,-198,-104,41])[pose];
    const knee=(x<0?[0,41,-71,62]:[0,-64,51,-53])[pose];
    return t*ankle+4*t*(1-t)*knee;
  }
  topic='denim';
  // Legs and shoes. Offset ankles and a bent knee break the symmetry.
  shape('M-164 -151 Q-199 -60 -181 34 L-221 305 Q-237 367 -214 429 L-172 753 L-51 741 L-58 403 Q-60 334 -44 292 L-6 55 L96 333 L214 717 L330 672 L238 286 L173 1 Q152 -97 128 -143Z',jeans,deep,8);
  shape('M-169 -95 Q-134 -32 -51 -60 L1 5 L-56 318 L-86 405 L-69 718 L-102 722 L-124 399 L-93 346 L-166 387 L-100 327 L-67 13 Q-137 -4 -169 -95Z','#1a4059');
  shape('M10 15 L146 315 L110 286 L173 394 L209 382 L162 362 L258 681 L219 691 L97 335Z',deep);
  shape('M-168 -51 L-191 302 L-208 354 L-181 323 L-132 31Z M99 12 L177 247 L196 284 L169 144Z','#396880');
  pen('M-166 -81 Q-133 -64 -108 -110 M75 -99 Q100 -56 156 -62 M-167 -48 L-209 331 L-215 385 L-166 702 M153 -50 L219 286 L303 658',seam,4);
  pen('M-201 359 L-129 346 M-202 386 L-154 366 M129 318 L196 294 M159 311 L219 328','#4e7887',6);
  shape('M-174 680 L-56 665 L-49 737 L-169 754Z M201 653 L316 627 L335 688 L217 724Z','#497187',deep,6);
  topic='fabric';
  function shoe(x,y,angle) {
    const from=layers.length;
    shape('M-51 -30 Q-55 -62 -7 -55 L36 -44 Q59 -29 56 19 L47 138 Q32 170 -25 155 Q-71 150 -68 98Z','#fff2ce','#463d39',7);
    shape('M-45 -24 Q-25 -5 42 -26 L45 71 Q6 45 -53 72Z','#b35436');
    shape('M-36 -30 L21 -31 L25 64 Q-7 58 -39 73Z','#853b30');
    for(let i=0;i<4;i++) pen('M-36 '+(i*19-10)+'l66 -5','#fae5be',8);
    pen('M-51 91 Q-8 71 38 86','#cfb799',5);
    const m=new DOMMatrix().translate(x,y).rotate(angle);
    for(const layer of layers.slice(from)) {
      const path=new Path2D();path.addPath(layer.path,m);layer.path=path;
    }
  }
  shoe(-129+shift(-1,722),722,[19,3,33,12][pose]);shoe(275+shift(1,682),682,[-34,-7,-13,-22][pose]);
  topic='fabric';
  // Shirt and the arm extending along the right edge of the blanket.
  shape('M97 -611 Q192 -626 226 -529 L336 -344 Q361 -300 379 -201 L436 -86 L353 -51 Q302 -126 270 -218 L219 -304 L135 -441Z',ochre,'#7e4129',7);
  shape('M193 -464 L285 -313 L323 -311 L291 -283 L326 -275 L306 -257 L371 -85 L349 -81 L229 -284Z',fold);
  pen('M223 -483 L304 -346 M351 -231 L403 -112',sun,14);
  if(woman) shape('M158 -114 Q110 -250 136 -336 Q182 -459 159 -544 Q145 -610 65 -649 L32 -661 L-108 -661 L-198 -606 Q-247 -537 -195 -392 Q-155 -281 -207 -111 Q-17 -47 158 -114Z',ochre,fold,7);
  else shape('M142 -119 Q158 -238 142 -308 L176 -520 Q185 -598 108 -636 L32 -661 L-108 -661 L-202 -612 Q-248 -568 -214 -472 Q-187 -372 -183 -253 L-192 -102 Q-22 -62 150 -110Z',ochre,'#84472b',7);
  shape('M-185 -518 Q-106 -419 -132 -364 L-71 -334 L42 -342 L-124 -251 L-44 -217 Q-97 -196 -152 -191 L-134 -114 L-189 -129Z',fold);
  shape('M100 -602 L166 -524 L124 -306 L139 -192 L87 -135 L109 -219 L68 -190 L103 -339Z',fold);
  shape('M-83 -524 Q9 -509 85 -582 L49 -457 L-72 -451Z M-103 -151 L10 -169 L104 -154 L-52 -124Z',sun);
  pen('M-185 -120 Q-20 -89 138 -127 M-151 -185 Q-21 -178 56 -205 M24 -272 L118 -327 M-188 -552 L-158 -452',fold,5);
  shape('M-142 -633 Q-44 -457 62 -645 L22 -682 L-96 -685Z','#713728');
  topic='person';
  shape('M-105 -741 L-115 -638 Q-42 -550 32 -644 L19 -730Z',skin);
  shape('M-104 -727 L29 -713 L18 -653 L-56 -612 L-109 -644Z',shade);
  pen('M-139 -634 Q-44 -488 58 -644',sun,17);
  // Head, ears, hair and cast shadows, turned slightly to one side.
  const head=layers.length;
  topic='hair';
  if(longHair) {
    shape('M-28 -861 Q-174 -867 -154 -713 Q-143 -671 -223 -643 Q-150 -591 -80 -656 L37 -675 Q72 -606 163 -646 Q82 -683 80 -746 Q97 -864 -28 -861Z',hair);
    for(let i=0;i<6;i++) pen('M'+(-121-i*5)+' -781 q18 114 -53 132','#ae775b80',3);
  }
  if(woman && pose===3) oval(26,-849,65,57,hair);
  oval(-33,-758,102,115,hair);
  for(let i=0;i<19;i++) oval(-33+Math.cos(i*.32)*83,-774+Math.sin(i*.32)*83,23+5*Math.sin(i),23,hair);
  topic='person';
  oval(-112,-738,17,28,skin,-.29);oval(45,-739,16,26,skin,.18);
  if(woman) shape('M-110 -803 Q-56 -865 31 -803 Q48 -749 18 -699 Q-14 -648 -41 -659 Q-81 -665 -103 -716Z',skin,line,3);
  else shape('M-112 -803 Q-56 -865 31 -803 Q57 -760 31 -703 L1 -666 Q-27 -636 -59 -657 L-100 -709Z',skin,line,3);
  shape('M-95 -744 Q-83 -776 -87 -794 L-36 -816 L14 -799 L18 -776 L-17 -751 L-41 -717 L-74 -699Z',light);
  if(!woman) shape('M24 -785 Q30 -740 4 -694 L-38 -656 Q6 -648 31 -704 L43 -767Z',shade);
  topic='hair';
  shape('M-112 -740 L-132 -804 L-86 -854 Q14 -888 52 -813 L42 -740 L13 -791 Q-38 -812 -80 -796 L-98 -761Z',hair);
  if(longHair) {
    shape('M-128 -734 Q-159 -870 -36 -861 Q82 -856 54 -723 Q32 -785 -11 -821 Q-42 -785 -99 -781Z',hair);
    for(let j=0;j<4;j++) pen('M-12 -826 q-47 '+(23+j*7)+' -103 '+(18+j*10),'#c18a6788',3);
  } else for(let i=0;i<14;i++){
    const x=-119+i*12,y=-805-18*Math.sin(i*.24)+5*Math.sin(i*9);
    oval(x,y,16,22,i%3?'#3c2b2c':'#493137',.35);
  }
  pen('M-98 -826 Q-69 -853 -43 -845 M-44 -836 Q-26 -855 -10 -836','#684442',6);
  topic='person';
  pen('M-92 -759 Q-76 -771 -53 -759 M-17 -758 Q3 -767 14 -758','#492b29',6);
  pen('M-90 -744 Q-72 -731 -57 -744 M-14 -743 Q0 -732 14 -744','#412627',4);
  shape('M-37 -754 L-50 -716 L-27 -711 L-24 -722Z',shade);
  pen('M-47 -713 Q-38 -709 -29 -713 M-58 -690 Q-35 -682 -15 -694',shade,4);
  pen('M-46 -681 Q-34 -678 -25 -683','#e69b78',4);
  if(woman) pen('M-58 -692 Q-36 -686 -15 -694','#993e42',6);
  if(id&8 && !child) {
    for(const x of [-74,1]) {
      const rim=new Path2D();rim.ellipse(x,-745,30,21,0,0,Math.PI*2);
      shape(rim,null,'#2c3039',3);
    }
    pen('M-44 -746 Q-38 -755 -29 -746','#2c3039',3);
  }
  const turn=new DOMMatrix().translate(-34,-753).rotate([-9,12,-16,4][pose]).scale(child?1.31:1.095,child?1.22:1.065).translate(34,746);
  for(const layer of layers.slice(head)) {
    const path=new Path2D();path.addPath(layer.path,turn);layer.path=path;
  }
  topic='fabric';
  // Opposite arm rests across the body.
  const angle=[0,43,91,128][pose];
  if(angle) {
    shape('M-185 -608 Q-243 -595 -255 -504 L-331 -310 Q-344 -240 -278 -223 Q-212 -214 -206 -304 L-163 -477',ochre,fold,7);
    pen('M-222 -521 L-295 -313',sun,15);
  }
  const arm=layers.length;
  if(angle) shape('M-283 -340 Q-348 -277 -276 -220 L-92 -250 L-103 -347Z',ochre,fold,7);
  else shape('M-185 -608 Q-243 -595 -255 -504 L-320 -315 Q-351 -217 -256 -212 L-92 -250 L-103 -347 L-202 -339 L-163 -477',ochre,'#7c3d21',7);
  if(!angle) shape('M-182 -445 L-212 -324 L-282 -306 L-234 -354 L-203 -483Z M-315 -262 L-265 -240 L-114 -283 L-110 -253 L-256 -215Z',fold);
  pen('M-256 -281 L-148 -303',sun,19);
  topic='handBack';
  shape('M-149 -339 L-76 -338 L-22 -379 Q-12 -385 -8 -374 L-30 -341 L47 -358 Q67 -360 57 -343 L6 -328 L73 -338 Q94 -333 74 -319 L19 -309 L73 -311 Q84 -307 75 -297 L14 -288 L53 -287 Q69 -282 55 -271 L-68 -263 L-141 -277Z',skin,shade,4);
  pen('M-46 -327 L-12 -346 M-36 -308 L22 -320 M-32 -292 L8 -299',light,6);
  // The other hand rests palm down. Shape each nail in finger axes.
  pen('M-34 -345 L-16 -350 M-32 -320 L31 -335 M-41 -300 L38 -304 M-45 -279 L30 -280',shade,1.2);
  for(const [x,y,a,w] of [[-19,-366,-.86,5],[45,-348,-.28,5.9],[68,-327,-.21,6],[69,-304,-.06,5.5],[47,-279,.04,4.6]]) {
    const transform=new DOMMatrix().translate(x,y).rotate(a*180/Math.PI).scale(w/6);
    const start=layers.length;
    pen('M-22 -6 q-2 5 0 11 M-25 -5 q-2 4 0 9',shade,.76);
    topic='fingernail';
    shape('M-5 -5 Q-11 -.5 -5 5 Q3 6 9 4 Q10 0 9 -4 Q2 -6 -5 -5Z','#e7a287','#913f2b',.77);
    shape('M6 -4 Q8 0 6 4 L9 4 Q10 0 9 -4Z','#fff2ce');
    shape('M-5 -4 Q-9 0 -5 4 Q-1 0 -5 -4Z','#f1c1a8');
    pen('M-2 -3 L4 -3','#ffe8d6',.82);
    for(const layer of layers.slice(start)) {
      const path=new Path2D();path.addPath(layer.path,transform);layer.path=path;
    }
  }
  topic='fabric';
  shape('M-183 -353 L-127 -355 L-110 -249 L-162 -239Z',ochre,fold,6);
  pen('M-138 -341 L-121 -265',sun,5);
  const elbow=new DOMMatrix().translate(-270,-283).rotate(angle).translate(270,283);
  for(const layer of layers.slice(arm)) {
    const path=new Path2D();path.addPath(layer.path,elbow);layer.path=path;
  }
  shape('M324 -115 L414 -155 L434 -95 L350 -57Z',ochre,fold,6);
  pen('M349 -80 L417 -111',sun,5);
  topic='hand';
  // Palm facing the viewer. Keep one outline for painting and picking.
  const palm=shape('M366 -64 L382 -24 Q381 -10 371 12 L355 67 C351 80 365 83 369 72 L386 33 L379 85 C377 100 393 101 395 88 L400 34 L401 97 C401 111 418 112 418 97 L420 34 L426 87 C428 102 445 101 443 86 L437 22 Q437 10 443 5 L469 29 C480 39 491 28 482 17 L456 -19 Q440 -44 424 -56 L408 -86Z','palm',shade,1.3);
  shape('M369 -64 L386 -26 Q388 -6 372 25 L394 4 Q412 -15 386 -49Z M405 -75 L425 -40 L436 -22 Q448 -10 436 4 L446 -1 L478 31 Q485 31 483 23 L457 -13 L422 -59 L408 -85Z',skin);
  pen('M387 -20 Q391 4 421 13 M380 16 Q397 4 422 19 M414 -39 Q429 -36 438 4 M387 -42 Q402 -39 417 -49 M382 -30 Q393 -25 404 -29',shade,1.2);
  pen('M400 -15 Q415 -12 420 -4 M408 -36 Q423 -26 425 -9','ridge',2.4);
  for(const {x,y,a} of fingerTips) {

    if(x>460) continue;
    for(const dy of [-17,-37]) {
      const u=x+dy*Math.sin(a),v=y+dy*Math.cos(a);
      pen('M'+(u-5)+' '+v+'q5 1.8 10 -0.5 M'+(u-3)+' '+(v-1.6)+'l6 -.35',shade,.64);
    }
  }
  return {layers,bedding,palm,elbow,turn,woman};
}

// Offsets are in mm from the first adult. The same transform places
// the silhouette, the fingerprint pads and the centres of the organs.
const picnicGroups=[
  [], [[930,55,.94]], [[871,-114,.69]], [[948,53,.96],[1790,-93,.69]],
  [], [[850,87,.66],[1500,-103,.61]], [[970,-8,1],[1830,93,.73],[2510,-156,.59]],
  [[906,-86,.89],[1710,127,.64],[2330,-117,.57]]
];
const groupIndex=site=>(site?.code??0)%picnicGroups.length;
const picnicWidth=site=>picnicGroups[groupIndex(site)].at(-1)?.[0]??0;
function picnicFigures() {
  const sources=new Map(),groups=new Map();
  function person(id,x,y,scale,tone) {
    const child=scale<.8,key=id+(child?16:0);
    if(!sources.has(key)) sources.set(key,restingFigure(id,child));
    const art=sources.get(key);
    const transform=new DOMMatrix().translate(x,y).scale(scale);
    const point=p=>onPicnic(x+(p.x-picnic.x)*1000*scale,y+(p.y-picnic.y)*1000*scale);
    const tips=fingerTips.map(f=>({...f,point:point(f.point)}));
    return {art,x,y,scale,child,tone,transform,point,tips};
  }
  function transformed(layer,m,body) {
    const path=new Path2D();path.addPath(layer.path,m);
    return {...layer,path,body,width:layer.width*(body?.scale??1)};
  }
  return site=>{
    const id=figureId(site),index=groupIndex(site),tone=(site?.code??0)>>>30;
    const key=(id*8+index)*4+tone;
    if(groups.has(key)) return groups.get(key);
    const people=[person(id,0,0,1,tone)];
    picnicGroups[index].forEach(([x,y,s],i)=>{
      const next=(id+[7,10,5][i])%16;
      const shade=i===0 && s>.8 && (id&2) ? (tone+1)%4 : tone;
      people.push(person(next,x,y,s,shade));
    });
    const main=people[0].art,extra=picnicWidth(site);
    const layers=main.layers.slice(0,main.bedding).map(layer=>{
      if(!extra) return layer;
      const width=layer.topic==='grass'?2100:1300;
      return transformed(layer,new DOMMatrix().translate(extra/2,0).scale(1+extra/width,1));
    });
    for(const body of people) {
      const {art,transform}=body;
      for(const layer of art.layers.slice(art.bedding))
        layers.push(body.x?transformed(layer,transform,body):{...layer,body});
    }
    const group={layers,people};
    if(groups.size>=10) groups.delete(groups.keys().next().value);
    groups.set(key,group);
    return group;
  };
}
