// Kitchen objects use countertop dimensions relative to a one-unit cup.
const T = window.THREE;
const material = (color, roughness = .55, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
function mesh(geometry, surface, parent, x = 0, y = 0, z = 0) {
  const part = new T.Mesh(geometry, surface);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}
function lathe(parent, profile, surface) {
  return mesh(new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)),64),surface,parent);
}
function tube(parent, points, width, surface) {
  const curve = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return mesh(new T.TubeGeometry(curve,18,width,6,false),surface,parent);
}
function oval(parent, surface, at, scale) {
  const part = mesh(new T.SphereGeometry(1,16,12),surface,parent,...at);
  part.scale.set(...scale);
  return part;
}
export function cloche(){
  const group=new T.Group(),metal=material(0xc89053,.26,.46),ceramic=material(0xe2ddbb,.30);
  lathe(group,[[0,-.34],[1.13,-.34],[1.52,-.20],[1.55,-.14],[1.45,-.11],[.96,-.23],[0,-.23]],ceramic);
  const lid=new T.Group();group.add(lid);
  lathe(lid,[[1.32,-.14],[1.33,-.06],[1.28,-.04],[1.22,.21],[1.08,.48],[.84,.70],[.57,.81],[.19,.87],[0,.87]],metal);
  oval(lid,material(0x6e442e,.35),[0,.99,0],[.14,.14,.14]);
  const lip=mesh(new T.TorusGeometry(1.28,.035,8,72),metal,lid,0,-.065,0);lip.rotation.x=-Math.PI/2;
  group.userData.animate=(time,action,age)=>{const lift=action==='lift'&&age<2?Math.sin(Math.PI*age/2):0;lid.position.y=.16+.52*lift+.045*Math.sin(time*.65);lid.rotation.z=-.08-lift*.12;};
  return group;
}
export function ingredient(kind) {
  const part = new T.Group();
  if (kind === 'wheat') {
    const grain=material(0xdbab55), stalk=material(0xb68b42);
    tube(part,[[0,-.82,0],[.02,-.1,0],[.09,.58,.01]],.012,stalk);
    for(let i=0;i<7;i++){
      for(const side of [-1,1]) {
        const y=-.30+i*.13, x=side*.085+i*.009;
        const kernel=oval(part,grain,[x,y,side*.018],[.066,.15,.052]); kernel.rotation.z=-side*.62;
        tube(part,[[x,y,0],[x+side*.095,y+.17,0],[x+side*.13,y+.29,-.018]],.005,stalk);
      }
    }
  } else if(kind === 'leaf') {
    const green=material(0x4e873a), vein=material(0x96ae55);
    green.side=T.DoubleSide;const pos=[],indices=[];
    for(let i=0;i<=20;i++){
      const t=i/20,y=t*1.35-.67, w=Math.sin(Math.PI*t)**.85*.39;
      pos.push(-w,y,-w*.29,0,y,.09*Math.sin(Math.PI*t),w,y,-w*.29);
      if(i>0){const a=(i-1)*3;indices.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals();mesh(geo,green,part);
    tube(part,[[0,-.78,0],[0,-.3,.065],[0,.1,.095],[0,.61,.01]],.012,vein);
    for(const side of [-1,1])for(let i=0;i<4;i++){const y=-.4+i*.19,w=Math.sin(Math.PI*(y+.67)/1.35)*.29;tube(part,[[0,y,.08],[side*w*.56,y+.085,.035],[side*w,y+.18,-.045]],.006,vein);}
  } else {
    const bean=material(0x60311e,.38);
    const body=oval(part,bean,[0,0,0],[.31,.47,.24]);body.rotation.z=.28;
    tube(part,[[-.12,-.39,.09],[-.10,-.16,.205],[.055,.10,.21],[.11,.36,.1]],.025,material(0x24130c));
  }
  return part;
}
