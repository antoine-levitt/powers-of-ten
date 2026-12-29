// Representative cuts in µm. In the islet section, the acini and
// their nuclei stay in place as their finer contents come into view.
const glandPitch={redPulp:80,dentine:6.4,follicles:186,hepatic:24,acini:74.8,gut:32,gastric:72,crypt:64};
function glandShapes(k,x,y,w,h,add) {
  const pitch=glandPitch[k];
  const step=pitch*.875,acinus=k==='acini',reach=acinus || k==='follicles'?.57:.5;
  const ink='#653450',wine='#9d4656',light='#ffdea2',ivory='#fff1ca';
  if(k==='follicles') add('collagen','#ad5860');
  else if(k==='dentine') add('bone','#d78e54');
  else if(k==='redPulp') add('collagen','#a24255');
  else add('water',k==='gut'?ivory:k==='hepatic'?'#ad4851':'#c96e6c');
  // One capillary in the space between three follicles. Its centre
  // is half a pitch from the follicle, so cull it on its own grid.
  if(k==='follicles') {
    for(let j=Math.ceil((y-h-58)/step);j<=(y+h-38)/step;j++) {
      const shift=(j&1)?0:pitch/2;
      for(let i=Math.ceil((x-w-shift-9)/pitch);i<=(x+w-shift+9)/pitch;i++) {
        const a=i*pitch+shift-x,b=j*step+48-y;
        add('collagen','#f7a58d',a,b,8,10);
        add('lipid',ink,a,b,6.6,8.5);
        add('blood','#c13747',a,b,5.8,7.7);
        add('dna',ink,a+6.6,b,1.5,3.8);
      }
    }
  }
  for(let j=Math.ceil((y-h)/step-reach);j<=(y+h)/step+reach;j++) {
    const shift=k==='gut'?0:(j&1)*.5;
    for(let i=Math.ceil((x-w)/pitch-shift-.5);i<=(x+w)/pitch-shift+.5;i++) {
      const u=(i+shift)*pitch-x,v=j*step-y,seed=terrain.hash(i&7,j&7);
      function nucleus(x,y,a,b,t=0) {
        add('dna',ink,x,y,a,b,false,t);
        add('dna','#a75b78',x,y,a*.8,b*.8,false,t);
        add('dna','#572e4b',x-.15*a,y-.13*b,.23*a,.22*b);
      }
      if(k==='dentine') {
        const fixed=!(i&7) && !(j&7);
        const a=u+(fixed?0:(seed&15)*.08-.6),b=v+(fixed?0:(seed>>4&15)*.08-.6);
        const r=.68+(seed>>8&7)*.035;
        add('apatite','#ffce83',a,b,r+.54,r+.54);
        add('apatite','#fff0ad',a,b,r+.27,r+.27);
        add('tubuleFluid','#3f8092',a,b,r,r);
        add('tubuleFluid','#97dcd6',a,b,r-.13,r-.13);
      } else if(k==='redPulp') {
        // Cords between the sinuses contain nucleated cells and fibres.
        for(let l=0;l<38;l++) {
          const a=u+10*(l%8)-35,b=v+13*Math.floor(l/8)-26;
          const t=seed>>l&3;
          add('water',t?'#d88178':'#f1ae89',a,b,4+t*.23,5.8);
          nucleus(a,b,2.4,3);
        }
        const r=14+(seed&7);
        add('lipid',ink,u,v,r+2,29);
        add('blood','#c94349',u,v,r,27);
        for(const side of [-1,1]) nucleus(u+side*(r+1),v,1.7,5);
      } else if(k==='follicles') {
        // The bookmarked follicle has a nucleus 72 µm to its right.
        // Leave enough room between neighbours for connective tissue.
        const fixed=!(i&7) && !(j&7);
        const cx=u+(fixed?0:(seed&15)-7.5),cy=v+(fixed?0:(seed>>4&15)-7.5);
        const r=fixed?80:60+(seed>>8&31)*.65;
        const ring=r-8,n=Math.round(2*Math.PI*ring/12);
        add('collagen','#ffd3a0',cx,cy,r+2,r+2);
        add('lipid',ink,cx,cy,r,r);
        for(let l=0;l<n;l++) {
          const t=2*Math.PI*l/n,cs=Math.cos(t),sn=Math.sin(t);
          const a=cx+ring*cs,b=cy+ring*sn;
          if(Math.abs(a)>w+10 || Math.abs(b)>h+10) continue;
          add('water',l%2?'#ee9780':'#ffb88d',a,b,7.6,6.1,false,t);
          nucleus(a,b,3.8,3.3,t);
          add('lipid',wine,a-5*cs,b-5*sn,.65,1.35,false,t);
        }
        add('lipid',wine,cx,cy,r-14,r-14);
        add('T44',seed&256?'#f7b478':'#ffcb8b',cx,cy,r-15,r-15);
        for(let l=0;l<60;l++) {
          const t=l*2.4+seed%17,d=(r-17)*Math.sqrt((l+.5)/60);
          add('T44',l%3?'#ffe1a6':'#e99a69',cx+d*Math.cos(t),cy+d*Math.sin(t),1.2,.8,false,t);
        }
      } else if(k==='hepatic') {
        add('lipid',wine,u,v,11.9,10.4);
        add('water',seed&8?'#ef9b73':'#e7866d',u,v,11.6,10.1);
        // Follow a cluster of glycogen granules to its sugar units.
        for(let n=0;n<8;n++) {
          const t=n*Math.PI/4+seed%17;
          const cx=u+8*Math.cos(t),cy=v+7*Math.sin(t);
          for(let m=-1;m<=1;m++) {
            add('GLC','#995268',cx+m*.6,cy+m*.4,.47,.42);
            add('GLC','#bd6554',cx+m*.6,cy+m*.4+.74,.38,.34);
          }
        }
        nucleus(u,v,4.2,3.8);
      } else if(k==='gut') {
        // Longitudinal cut. Each repeat spans four absorptive cells.
        for(let l=-3;l<=3;l+=2) {
          const cx=u+4*l;
          if(Math.abs(cx)>w+4) continue;
          add('lipid',wine,cx,v,4,12,true);
          add('water',l<0?'#ffbf90':'#efa07a',cx,v,3.86,11.82,true);
          nucleus(cx,v+6,2.4,4);
          if(Math.abs(v-12.4)>h+.8) continue;
          for(let m=-15;m<=15;m++) {
            const dx=cx+m*.25;
            add('lipid','#27787d',dx,v-12.5,.094,.56,true);
            add('actin','#ffdc91',dx,v-12.3,.049,.65,true);
          }
        }
      } else {
        // Transverse cuts. The centre of an acinus is much narrower
        // than the lumen of a crypt. Nuclei lie towards the outside.
        const crypt=k==='crypt';
        const r=acinus?36:step*.48,core=acinus?5:crypt?10:7,count=acinus?9:crypt?16:13;
        const a=(r-core)/2,b=(r+core)*1.6/count;
        const centre=core+a,offset=acinus?0:(seed&15)/16;
        add('lipid',wine,u,v,r,r);
        add('water','#e58771',u,v,r-.4,r-.4);
        for(let n=0;n<count;n++) {
          const t=(n+offset)*2*Math.PI/count;
          const dx=Math.cos(t),dy=Math.sin(t);
          const cx=u+centre*dx,cy=v+centre*dy;
          const goblet=crypt && (seed>>n&1);
          add('lipid',wine,cx,cy,a,b,false,t);
          add('water',n%2?'#f7b88c':'#f5997f',cx,cy,a-.24,b-.24,false,t);
          nucleus(cx+a*.55*dx,cy+a*.55*dy,a*.32,b*.57,t);
          if(goblet) add('water','#73beb0',cx-a*.36*dx,cy-a*.36*dy,a*.51,b*.73,false,t);
          else if(acinus) for(let m=-1;m<=1;m++)
            add('water','#c55046',cx-5*dx-m*dy,cy-5*dy+m*dx,.55,.55);
          else if(!crypt && n%2) {
            add('lipid','#368e89',cx-a*.54*dx,cy-a*.54*dy,a*.38,b*.24,false,t);
            add('water',ivory,cx-a*.54*dx,cy-a*.54*dy,a*.36,b*.18,false,t);
            add('protonPump',ink,cx-a*.54*dx-b*.21*dy,cy-a*.54*dy+b*.21*dx,.26,.26);
          }
        }
        add('lipid',wine,u,v,core+.35,core+.35);
        add('water',acinus?light:ivory,u,v,core,core);
      }
    }
  }
}
