// Test a disc against a filled path or a round stroke, all in the
// path's local units. A point is a disc of radius zero. Return 1 for
// full coverage, -1 for a miss and 0 when clipping may be needed.
function sectionProbe() {
  const pen=document.createElement('canvas').getContext('2d');
  pen.lineCap=pen.lineJoin='round';
  function stroke(path,x,y,width) {
    pen.lineWidth=width;
    return pen.isPointInStroke(path,x,y);
  }
  return function coverage(path,x,y,r=0,width=0,rule='nonzero') {
    if(!width) {
      if(r && stroke(path,x,y,2*r)) return 0;
      return pen.isPointInPath(path,x,y,rule)?1:-1;
    }
    // Dilate to exclude misses, erode to prove full coverage.
    if(!stroke(path,x,y,width+2*r)) return -1;
    if(!r || width>2*r && stroke(path,x,y,width-2*r)) return 1;
    return 0;
  };
}

// Tissue patterns are sampled in device pixels. Transform the outline
// instead of the pattern, including when a section is reflected.
function paintField(c,path,pattern,width=0) {
  if(!pattern) return;
  const m=c.getTransform(),device=new Path2D();
  device.addPath(path,m);
  c.save();c.resetTransform();
  if(width) {
    c.strokeStyle=pattern;c.lineWidth=width*Math.hypot(m.a,m.b);c.stroke(device);
  } else {
    c.fillStyle=pattern;c.fill(device);
  }
  c.restore();
}
