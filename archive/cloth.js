// Plain weave. Coordinates within the model are measured in thread spacings.
function makeCloth() {
  const pitch = .0004, columns = 384, rows = 256;
  const palette = [
    {name:'Midnight', color:'#183451'},
    {name:'Lagoon', color:'#208480'},
    {name:'Ivory', color:'#fff0c8'},
    {name:'Vermilion', color:'#e54527'},
    {name:'Saffron', color:'#ffb125'}
  ];
  // Colour sequence for a band of parallel yarns, mirrored about the last stripe.
  const half = [[0,12],[1,6],[0,2],[4,2],[0,2],[1,6],[2,4],[0,3],[2,2],[3,12],[2,2],[3,4],[0,1],[4,2],[3,4]]
    .flatMap(([colour,n])=>Array(n).fill(colour));
  const band = half.concat(half.slice().reverse());
  const warp = Array.from({length:columns+1},(_,i)=>band[(i+15)%band.length]);
  const weft = Array.from({length:rows+1},(_,j)=>band[(j+43)%band.length]);
  const warpAbove = (i,j) => (i+j)%2===0;
  // Offset of the first yarn centres. A section cuts through both edge yarns.
  const origin = {x:.22,y:.33};
  const count = 48, twist = 4;
  const radius = .445;

  // u runs across a thread, v along it, relative to a crossing centre.
  // Map projected distance to angle on the visible half-cylinder. Every
  // pitch advances the helix by exactly four fibre positions. The local
  // phase repeats, but the fibre identity follows the entire yarn.
  function phase(u) {
    return count/(2*Math.PI)*Math.asin(u/radius);
  }
  function winding(s) {
    return twist*s+.047*Math.sin(2*Math.PI*s)+.018*Math.sin(6*Math.PI*s);
  }
  const polymer = polyethylene({origin,pitch,radius,twist,count});
  function inspect({x,y},level=0) {
    const xLocal = x/pitch-origin.x, yLocal = y/pitch-origin.y;
    const i = Math.round(xLocal), j = Math.round(yLocal);
    const layers = [];
    if (x>=0 && x<columns*pitch && y>=0 && y<rows*pitch) {
      function add(vertical) {
        const u = vertical ? xLocal-i : yLocal-j;
        const index = vertical ? i : j;
        const colour = vertical ? warp[index] : weft[index];
        if (colour===undefined || Math.abs(u)>=radius) return;
        const along = vertical ? yLocal : -xLocal;
        const id = Math.floor(phase(u)-winding(along));
        const fibre = 1+((id%count)+count)%count;
        layers.push({...palette[colour],vertical,index,name:(vertical?'Warp ':'Weft ')+(index+1),fibre,
                     direction:vertical?'vertical':'horizontal',dye:palette[colour].name.toLowerCase()});
      }
      add(warpAbove(i,j));
      add(!warpAbove(i,j));
    }
    if (!layers.length) {
      const outside = x<0 || y<0 || x>=columns*pitch || y>=rows*pitch;
      if(outside) return {layers,title:'Beyond the cloth',topic:'clothEdge'};
      return air.inspect({x,y},level,'Gap in the weave','weaveGap');
    }
    const [top,below] = layers;
    if (level) return polymer.inspect({x,y},top,level);
    const crossing = below ? ' passes over '+below.name.toLowerCase() : ' is visible between crossings';
    const trace = {label:'Trace '+top.name.toLowerCase(),vertical:top.vertical,index:top.index};
    return {layers,trace,title:below?'Thread crossing':top.name,
            topic:below?'crossing':top.vertical?'warp':'weft',
            observation:'The '+top.direction+' thread'+crossing+'. Fibre '+top.fibre+' of '+count+' on the '+top.dye+' thread.'};
  }

  function query({min,max,pixel}) {
    return {x:min.x/pitch, y:min.y/pitch, right:max.x/pitch, bottom:max.y/pitch, scale:pitch/pixel};
  }
  function stage(pixel,point) {
    const level=polymer.stage(pixel);
    if(point && level===3 && pixel<=air.pickPixel && !inspect(point).layers.length) return 4;
    return level;
  }
  function labelAt(point,pixel,coverage,anchor) {
    const level=stage(pixel,point);
    const sample=inspect(point,level), {title,layers}=sample;
    if(['Beyond the cloth','Between atoms','Air between molecules'].includes(title)) return;
    if(!level && layers.length) {
      if(anchor) anchor.detail={...sample,title:layers[0].name,topic:layers[0].vertical?'warp':'weft'};
      return layers[0].vertical ? 'Warp' : 'Weft';
    }
    if(title==='Gap in the weave' && pixel>8e-6) return;
    if(title.startsWith('Microfibril')) return 'Microfibril';
    return title.split(' · ')[0];
  }
  function context(camera,sample) {
    const level=polymer.stage(camera.pixel);
    if(level && (sample.gas || sample.topic==='weaveGap')) return {title:'Gap in the weave',topic:'weaveGap'};
    if(sample.topic==='clothEdge') return {title:sample.title,topic:sample.topic};
    const [title,topic]=[['Woven cloth','cloth'],['Yarn','yarn'],['Polyethylene fibre','polyFibre'],
      ['Fibril bundle','bundle'],['Microfibril','microfibril'],['Polyethylene chain','chain']][level];
    return {title,topic};
  }
  return {context,labelAt,labelPoints:air.labelPoints,maxZoom:8,polymer,stage,width:columns*pitch,height:rows*pitch,focus:columns*pitch/2,query,inspect,
          columns,rows,origin,warp,weft,warpAbove,palette,radius,phase,winding,repeat:band.length};
}
