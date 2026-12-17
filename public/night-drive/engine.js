/* Wheel axis +Z. One unit = rolling radius. */
function makeTyre() {
  const positions=[], normals=[], colors=[], indices=[];
  const pitchCount=56, tau=2*Math.PI, step=tau/pitchCount, N=3*pitchCount;
  const sq=x=>x*x;
  const R=z=>1-.10*sq(z)-3*sq(Math.max(0,Math.abs(z)-.235))-20*Math.pow(Math.max(0,Math.abs(z)-.257),2.5);
  function vertex(a,r,z,vr,vt,vz,gray) {
    const x=Math.cos(a),y=Math.sin(a),s=1/Math.sqrt(vr*vr+vt*vt+vz*vz);
    positions.push(x*r,y*r,z);
    normals.push((x*vr-y*vt)*s,(y*vr+x*vt)*s,vz*s);
    colors.push(gray*.961,gray*.982,gray*1.024);
  }
  function strip(base,n,sign,loop=true) {
    for(let i=0;i<n-Number(!loop);i++){
      const a=base+i,b=base+(i+1)%n;
      if(sign>0) indices.push(a,b,b+n,a,b+n,a+n);
      else indices.push(a,a+n,b+n,a,b+n,b);
    }
  }
  // Bead, circumferential mouldings, sidewall, micro-ribbed band and shoulder.
  const profile=[
    [.670,-.319,.046],[.670,.319,.046],[.674,.326,.065],[.697,.331,.070],
    [.704,.338,.145],[.707,.340,.19],[.709,.340,.179],[.712,.337,.089],
    [.717,.340,.161],[.723,.344,.194],[.729,.345,.190],[.730,.343,.087],
    [.733,.344,.145],[.737,.347,.183],[.740,.349,.212],[.742,.347,.162],
    [.745,.347,.165],[.751,.349,.18],[.755,.350,.187],
    [.785,.350,.19],[.833,.350,.194],[.860,.350,.193],
    [.864,.3495,.177],[.866,.350,.205],[.869,.350,.210],[.871,.348,.136],
    [.874,.348,.155],[.876,.349,.210],[.879,.347,.191],[.885,.346,.166],
    [.903,.342,.165],[.912,.340,.197],[.914,.338,.091],[.916,.339,.183],
    [.919,.338,.185],[R(.334),.334,.188]
  ];
  for (const sign of [-1,1]) {
    const base=positions.length/3, start=(sign===1?0:1);
    for(let k=start;k<profile.length;k++){
      const [r,z,c]=profile[k],p=profile[k-1]||profile[k],q=profile[k+1]||[R(.332),.332];
      let nr=p[1]-q[1],nz=q[0]-p[0];
      if(r>=.755&&r<=.86){nr=(r-.802)*1.8;nz=1;}
      if(k===1){nr=-1;nz=0;}
      for(let i=0;i<N;i++)vertex(i*tau/N,r,sign*z,nr,0,sign*nz,c);
      if(k>start)strip(base+(k-1-start)*N,N,-sign);
    }
    const flutes=N*4, off=positions.length/3;
    for(const [r,z] of [[.881,.347],[.884,.34665],[.904,.3425],[.908,.3413]]){
      for(let i=0;i<flutes;i++) {
        const h=i%4;
        vertex(tau*i/flutes+(r-.881)*.23,r,z+((h===1||h===2)?.0011:0),.226,[0,-.58,.42,0][h],sign,[.141,.186,.203,.151][h]);
      }
    }
    for(let k=0;k<3;k++)strip(off+k*flutes,flutes,-sign);
  }
  // Each pair of adjacent pitches meets inside the transverse water channel.
  // Rows specify axial distance, circumferential sweep, groove depth, primary and secondary cuts.
  const shoulder=[
    [.193,.00,.026,1,1],[.198,.01,.004,1,1],[.202,.04,.0006,1,1],
    [.212,.08,0,1,1],[.236,.16,0,1,1],[.253,.19,0,1,1],
    [.268,.215,0,1,1],[.282,.218,0,1,.95],[.295,.215,0,1,.80],
    [.305,.210,0,1,.35],[.315,.22,0,.91,0],[.324,.23,0,.63,0],
    [.330,.25,0,.25,0],[.334,.26,0,0,0]
  ];
  const intermediate=[
    [.074,0,.026,1,0],[.079,.012,.003,1,0],[.082,.026,0,1,0],
    [.096,.09,0,1,0],[.113,.22,0,.94,0],[.121,.285,0,.9,.44],
    [.137,.390,0,.85,1],[.146,.421,0,.80,1],[.160,.47,0,.70,1],
    [.166,.487,0,.70,1],[.169,.494,.003,.70,1],[.173,.50,.026,.70,1]
  ];
  const center=[
    [-.055,0,.026,1,0],[-.050,.013,.003,1,0],[-.047,.015,0,1,0],
    [-.028,.110,0,1,0],[-.016,.226,0,.66,0],[-.006,.30,0,0,0],
    [.006,.41,0,0,0],[.016,.484,0,0,.66],[.028,.60,0,0,1],
    [.047,.695,0,0,1],[.050,.697,.003,0,1],[.055,.710,.026,0,1]
  ];
  // Fractional pitch, cut into the surface, and side slope for bevel normals.
  const broad=[[0,.019,0],[.055,.014,3.8],[.08,.002,1.3],[.113,0,0],
    [.535,0,0],[.554,.002,-.96],[.568,.009,0],[.582,.002,.96],[.601,0,0],
    [.887,0,0],[.92,.002,-1.3],[.945,.014,-3.8],[1,.019,0]];
  const fine=[[0,.014,0],[.032,.002,1.7],[.058,0,0],
    [.450,0,0],[.480,.002,-1.1],[.5,.010,0],[.52,.002,1.1],[.55,0,0],
    [.942,0,0],[.968,.002,-1.7],[1,.014,0]];
  function pattern(rows,cols,sign,offset,dir) {
    const n=cols.length, len=rows.length;
    for(let j=0;j<pitchCount;j++){
      const base=positions.length/3;
      for(let k=0;k<len;k++) {
        const [z,sweep,groove,edge,sipe]=rows[k],p=rows[Math.max(0,k-1)],q=rows[Math.min(len-1,k+1)];
        const dz=q[0]-p[0], bank=(q[2]-p[2])/dz, lean=step*dir*(q[1]-p[1])/dz;
        const dr=(R(z+.0001)-R(z-.0001))/.0002;
        for(let i=0;i<n;i++) {
          const [u,d,h]=cols[i],strength=i<3||i>=n-3?edge:sipe;
          const depth=d*strength,angle=step*(j+offset+dir*sweep+u);
          const cut=1-groove/.026, rad=R(z)-groove-cut*depth;
          const slope=h*strength*cut;
          const c=(.205+.004*Math.sin(1.1*j)-.017*Math.max(0,(z-.27)/.064))*(.14+.86*cut)*(.24+.76*Math.exp(-depth*150));
          vertex(angle,rad,sign*z,1,-slope,sign*(bank*(1-depth/.026)-dr+lean*slope+cut*d*((i<3||i>=n-3)?q[3]-p[3]:q[4]-p[4])/dz),c);
        }
        if(k>0)strip(base+(k-1)*n,n,sign,false);
      }
    }
  }
  for(const sign of [-1,1]){
    for(const [a,b] of [[.055,.074],[.173,.193]]){
      const base=positions.length/3;
      for(const z of [a,b])for(let i=0;i<N;i++)vertex(tau*i/N,R(z)-.026,sign*z,1,0,.07*sign,.036);
      strip(base,N,sign);
    }
    pattern(shoulder,broad,sign,.2*sign,1);
    pattern(intermediate,fine,sign,.4+.16*sign,-1);
  }
  pattern(center,fine,1,.02,1);
  return {positions,normals,colors,indices};
}
'use strict';
// Parametric barrel, turned surfaces, machined faces and brake assembly.
function makeRim(style=0){
  const PI=Math.PI,TAU=PI*2, C=Math.cos,S=Math.sin;
  const mesh=kind=>({kind,positions:[],normals:[],indices:[],colors:[]});
  let rim=mesh('rim'),detail=mesh('detail'),brake=mesh('brake'),lugs=mesh('lugs'),cap=mesh('cap');
  function add(m,pt,n,value){
    const c=typeof value==='number'?[value,value,value]:value;
    m.positions.push(...pt);m.normals.push(...n);m.colors.push(...c);
    return m.positions.length/3-1;
  }
  function quad(m,a,b,c,d){m.indices.push(a,b,c,a,c,d)}
  // Traverse each lathe profile from outside to inside across the front.
  function turn(m,path,seg=128,x=0,y=0,phase=0){
    for(let j=1;j<path.length;j++){
      const [r1,z1]=path[j-1],[r2,z2,color]=path[j],dr=r2-r1,dz=z2-z1;
      const length=Math.hypot(dr,dz)||1;
      for(let i=0;i<=seg;i++){
        const a=phase+i*TAU/seg,co=C(a),si=S(a),normal=[co*dz/length,si*dz/length,-dr/length];
        let k=add(m,[x+r1*co,y+r1*si,z1],normal,color);
        add(m,[x+r2*co,y+r2*si,z2],normal,color);if(i){
          if(r1!==0)m.indices.push(k-2,k,k+1);
          if(r2!==0)m.indices.push(k-2,k+1,k-1);
        }
      }
    }
  }
  // Closed rolled barrel. Front and rear bead seats, retaining humps and a stepped drop well.
  turn(rim,[
    [.658,-.331],[.687,-.331,.65],[.695,-.327,.86],[.698,-.320,.94],[.698,-.313,.88],
    [.694,-.308,.69],[.675,-.305,.48],[.667,-.297,.42],[.663,-.286,.72],
    [.661,-.234,.82],[.6635,-.228,.91],[.667,-.224,.96],[.667,-.211,.85],[.66,-.205,.55],
    [.655,-.201,.45],[.651,-.16,.7],[.649,-.068,.74],[.646,-.052,.65],
    [.621,-.016,.71],[.612,-.01,.5],[.609,.001,.31],[.609,.086,.5],
    [.612,.10,.54],[.619,.107,.81],[.647,.131,.87],[.653,.139,.74],
    [.654,.152,.54],[.657,.158,.64],[.658,.185,.77],[.665,.193,.92],
    [.666,.204,.88],[.662,.209,.64],[.661,.217,.64],[.664,.279,.77],
    [.668,.287,.91],[.688,.298,.58],[.696,.302,.78],[.699,.342,.82],
    [.696,.351,1],[.689,.354,1],[.673,.352,.83],[.67,.346,.98],[.667,.342,.42],
    [.663,.343,.76],[.657,.350,1],[.644,.347,.93],[.638,.339,.71],[.632,.32,.49],
    [.628,.282,.42],[.605,.24,.63],[.603,.211,.48],[.608,.205,.29],
    [.615,.18,.24],[.611,.15,.23],[.588,.114,.34],[.583,.094,.26],[.583,-.022,.23],
    [.613,-.065,.29],[.617,-.245,.19],[.626,-.29,.34],[.634,-.322,.66],[.645,-.33,.82],[.658,-.331,.62]
  ],148);
  // Wheel hub with an open center bore behind the cap.
  turn(rim,[[.181,.085],[.188,.089,.33],[.201,.13,.5],[.184,.17,.49],[.171,.184,.71],[.152,.19,.88],[.11,.185,.73],[.092,.194,.86],[.087,.205,.85],[.082,.207,1],[.08,.199,.5],[.076,.194,.65],[.074,.187,.39],[.074,.089,.22],[.08,.085,.34],[.181,.085,.49]],80);
  // Independent polished press-fit emblem, black enamel centre and bright reveal.
  turn(cap,[[.058,.155],[.069,.155,.32],[.072,.16,.59],[.072,.182,.5],[.074,.189,.62],[.074,.195,.31],[.078,.2,.5],[.079,.205,.82],[.076,.211,.91],[.072,.213,.64],[.065,.213,.22],[.059,.215,.11],[0,.218,.13],[0,.186,.18],[.059,.186,.22],[.059,.155,.26],[.058,.155,.39]],64);
  const accent=[1,.78,.45];
  turn(cap,[[.071,.212],[.070,.215,accent],[.066,.215,accent],[.065,.213,.4]],64);
  function face(m,points,color){
    let [a,b,c]=points, u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len=Math.hypot(...n)||1;n=n.map(x=>x/len);
    const k=m.positions.length/3;for(let p of points)add(m,p,n,color);
    for(let i=2;i<points.length;i++)m.indices.push(k,k+i-1,k+i)
  }
  for(let i=-1;i<=1;i++){
    let x=i*.025;
    face(cap,[[x-.020,-.022,.219],[x-.002,-.022,.219],[x+.021,.022,.219],[x+.003,.022,.219]],accent);
  }
  for(let i=0;i<6;i++){
    const a=TAU*(i+.50)/6,x=.130*C(a),y=.130*S(a);
    turn(detail,[[.036,.189],[.034,.195,.16],[.029,.197,.08],[.021,.199,.055],[0,.199,.04]],28,x,y);
    // Flanged chrome hexagonal nuts. Each is closed at the visible end, with a recessed threaded socket at the back.
    turn(lugs,[[.011,.169],[.014,.169,.51],[.017,.172,.63],[.017,.189,.56],[.024,.197,.68],[.027,.201,.93],[.027,.205,.83],[.025,.207,.91],[.019,.207,.66],[.019,.21,.48],[.011,.21,.65],[.011,.195,.19],[.011,.169,.14]],20,x,y);
    for(let j=0;j<6;j++){
      const edge=(k,r,z)=>[x+r*C(a+k*PI/3),y+r*S(a+k*PI/3),z];
      const stations=[[.023,.206],[.024,.21,.92],[.024,.239,.7],[.020,.244,.91],[.017,.244,.78]];
      for(let h=1;h<stations.length;h++){
        const [r,z]=stations[h-1],[rr,zz,shade]=stations[h];
        face(lugs,[edge(j,r,z),edge(j+1,r,z),edge(j+1,rr,zz),edge(j,rr,zz)],shade);
      }
    }
    turn(lugs,[[.018,.243],[.017,.245,.77],[.014,.246,.82],[0,.248,.71]],18,x,y);

  }
  // Faceted variable-section spokes. Each path row is radius, offset, half-width and height.
  function spoke(a,rows,side){
    const vec=(x,y,z)=>[x*C(a)-y*S(a),x*S(a)+y*C(a),z];
    let last;
    for(const [x,off,w,z] of rows){
      const offset=off*side;
      const slice=[[1,-.078],[1,-.028],[.91,-.007],[.71,.002],[.20,.006],[-.7,.0],[-.93,-.006],[-1,-.017],[-1,-.074],[-.82,-.086],[.82,-.086]].map(([f,d])=>vec(x,offset+f*w,z+d));
      if(last){
        const tones=[.40,.56,1,.97,.86,.99,.69,.32,.45,.2,.3];
        for(let i=0;i<slice.length;i++){
          let b=(i+1)%slice.length;
          face(rim,[last[i],last[b],slice[b],slice[i]],tones[i]);
        }
      } else face(rim,[...slice].reverse(),.33);
      last=slice;
    }
    face(rim,last,.53);
  }
  const styles=[
    [[.145,.019,.035,.178],[.191,.025,.038,.197],[.25,.032,.031,.225],[.36,.047,.024,.281],[.414,.06,.025,.31],[.455,.087,.024,.323],[.54,.147,.025,.337],[.61,.189,.035,.336]],
    [[.151,.034,.027,.175],[.207,.034,.025,.192],[.36,.036,.018,.261],[.55,.049,.016,.323],[.617,.059,.02,.338],[.649,.062,.025,.338]],
    [[.14,0,.056,.179],[.2,0,.068,.207],[.34,.039,.061,.282],[.55,.090,.063,.335],[.63,.118,.074,.334]]
  ];
  const spokes=[6,10,6][style];
  for(let j=0;j<spokes;j++){
    const a=TAU*j/spokes;
    spoke(a,styles[style],1);
    if(style!==2)spoke(a,styles[style],-1);
  }
  // Vented disc, machined rotor hat and pilot.
  turn(brake,[
    [.515,-.051],[.518,-.048,.67],[.518,-.04,.54],[.504,-.038,.28],[.502,-.024,.18],
    [.518,-.023,.36],[.518,-.015,.6],[.51,-.011,.71],[.499,-.011,.59],
    [.498,-.009,.72],[.325,-.009,.67],[.315,-.014,.21],[.308,-.012,.53],
    [.304,.000,.38],[.3,.005,.49],[.28,.018,.39],[.26,.023,.35],[.246,.065,.38],
    [.225,.077,.34],[.215,.077,.55],[.207,.082,.65],[.202,.084,.42],
    [.073,.084,.37],[.07,.093,.44],[.069,.113,.5],[.063,.122,.58],
    [.055,.122,.43],[.051,.113,.28],[.048,.107,.19],[0,.107,.23]
  ],112);
  turn(brake,[[0,-.015],[.17,-.015,.29],[.262,-.036,.35],[.315,-.051,.33],[.514,-.051,.47],[.515,-.051,.63]],96);
  for(let i=0;i<72;i++){
    let a=i*TAU/72;
    const point=(t,z)=>[C(t)*.517,S(t)*.517,z];
    face(brake,[point(a,-.041),point(a+.036,-.041),point(a+.036,-.022),point(a,-.022)],.41);
  }
  for(let i=0;i<14;i++){
    const r=.334+i*.012;
    turn(brake,[[r,-.0085],[r-.0016,-.0085,.47]],88);
  }
  for(let i=0;i<30;i++)for(let j=0;j<4;j++){
    const a=TAU*i/30+j*.038,r=.355+.041*j;
    turn(brake,[[.010,-.008],[.008,-.007,.21],[0,-.007,.07]],10,C(a)*r,S(a)*r);
  }
  for(let i=0;i<6;i++){
    const a=TAU*(i+.50)/6;
    turn(brake,[[.026,.083],[.024,.0845,.54],[.019,.0848,.72],[.016,.0849,.21],[0,.0849,.12]],20,C(a)*.13,S(a)*.13);
  }
  // Closed curved caliper body with contoured end caps and a satin anodised red finish.
  const reds=[[.39,.035,.023],[.54,.042,.03],[.75,.067,.036],[.86,.084,.043],[.84,.068,.035],[.68,.047,.02],[.42,.036,.013],[.38,.023,.015],[.27,.016,.012],[.39,.025,.018]];
  const shell=[[.392,-.062],[.393,.049],[.408,.073],[.427,.083],[.482,.085],[.539,.069],[.558,.052],[.567,.022],[.566,-.074],[.547,-.094],[.408,-.093]];
  const point=(a,r,z)=>[C(a)*r,S(a)*r,z];
  let prev;
  for(let j=-18;j<=18;j++){
    const a=PI+.027*j,off=Math.max(0,Math.abs(j)-13)/5;
    const f=.998-.87*(1-Math.sqrt(Math.max(0,1-off*off)));
    const slice=shell.map(([r,z])=>point(a,.48+(r-.48)*f,(z+.004)*f-.004));
    if(prev)for(let k=0;k<slice.length;k++){
      const n=(k+1)%slice.length;
      face(brake,[prev[k],prev[n],slice[n],slice[k]],reds[k]||.22);
    }
    if(Math.abs(j)===18)face(brake,j<0?slice:[...slice].reverse(),reds[1]);
    prev=slice;
  }
  for(const off of [-.295,-.13,.13,.295]){
    const a=PI+off;
    turn(brake,[[.017,.079],[.017,.086,.18],[.014,.088,.12],[.012,.09,.6],[.009,.09,.47],[.007,.089,.18],[0,.089,.11]],12,C(a)*.461,S(a)*.461,a);
  }
  for(let i=-1;i<=1;i++){
    let x=-.462,y=i*.023;
    face(brake,[[x-.025,y-.017,.086],[x+.025,y+.002,.086],[x+.025,y+.018,.086],[x-.025,y-.001,.086]],.95);
  }
  return [brake,rim,detail,lugs,cap]
}
/* CPU fallback for devices without WebGL. Shared meshes, linear depth, double-sided triangles. */
function softwareWheel(canvas) {
  const ctx=canvas.getContext('2d',{alpha:true});
  const meshes=new WeakMap();
  let width=0, height=0, depth, bitmap, rgba, grain;
  function bell(x) { const q=x*x; return 1/(1+q*q); }

  function project(part, yaw, pitch, spin, split, tint, scale, pose, sport) {
    const tyre=part.kind==='tyre', brake=part.kind==='brake', coat=part.kind==='rim'||part.kind==='badge';
    if(pose){yaw=pose.yaw;pitch=pose.pitch;spin=pose.spin;split=0}
    const depthShift=pose?.z||0,power=pose?.power||0,light=pose?.light||0;
    const hue=sport&&sport.hue, energy=sport?.energy||0;
    const keySide = yaw<0?1:-1;
    const pos=part.positions, normals=part.normals, colors=part.colors;
    let cache=meshes.get(part);
    if(!cache || cache.p.length!==pos.length || cache.pos!==pos) {
      cache={p:new Float32Array(pos.length),c:new Float32Array(pos.length),pos};
      if(tyre) {
        cache.k=new Float32Array(pos.length/3);
        for(let i=0;i<pos.length;i+=3) {
          const r=Math.sqrt(pos[i]*pos[i]+pos[i+1]*pos[i+1]);
          cache.k[i/3]=r>0 ? (1-r)*.67/(.33*r) : 0;
        }
      }
      meshes.set(part,cache);
    }
    const p=cache.p, c=cache.c;
    const cs=brake ? 1 : Math.cos(spin), sn=brake ? 0 : Math.sin(spin);
    const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    // R_x(pitch) R_y(yaw) R_z(spin)
    const xx=cy*cs,xy=-cy*sn,xz=sy;
    const yx=cp*sn+sp*sy*cs,yy=cp*cs-sp*sy*sn,yz=-sp*cy;
    const zx=sp*sn-cp*sy*cs,zy=sp*cs+cp*sy*sn,zz=cp*cy;
    const zoom=width*(pose?.f??.832)/2, ox=(width-1)/2+width*(pose?.x||0)/2, oy=(height-1)/2-height*(pose?.y||0)/2;
    const dz=tyre?0:brake?-.42*split:split;
    const tr=coat?tint[0]:1,tg=coat?tint[1]:1,tb=coat?tint[2]:1;
    for(let i=0,j=0;i<pos.length;i+=3,j++) {
      const k=tyre ? 1+(scale-1)*cache.k[j] : scale;
      const x=pos[i]*k,y=pos[i+1]*k,z=pos[i+2]+dz;
      const u=x*xx+y*xy+z*xz,v=x*yx+y*yy+z*yz;
      p[i]=ox+zoom*u; p[i+1]=oy-zoom*v; p[i+2]=x*zx+y*zy+z*zz+depthShift;
      const a=normals[i],b=normals[i+1],d=normals[i+2];
      let nx=a*xx+b*xy+d*xz,ny=a*yx+b*yy+d*yz,nz=a*zx+b*zy+d*zz;
      if(nz<0) { nx=-nx;ny=-ny;nz=-nz; }
      const key=Math.max(0,.745*ny-.47*nx+.474*nz);
      const edge=1-nz;
      const top=.88+.16*v;
      const warm=Math.max(0,.89*nx+.445*ny);
      const r=colors[i],g=colors[i+1],b0=colors[i+2];
      if(sport){
        // White key high and left, long coloured strips behind the shoulder.
        // Position-dependent grazing light reveals the rubber on both sides.
        const beam=bell((u-.35*v-light)*4.25);
        const atTop=Math.max(0,v);
        const e2=edge*edge;
        const contact=Math.max(.18,Math.min(1,2.2+v*1.95));
        let base=0, shine=0, colour=0;
        if(tyre){
          const ao=Math.min(1,g*5.31);
          const left=Math.max(0,ny*.71-nx*.65+nz*.18);
          const spec=bell((ny-.46+.28*nx-.18*v)*5.7)*bell((nx+.45)*1.85);
          const belt=Math.max(0,(keySide*u-.3)*1.41);
          const arc=bell((.73*v-.58*u-.67)*4.1);
          const polar=Math.max(0,.81*nx+.56*ny-.32*nz);
          const edgeReflect=Math.max(0,.96*nx-.27*ny);
          const strip=bell((v-.18*keySide*u-.35-light*.13)*6.4);
          const tintStrength=.85+.3*power+.45*energy;
          base=(.138+.44*key*key+.26*left+.21*atTop+.044*beam)*contact;
          shine=ao*(.14*spec+.057*left*left+.066*arc*(.27+nz)+.3*e2*left+.15*e2*atTop+.12*strip*belt+.107*beam*power*(1.1-nz))*contact;
          colour=ao*tintStrength*contact*(.17*polar*polar+.47*polar*polar*e2+.14*edgeReflect*edgeReflect*edgeReflect+.08*e2+.13*beam*power*edge+.115*belt*bell((v+.3)*3.7)+.028*warm*(1+v));
        } else {
          // Distant studio panels reflected in machined edges and caliper enamel.
          const rx=2*nz*nx-.56*u,ry=2*nz*ny-.59*v,rz=2*nz*nz-1;
          const keyStrip=bell((rx+.36+.44*ry)*6.6)*(.72+.28*rz);
          const topPanel=bell((ry-.74+.10*rx)*5.1);
          const bottom=bell((ry+.61+.17*rx)*12);
          const edgeStrip=bell((rx-.82+.12*ry)*7.8);
          const rimLight=bell((rx-.07-.15*ry)*15);
          const flash=.85*keyStrip+.91*topPanel+.63*bottom+.43*rimLight;
          const facing=Math.max(.2,1-.50*nx*nx-.42*ny*ny);
          const strength=Math.min(1,(r+g+b0)*.74);
          const shade=Math.min(1,.22+Math.max(0,z)*3.1);
          const depthFade=Math.min(1,.13+Math.max(0,z)*3.5);
          const caliper=brake&&r>g*2;
          if(caliper){
            base=.54+.48*key+.13*beam;
            shine=strength*(.23*flash*flash+.08*e2);
            colour=strength*(.154+.12*beam*power);
          }else if(brake){
            const metallic=bell((u+.36*v-.03)*10);
            base=.164+.116*key+.12*flash+.14*metallic;
            shine=strength*(.05*flash*flash+.035*metallic);
            colour=strength*(.047*warm+.032*beam*power);
          }else{
            const specular=flash*flash;
            const cut=(part.kind==='detail'?.33:1);
            const accent=part.kind==='cap'&&g<r;
            const reflect=Math.min(1,(r+g+b0)*.55)*cut;
            base=(.146+.39*key+.35*flash+.09*facing+.18*beam*power)*shade;
            shine=reflect*depthFade*(.367*specular+.28*e2*e2+.055*beam+.085*rimLight);
            colour=reflect*shade*(.38*edgeStrip+.16*warm*e2+.056*warm+.25*beam*power*(.72+.18*energy)+.087*bottom+.125*e2);
            if(accent){base=.92;colour=.18;}
          }
        }
        c[i]=255*(r*tr*base+.883*shine+colour*hue[0]);
        c[i+1]=255*(g*tg*base+.962*shine+colour*hue[1]);
        c[i+2]=255*(b0*tb*base+1.13*shine+colour*hue[2]);
        continue;
      }
      let lit,white,amber;
      if(tyre) {
        // Soft grazing light reveals the individual tread blocks.
        const side=Math.max(0,-.8*nx+.5*ny+.25*nz);
        const sheen=bell((ny-.48+.33*nx-.1*v)*5.5)*bell((nx+.45)*2.2);
        lit=(.32+.92*key+.35*side+.52*warm)*top;
        const ao=Math.min(1,g*5.7);
        white=(.082*sheen+.135*edge*edge*(.23+side)+.025*Math.max(0,v))*ao;
        amber=warm*warm*warm*(.045+.11*edge)*ao;
      } else {
        // Studio softboxes reflected in the clear coat. Offset by world space
        // position to keep broad flat spokes from appearing uniformly lit.
        const rx=2*nz*nx-.41*u,ry=2*nz*ny-.46*v,rz=2*nz*nz-1;
        const strip=bell((rx+.39+.42*ry)*5.5)*(.6+.4*rz);
        const ceiling=bell((ry-.71+.14*rx)*4.3);
        const floor=bell((ry+.63+.23*rx)*10.5);
        const gold=bell((rx-.84+.12*ry)*6.5);
        const highlight=strip+.8*ceiling+.48*floor+.43*gold;
        const fresnel=edge*edge*edge;
        const ao=Math.min(1,(r+g+b0)*.95);
        const spec=brake?.22:1;
        lit=(.27+.54*key+.17*warm+.37*highlight*spec+.13*fresnel)*top;
        white=ao*spec*(.19*highlight*highlight+.19*fresnel*(.32+key));
        amber=ao*spec*(.12*gold+.085*warm*fresnel);
      }
      if(power){
        const gleam=bell(4.7*(u-.34*v-light));
        const highlight=Math.max(0,.65*ny+.74*nx);
        amber+=power*((tyre?.12:.40)*gleam*(.30+.68*key)+.28*(highlight*highlight*highlight+.42*edge*edge));
      }
      c[i]=255*(r*tr*lit+white+amber);
      c[i+1]=255*(g*tg*lit+white+amber*.75);
      c[i+2]=255*(b0*tb*lit+white*1.04+amber*.43);
    }
    return cache;
  }

  function raster(p,c,ix) {
    const w=width,h=height,buffer=rgba,zbuf=depth;
    for(let t=0;t<ix.length;t+=3) {
      let a=3*ix[t],b=3*ix[t+1],d=3*ix[t+2],swap;
      if(p[a+1]>p[b+1]) {swap=a;a=b;b=swap;}
      if(p[b+1]>p[d+1]) {swap=b;b=d;d=swap;}
      if(p[a+1]>p[b+1]) {swap=a;a=b;b=swap;}
      const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[d],cy=p[d+1];
      const first=Math.max(0,Math.ceil(ay)),end=Math.min(h,Math.ceil(cy));
      if(first>=end) continue;
      const dx1=bx-ax,dy1=by-ay,dx2=cx-ax,dy2=cy-ay;
      const det=dx1*dy2-dx2*dy1;
      if(det===0) continue;
      const long=dx2/dy2,upper=dy1?dx1/dy1:0,lower=cy!==by?(cx-bx)/(cy-by):0;
      const ua=dy2/det,ub=-dx2/det,va=-dy1/det,vb=dx1/det;
      const z0=p[a+2],z1=p[b+2]-z0,z2=p[d+2]-z0;
      const zStep=ua*z1+va*z2;
      const r=c[a],g=c[a+1],blue=c[a+2];
      const r1=c[b]-r,r2=c[d]-r,g1=c[b+1]-g,g2=c[d+1]-g,b1=c[b+2]-blue,b2=c[d+2]-blue;
      for(let y=first;y<end;y++) {
        const dy=y-ay;
        const left=ax+dy*long,right=y<by?ax+dy*upper:bx+(y-by)*lower;
        const x0=Math.max(0,Math.ceil(det>0?left:right));
        const x1=Math.min(w,Math.ceil(det>0?right:left));
        if(x1<=x0) continue;
        const dx=x0-ax;
        let u=dx*ua+dy*ub, v=dx*va+dy*vb,z=z0+u*z1+v*z2;
        const stop=y*w+x1;
        for(let i=y*w+x0;i<stop;i++,z+=zStep,u+=ua,v+=va) {
          if(z<=zbuf[i]) continue;
          zbuf[i]=z;
          const o=i<<2,n=grain[i];
          buffer[o]=r+u*r1+v*r2+n;
          buffer[o+1]=g+u*g1+v*g2+n;
          buffer[o+2]=blue+u*b1+v*b2+n;
          buffer[o+3]=255;
        }
      }
    }
  }

  return function draw(parts,yaw=0,pitch=0,spin=0,split=0,tint=[1,1,1],rimScale=1,scene) {
    if(!canvas.width || !canvas.height) return;
    if(width!==canvas.width || height!==canvas.height) {
      width=canvas.width; height=canvas.height;
      bitmap=ctx.createImageData(width,height);
      rgba=bitmap.data;
      depth=new Float32Array(width*height);
      grain=new Int8Array(width*height);
      let seed=7907;
      for(let i=0;i<grain.length;i++) {
        seed=(Math.imul(seed,1664525)+1013904223)|0;
        grain[i]=seed>>30;
      }
    }
    depth.fill(-Infinity); rgba.fill(0);
    for(const part of parts) {
      const view=project(part,yaw,pitch,spin,split,tint,rimScale,scene?.[part.kind],scene?.sport);
      raster(view.p,view.c,part.indices);
    }
    ctx.putImageData(bitmap,0,0);
    // Material markings on the sidewall follow the same orthographic projection.
    const pose=scene?.tyre;
    if(pose){yaw=pose.yaw;pitch=pose.pitch;spin=pose.spin}
    const facing=Math.cos(yaw)*Math.cos(pitch);
    if(facing>.45 && (!scene||scene.lettering||scene.sport) && typeof ctx.save==="function"){
      const a=Math.sin(yaw),b=Math.cos(yaw),x=Math.sin(pitch),y=Math.cos(pitch);
      const zoom=width*(pose?.f??.832)/2;
      ctx.save();
      ctx.translate(width*(1+(pose?.x||0))*.5,height*(1-(pose?.y||0))*.5);
      ctx.scale(zoom,zoom);
      ctx.transform(b,-x*a,0,y,.350*a,.350*x*b);
      ctx.rotate(-spin);
      const radius=.809-(1-rimScale)*.39;
      ctx.scale(radius/413,radius/413);
      ctx.textAlign='center';ctx.textBaseline='middle';
      function arc(str,start,gap,font){
        ctx.save();ctx.rotate(start-(str.length-1)*gap*.5);ctx.font='bold '+font+'px Arial,sans-serif';
        for(const letter of str){
          ctx.fillStyle='rgba(0,0,0,.62)';ctx.fillText(letter,.8,-411);
          ctx.fillStyle='rgba(139,142,147,.30)';ctx.fillText(letter,0,-413);ctx.rotate(gap);
        }ctx.restore()
      }
      if(scene?.sport){
        ctx.globalAlpha*=Math.min(1,(facing-.45)/.154);
        function stamps(str,bottom,size,opacity){
          ctx.save();
          ctx.font='900 '+size+'px "Display","DejaVu Sans","Arial",sans-serif';
          const letters=[...str], advance=letters.map(ch=>(ctx.measureText(ch).width+.206*size)/413);
          const dir=bottom?-1:1;
          ctx.rotate((bottom?Math.PI:0)-dir*advance.reduce((a,b)=>a+b,0)/2);
          for(let j=0;j<letters.length;j++){
            const step=dir*advance[j]*.5;
            ctx.rotate(step);ctx.save();ctx.translate(0,-413);
            if(bottom)ctx.rotate(Math.PI);
            const ch=letters[j];
            ctx.fillStyle='rgba(0,0,0,.88)';ctx.fillText(ch,.8,2.6);
            ctx.globalAlpha*=opacity;
            ctx.fillStyle='rgb(234,240,251)';ctx.fillText(ch,-.4,-1.38);
            ctx.fillStyle='rgba(124,132,143,.61)';ctx.fillText(ch,0,0);
            ctx.restore();ctx.rotate(step);
          }
          ctx.restore()
        }
        stamps(scene.sport.name||'KHALID AMIN',false,44,.95);
        stamps('KHALID AMIN',true,30,.48);
        arc(rimScale===1?'275/50 R22':'275/60 R20',Math.PI/2,.046,21);arc('RADIAL   SUV',-Math.PI/2,.044,20);
      }else{
        arc('KHALID AMIN',0,.085,36);arc('TYRES',Math.PI,.1,37);arc(rimScale===1?'275/50 R22':'275/60 R20',Math.PI/2,.046,21);arc('RADIAL   SUV',-Math.PI/2,.044,20);
      }
      ctx.restore()
    }
  };
}
'use strict';
const BrandStage=(()=>{
 const tau=Math.PI*2,cos=Math.cos,sin=Math.sin;
 const names=['Pirelli','Bridgestone','Continental','Michelin','Dunlop'];
 const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.min(1,Math.max(0,x));
 const wrap=x=>(x%5+5)%5;
 const smooth=x=>x*x*(3-2*x);
 function glow(c,x,y,w,h,rgb,alpha){
   if(alpha<.002)return;
   c.save();c.translate(x,y);c.scale(w,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.36,'rgba('+rgb+','+(alpha*.35)+')');g.addColorStop(1,'rgba('+rgb+',0)');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function flare(c,x,y,r,p){
   if(p<.025)return;
   c.save();c.globalAlpha*=p;c.globalCompositeOperation='lighter';
   glow(c,x,y,r*1.36,r*.56,'247,137,31',.48);glow(c,x,y,r*2.2,r*.021,'255,177,83',.8);
   glow(c,x,y,r*.3,r*.27,'255,184,89',.62);glow(c,x,y,r*.075,r*.08,'255,251,206',1);c.restore()
 }
 // Project the rim of each raised emblem through an orthographic camera.
 function relief(c,o,b,u,light){
   const {x,y,rx,ry,rz,w,i}=o, h=w*b.face.height/b.face.width;
   const cy=cos(ry),sy=sin(ry),cx=cos(rx),sx=sin(rx);
   const depth=w*(i===0?.052:.047), px=depth*sy/cy,py=depth*sx/(cy*cx);
   c.save();c.translate(x,y);c.rotate(rz);
   c.transform(cy,0,sx*sy,cx,0,0);
   const plate=(image,z)=>c.drawImage(image,-w*.5+px*z,-h*.5+py*z,w,h);
   const steps=Math.max(3,Math.ceil(.84*Math.hypot(px,py)));
   c.globalAlpha=.46;plate(b.wall,1.14);c.globalAlpha=1;
   plate(b.lip,1.02);
   for(let j=steps-1;j>0;j--)plate(b.wall,j/steps);
   plate(b.lip,.18);plate(b.wall,.10);
   plate(b.face,0);
   if(i===0){
    c.save();c.globalAlpha=.67;plate(b.ink,-.12);c.restore();plate(b.ink,-.23)
   }
   if(light>.015)flare(c,w*(-.295+.19*cos(u*3+i)),-h*(i===0?.441:.323),w*.108,light);
   c.restore();
 }
 return {names,wrap,relief,glow}
})();
'use strict';
const NightDrive=(()=>{
 const {relief,glow,names}=BrandStage,pi=Math.PI,tau=pi*2,{min,max,cos,sin}=Math;
 const saturate=x=>min(1,max(0,x)),smooth=(x,a,b)=>{let t=saturate((x-a)/(b-a));return t*t*(3-2*t)},lerp=(a,b,x)=>a+(b-a)*x;
 // Tyre, illumination, alloy design and camera side. Wheel treatments are visual concepts.
 const cuts=[
   [[1,.075,.025],[.94,.815,.68],0, 1,.685],
   [[.78,.89,1.0],[.71,.77,.86],2,-1,.545],
   [[1,.41,.022],[.98,.724,.416],1, 1,.76],
   [[.018,.337,1],[.89,.939,1],0,-1,.64],
   [[1,.756,.028],[.54,.545,.54],2, 1,.512]
 ];
 const weight=[.84,1,.96,.97,.95];
 const rand=i=>{let x=Math.sin(i*971.073+316)*12817.44;return x-Math.floor(x)};
 function streak(c,x,y,r,rgb,alpha){
   if(alpha<=.01)return;
   c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='lighter';
   glow(c,x,y,r*.96,r*.29,rgb,.55);
   glow(c,x,y,r*1.4,r*.010,rgb,.76);
   glow(c,x,y,r*.5,r*.026,'255,229,173',.78);
   glow(c,x,y,r*.094,r*.08,'255,247,239',.7);c.restore()
 }
 function fade(c,w,h,a,b,p,colour='0,0,0'){
   const g=c.createLinearGradient(0,a*h,0,b*h);g.addColorStop(0,'rgba('+colour+',0)');g.addColorStop(1,'rgba('+colour+','+p+')');c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 function rig(canvas,assets){
  const raster=softwareWheel(canvas),tyre=Object.assign(makeTyre(),{kind:'tyre'}),parts=[];
  let prev='';
  function draw(c,w,h,id,t,opts={}){
   const tall=opts.portrait??(w/h<1.14), movie=!!opts.movie, album=movie&&tall;
   const control=opts.turn||0,main=opts.main??true;
   const [hue,metal,style,sign,angle]=cuts[id],rgb=hue.map(x=>Math.round(x*255)).join(',');
   const u=opts.clock??t;
   const arrival=1-smooth(t,0,.47),leaving=smooth(t,2.12,3);
   const smash=smooth(t,2.475,3),wake=max(arrival,leaving);
   const travel=smooth(t,.16,2.47);
   const cx=w*(opts.center??.5);
   const horizon=.606;
   const diameter=min(h*.647,w*.706);
   const floor=.928*h;
   const tilt=sign*(angle+.28*(.53-travel)-.15*arrival+.028*sin(3*t));
   const yaw=lerp(tilt,sign*1.575,smooth(t,2.19,2.968))+.36*arrival*sign+control;
   const pitch=-.095+.12*travel+.08*arrival-.13*smash;
   const spin=sign*(arrival*1.37-.50*(t-1.23)*.48-.91*smooth(t,1.77,2.65)-2.83*smash)+(opts.spin||0);
   const zoom=1+.07*(travel-.47)+.137*arrival+smash*(tall?2.52:2.83);
   const D=diameter*zoom;
   const x=cx+sign*diameter*(-.06*arrival+.045*(travel-.5))-(tall?0:.20*w)*smash;
   const y=floor-diameter*.5-D*.003+.024*diameter*arrival+(tall?.02:.036)*diameter*smash;
   const lh=cx,lHy=h*.137;
   c.save();
   c.fillStyle='#030509';c.fillRect(0,0,w,h);
   const bgH=max(h*.89,w*.505),bgW=bgH*2;
   const top=h*horizon-bgH*.594;
   const bgx=cx+diameter*.585-bgW*.778;
   c.drawImage(assets.sky,min(0,max(w-bgW,bgx)),top,bgW,bgH);
   const grad=c.createLinearGradient(0,top-2,0,top+.14*bgH);
   grad.addColorStop(0,'#030509');grad.addColorStop(1,'rgba(3,5,9,0)');
   c.fillStyle=grad;c.fillRect(0,0,w,max(0,top+.15*bgH));
   c.fillStyle='rgba(2,5,12,.26)';c.fillRect(0,0,w,h);
   const ground=h*horizon;
   c.save();c.globalCompositeOperation='overlay';c.fillStyle='rgba('+rgb+',.49)';c.fillRect(0,0,w,h);c.restore();
   glow(c,cx,ground,diameter*1.52,diameter*.85,rgb,.35);
   const beamShift=sin(u*1.73);
   c.save();c.globalCompositeOperation='lighter';
   for(let s of [-1,1]){
     const lx=cx+diameter*(.35+.065*beamShift*s)*s;
     glow(c,lx,ground,diameter*.51,diameter*.46,rgb,.36+.28*wake);
     glow(c,lx,ground+diameter*.28,diameter*.102,diameter*.44,rgb,.146+.21*wake);
     glow(c,lx,ground,diameter*.74,diameter*.028,rgb,.58);
   }
   // Long exposure racing lines, with the wheel in front of the track.
   for(let i=0;i<26;i++){
     const a=rand(i),s=rand(i+33),z=rand(i+200);
     const height=ground+diameter*((i%3===0?-.05:.042)*(s-.43));
     const bend=(.045+.22*wake)*diameter*(s-.43);
     c.beginPath();c.moveTo(-1,height-bend);
     c.bezierCurveTo(.36*w,height+bend*.24,.62*w,height-bend*.24,w+1,height+bend);
     c.lineWidth=max(.4,diameter*.004*z*z);
     c.strokeStyle='rgba('+((i%6===1)?'255,239,194':rgb)+','+((.06+.35*a)*(.59+.41*cos(4*u+7*i)))+')';c.stroke()
   }
   c.restore();
   streak(c,cx+diameter*(.58*beamShift+.35*sign),ground,diameter*.44,rgb,.84);
   streak(c,cx-diameter*.47,ground+diameter*.011,diameter*.27,rgb,.67);

   fade(c,w,h,tall?.485:.32,0,.64,'1,2,6');
   fade(c,w,h,tall?.795:.68,1,.94,'2,3,5');
   if(main){
     const badge=assets.badges[id],sz=min(w*.73,h*.74)*weight[id];
     const intro=1-.17*arrival;
     const ax=lh-(tall?0:.065*w)*arrival,ay=lHy-h*.04*arrival;
     c.save();c.globalAlpha=1-smooth(t,2.20,2.66);
     glow(c,ax,ay,sz*.74,sz*.216,'0,0,0',.94);
     glow(c,ax,ay,sz*.86,sz*.29,rgb,.13);
     const swing=-.14-.148*cos(travel*2.5)-.43*arrival;
     relief(c,{x:ax,y:ay,w:sz*intro,rx:.30+.055*travel,ry:swing,rz:-.052-.021*arrival,i:id},badge,u,0);
     const glint=smooth(t,.18,.8)-smooth(t,.85,1.4);
     streak(c,ax+sz*(-.45+.9*smooth(t,.3,1.45)),ay-sz*(.42*badge.face.height/badge.face.width),sz*.16,rgb,.88*glint);
     c.restore()
   }
   const p={yaw,pitch,spin,x:0,y:0,z:0,f:.857,power:.47+.34*wake,light:-1.5+2.9*smooth(t,.1,2.45)};
   const model=parts[style]||(parts[style]=[tyre,...makeRim(style)]);
   const stamp=[id,yaw.toFixed(4),pitch.toFixed(4),spin.toFixed(4),p.light.toFixed(3),canvas.width].join('/');
   if(stamp!==prev){
    const pose={sport:{hue,name:names[id].toUpperCase(),energy:.41+.56*wake}};
    for(const obj of model)pose[obj.kind]=p;
    raster(model,yaw,pitch,spin,0,metal,1,pose);prev=stamp
   }
   const full=D/p.f;
   // Reflection is split into rippled scan bands below the contact patch.
   if(smash<.53){
    const groundY=y+D*.499;
    c.save();c.translate(x,groundY);c.scale(1,-.63);
    const length=.33*full;
    for(let j=0;j<45;j++){
      const a=j/45,b=rand(j+12),slice=length/45;
      const offset=(.0027+.013*a)*(b-.5)*D*2;
      c.globalAlpha=.33*(1-a)*(.48+.52*b);
      c.drawImage(canvas,0,(.927-a*.33-.33/45)*canvas.height,canvas.width,canvas.height*.33/45,-full/2+offset,-(j+1)*slice,full,slice+.5)
    }
    c.restore();
    glow(c,x+sign*D*.23,groundY,D*.52,D*.078,rgb,.35);
    glow(c,x,groundY+D*.008,D*.623,D*.088,'0,0,0',.99);glow(c,x,groundY,D*.38,D*.027,'0,0,0',1);
   }
   c.save();
   c.globalCompositeOperation='lighter';
   // Catch the rim of the wheel with two moving light strips.
   const theta=u*3.55;
   for(const side of [-1,1]){
    const center=theta*.42+side*pi*.5;
    const R=D*(.487+.028*wake);
    for(let j=0;j<3;j++){
     c.beginPath();c.arc(x,y,R+j*.013*D,center-.94,center+.87);
     const g=c.createLinearGradient(x+R*cos(center-.94),y+R*sin(center-.94),x+R*cos(center+.87),y+R*sin(center+.87));
     const k=(.38+.38*wake)/(j+1);
     g.addColorStop(0,'rgba('+rgb+',0)');g.addColorStop(.41,'rgba('+rgb+','+k+')');g.addColorStop(1,'rgba('+rgb+',0)');
     c.strokeStyle=g;c.lineWidth=max(1,(.004-.0014*j)*D);c.stroke()
    }
    glow(c,x+R*cos(center),y+R*sin(center),D*.187,D*.189,rgb,.19+.34*wake)
   }
   c.restore();
   c.drawImage(canvas,x-full*.5,y-full*.5,full,full);
   const grazing=sin(.43+u*4.6);
   streak(c,x+D*.46*sign,y-D*.176*grazing,D*.21,rgb,.46+.2*cos(u*5));
   if(tall)fade(c,w,h,.924,1,.79,'2,3,5');
   if(!tall)fade(c,w,h,.795,1,.87,'1,3,5');
   c.save();c.globalCompositeOperation='lighter';
   const speed=1+wake*5;
   const amount=opts.slow?85:185;
   for(let i=0;i<amount;i++){
     const j=rand(i+390),side=i%2===0?-1:1,b=rand(i+1035);
     const a=(rand(501+i)+u*(.14+.14*b)+.19*leaving+.094*(1-arrival))%1;
     const ox=cx+side*diameter*(.257+a*(.28+j*.82));
     const oy=floor-diameter*(.011+b*a*(1.28-.32*a))+.23*diameter*a*a;
     const strength=(.21+.79*b)*(1-a)*(.74+wake*.26);
     c.strokeStyle='rgba('+(i%3?rgb:'255,227,180')+','+strength+')';c.lineWidth=max(.6,diameter*.0043*b);
     c.beginPath();c.moveTo(ox,oy);c.lineTo(ox+side*diameter*.011*b*speed,oy-diameter*.0065*j*speed);c.stroke()
   }
   c.restore();
   if(wake>.08){
     streak(c,x+sign*D*.30,y-D*.25,D*.30,rgb,wake*.81)
   }
   const wipe=max(smooth(t,2.80,2.991),1-smooth(t,0,.19));
   if(wipe>.0001){
    c.save();c.globalAlpha=wipe;
    c.fillStyle='rgb(7,8,13)';c.fillRect(0,0,w,h);
    glow(c,w*.5,h*.48,w*1.1,h*.33,rgb,.98);
    streak(c,w*.5,h*.48,w*1.5,rgb,1);
    c.restore()
   }
   c.restore()
  }
  return draw
 }
 return {rig,cuts}
})();
export { NightDrive, BrandStage };
