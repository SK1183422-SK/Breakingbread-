import {studioLoaf} from "./studio-loaf";
const T=window.THREE;

// The six tabletop arrangements use the same scale, camera and warm studio light.
const tau = Math.PI * 2;
const noise = i => ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;
const smooth = t => t*t*(3-2*t);
function surfaceNoise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),a=smooth(x-ix),b=smooth(y-iy);
  const k=ix+iy*97;
  return (noise(k)*(1-a)+noise(k+1)*a)*(1-b)+(noise(k+97)*(1-a)+noise(k+98)*a)*b;
}
const material = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .48, ...options });
const metal = (color) => material(color, { metalness: .85, roughness: .24 });
const clay = material("#eadec9"), brass = metal("#ba8650"), steel = metal("#c7c4b9");
const green = material("#26483e"), coffee = material("#382017"), wood = material("#965533");
const leafGreen = material("#55752b"), tomato = material("#b53216"), cream = material("#f7dd9c");
const glass = material("#e2f0e6", { transparent: true, opacity: .20, depthWrite: false, metalness: .18, roughness: .12, side: T.DoubleSide });

function mesh(parent, geometry, surface, x=0, y=0, z=0) {
  const object = new T.Mesh(geometry, surface);
  object.position.set(x,y,z); parent.add(object); return object;
}
function group(parent, x=0, y=0, z=0) {
  const object = new T.Group(); object.position.set(x,y,z); parent.add(object); return object;
}
function lathe(parent, profile, surface, x=0, y=0, z=0) {
  return mesh(parent, new T.LatheGeometry(profile.map(([r,h]) => new T.Vector2(r,h)),64), surface,x,y,z);
}
function oval(parent, surface, x,y,z, sx,sy,sz) {
  const obj=mesh(parent,new T.SphereGeometry(1,28,18),surface,x,y,z);
  obj.scale.set(sx,sy,sz);return obj;
}
function tube(parent, points, radius, surface) {
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return mesh(parent,new T.TubeGeometry(line,40,radius,8,false),surface);
}
function disk(parent,r,h,surface,x=0,y=0,z=0) {
  return mesh(parent,new T.CylinderGeometry(r,r,h,64),surface,x,y,z);
}
function ring(parent,r,t,surface,x=0,y=0,z=0) {
  const obj=mesh(parent,new T.TorusGeometry(r,t,14,72),surface,x,y,z);obj.rotation.x=Math.PI/2;return obj;
}
function flecked(base, shades, count, seed=1) {
  const tile=document.createElement("canvas");tile.width=tile.height=256;
  const ctx=tile.getContext("2d");ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
  for(let i=0;i<count;i++){
    const n=i+seed;ctx.fillStyle=shades[i%shades.length];
    ctx.beginPath();ctx.ellipse(noise(n)*256,noise(n+81)*256,.35+noise(n+20)*2,.45+noise(n+78)*1.7,noise(n+28)*3,0,tau);ctx.fill();
  }
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
  return material("#ffffff",{map,roughness:.8});
}
function dial(parent,x,y,z){
  const obj=group(parent,x,y,z);const face=disk(obj,.19,.075,brass);face.rotation.x=Math.PI/2;
  const inner=disk(obj,.151,.081,clay,0,0,.014);inner.rotation.x=Math.PI/2;
  for(let i=0;i<9;i++){const a=(i/8-.5)*4.3;oval(obj,coffee,.112*Math.sin(a),.112*Math.cos(a),.061,.011,.012,.008);}
  tube(obj,[[0,0,.068],[.055,.074,.068]],.009,coffee);
}
function plate(parent,x,z,r=1){
  const p=lathe(parent,[[.01,0],[.60,.005],[.72,.045],[.95,.095],[1,.14],[.975,.165],[.77,.12],[.58,.06],[.01,.055]],clay,x,0,z);p.scale.setScalar(r);return p;
}
function beans(parent, count, falling=false) {
  const beanGeo=new T.SphereGeometry(1,14,10);
  const grains=new T.InstancedMesh(beanGeo,material("#572d1a"),count);parent.add(grains);
  const groove=new T.InstancedMesh(beanGeo,coffee,count);parent.add(groove);
  const obj=new T.Object3D();
  function update(time){
    for(let i=0;i<count;i++){
      const r=Math.sqrt(noise(i+33))*(falling?.34:.48),a=i*2.4;
      const y=falling?.55+(1-(noise(i+18)+time*.56)%1)*.99:.18+noise(i+55)*.27;
      obj.position.set(Math.cos(a)*r,y,Math.sin(a)*r);
      obj.rotation.set(i*.53+(falling?time*.8:0),i,i*.17);
      obj.scale.set(.091,.052,.063);obj.updateMatrix();grains.setMatrixAt(i,obj.matrix);
      obj.translateY(.045);obj.scale.set(.069,.013,.014);obj.updateMatrix();groove.setMatrixAt(i,obj.matrix);
    }
    grains.instanceMatrix.needsUpdate=groove.instanceMatrix.needsUpdate=true;
  }
  grains.frustumCulled=groove.frustumCulled=false;update(0);return update;
}
function grinder(root) {
  const machine=group(root,0,-.12,0);
  lathe(machine,[[0,-1.23],[.77,-1.23],[.82,-1.17],[.8,-1.03],[.68,-.96],[0,-.96]],green);
  lathe(machine,[[.48,-1],[.62,-.94],[.62,-.65],[.53,-.49],[.54,.12],[.51,.24],[.44,.27]],steel);
  ring(machine,.58,.035,brass,0,-.84);ring(machine,.49,.04,brass,0,.22);
  lathe(machine,[[.22,.22],[.25,.42],[.57,.78],[.60,1.03],[.57,1.055],[.54,.8],[.22,.47]],glass);
  ring(machine,.59,.025,steel,0,1.04);
  lathe(machine,[[.2,.24],[.26,.24],[.26,.45],[.22,.48]],brass);
  const hopper=group(machine,0,.50);beans(hopper,matchMedia("(max-width:720px)").matches?32:60);const rain=group(machine,0,.30);const fall=beans(rain,matchMedia("(max-width:720px)").matches?8:14,true);
  dial(machine,0,-.26,.54);
  tube(machine,[[-.23,-.05,.41],[-.22,-.06,.74],[-.22,-.20,.85]],.12,brass);
  const catchCup=group(machine,-.23,-.91,.60);
  lathe(catchCup,[[0,0],[.25,0],[.29,.04],[.36,.51],[.34,.53],[.29,.45],[.24,.06],[0,.05]],green);
  return (t)=>fall(t);
}
function pourOver(root){
  const stand=group(root,-.35,-1.12,.10);
  lathe(stand,[[.01,0],[.59,0],[.64,.07],[.54,.49],[.29,.65],[.28,.76],[.29,.8],[.31,.78],[.33,.67],[.58,.49]],glass);
  const brew=lathe(stand,[[0,.05],[.56,.05],[.50,.40],[0,.40]],coffee);
  ring(stand,.31,.065,wood,0,.68);
  lathe(stand,[[.15,.79],[.23,.83],[.65,1.41],[.62,1.46],[.20,.90]],clay);
  for(let i=0;i<28;i++){const a=i*tau/28; tube(stand,[[.23*Math.cos(a),.86,.23*Math.sin(a)],[.48*Math.cos(a+.05),1.19,.48*Math.sin(a+.05)],[.63*Math.cos(a+.10),1.41,.63*Math.sin(a+.10)]],.012,clay);}
  disk(stand,.49,.025,coffee,0,1.30);
  const kettle=group(root,1.06,.66,-.10);kettle.rotation.z=.39;kettle.scale.setScalar(.77);
  lathe(kettle,[[0,-.54],[.51,-.53],[.61,-.4],[.58,.11],[.44,.39],[.37,.43],[0,.43]],steel);
  ring(kettle,.4,.028,brass,0,.4);oval(kettle,green,0,.5,0,.12,.10,.12);
  tube(kettle,[[.43,.26,0],[.86,.37,0],[.95,.03,0],[.57,-.30,0]],.07,green);
  tube(kettle,[[-.4,-.24,0],[-.69,-.19,0],[-.92,.25,0],[-1.32,.40,0]],.068,steel);
  const spout=new T.Vector3(-1.32,.40,0),tip=new T.Vector3(),bed=new T.Vector3(),direction=new T.Vector3(),up=new T.Vector3(0,1,0);
  const water=mesh(root,new T.CylinderGeometry(.019,.012,1,12),material("#c49453",{roughness:.14}));
  const drip=tube(stand,[[0,.80,0],[0,.6,0],[.006,.22,0]],.015,material("#704727"));
  return t=>{
    kettle.rotation.z=.39+.095*Math.sin(t*1.35);
    kettle.updateMatrix();tip.copy(spout).applyMatrix4(kettle.matrix);
    bed.set(tip.x-.13,.19+.004*Math.sin(t*11),tip.z);
    water.position.copy(tip).lerp(bed,.5);
    direction.subVectors(tip,bed);water.scale.y=direction.length();water.quaternion.setFromUnitVectors(up,direction.normalize());
    brew.scale.y=.65+.40*(.5-.5*Math.cos(t*.8));drip.scale.x=1+Math.sin(t*12)*.12;
  };
}
function sip(root,studio=false){
  const cup=group(root,-.43,-.58,.22);plate(cup,0,0,1.00);
  lathe(cup,[[.01,.08],[.35,.08],[.49,.19],[.60,.63],[.6,.82],[.57,.85],[.54,.8],[.48,.36],[.34,.16],[.01,.16]],green);
  tube(cup,[[.52,.67,.0],[.89,.76,.0],[1.00,.52,.0],[.86,.30,.0],[.48,.24,.0]],.071,green);
  disk(cup,.546,.026,material("#ae7339"),0,.761);ring(cup,.53,.014,cream,0,.78);
  const swirl=[];for(let i=0;i<38;i++){const a=i*.16,r=.27-i*.005;swirl.push([r*Math.cos(a),.78,r*Math.sin(a)*.65]);}tube(cup,swirl,.014,clay);
  if(studio)root.remove(cup);
  const cake=group(root,studio?0:.86,-.59,studio?0:-.36);if(studio)cake.scale.setScalar(1.65);cake.rotation.y=-.42;plate(cake,0,0,.81);
  const layers=[];const sponge=flecked("#704329",["#ac734b","#422815","#895334"],3700);
  const cocoa=flecked("#74412b",["#382015","#ac7551"],7800);
  for(let i=0;i<5;i++){const layer=mesh(cake,new T.BoxGeometry(.89,i===4?.035:.155,.79),i===4?cocoa:i%2?clay:sponge,0,.17+i*.145,0);layers.push(layer);}
  return (t,open)=>layers.forEach((layer,i)=>{layer.position.y=.17+i*(.145+open*.148);});
}
function knead(root){
  const board=group(root,0,-.74);const slab=lathe(board,[[0,-.12],[1.58,-.12],[1.61,-.07],[1.61,-.015],[1.57,0],[.01,0]],wood);slab.scale.z=.83;
  const dough=oval(board,flecked("#ddae73",["#c39562","#e9cb9c","#f5e0b3"],4500),-.12,.15,.10,.83,.30,.65);
  const rolling=group(board,.02,.68,-.16);rolling.rotation.z=Math.PI/2;rolling.rotation.x=.24;
  lathe(rolling,[[0,-1.45],[.085,-1.45],[.10,-1.22],[.08,-.97],[.24,-.93],[.255,-.84],[.255,.84],[.24,.93],[.08,.97],[.10,1.22],[.085,1.45],[0,1.45]],wood);
  ring(rolling,.248,.017,brass,0,-.83);ring(rolling,.248,.017,brass,0,.83);
  const grains=new T.BufferGeometry(),points=[];for(let i=0;i<155;i++)points.push((noise(i)-.5)*2.3,noise(i+43)*.96,(noise(i+81)-.5)*1.2);
  grains.setAttribute("position",new T.Float32BufferAttribute(points,3));const dust=new T.Points(grains,new T.PointsMaterial({color:"#fff2d6",size:.022}));board.add(dust);
  return t=>{const wave=Math.sin(t*1.7);rolling.position.z=-.14+wave*.32;rolling.position.y=.56+.04*Math.cos(t*3.4);rolling.rotation.y=.30+wave*.8;dough.scale.y=.29+.025*wave;dust.position.y=.13*Math.cos(t*1.7);};
}
function bakedRim(parent){
  const geometry=new T.TorusGeometry(1.18,.152,32,240),pos=geometry.attributes.position;
  const colors=[],color=new T.Color(),gold=new T.Color("#dca259"),baked=new T.Color("#965827"),charred=new T.Color("#3a2417");
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(y,x);
    const broad=surfaceNoise(x*4+8,y*4+16),spots=surfaceNoise(x*27+37,z*23+y*19);
    const heat=spots*.67+broad*.33;
    const r=1+.023*Math.sin(5*a)+.013*Math.cos(9*a)+.021*(broad-.5);
    pos.setXYZ(i,x*r,y*r,z*(.82+.70*broad)+.02*Math.sin(a*9)+.012*spots);
    color.copy(gold).lerp(baked,broad*.62).lerp(charred,Math.min(1,Math.max(0,(heat-.59)*5.8)));
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const rim=mesh(parent,geometry,material("#ffffff",{vertexColors:true,roughness:.94}),0,.086,0);rim.rotation.x=Math.PI/2;
}
function basilLeaf(parent,x,y,z,angle){
  const g=group(parent,x,y,z);g.rotation.y=angle;g.rotation.z=.11*Math.sin(angle);
  const positions=[],indices=[];
  for(let i=0;i<=14;i++){
    const u=i/14,w=.10*Math.sin(Math.PI*u)**.85,h=.085*Math.sin(Math.PI*u);
    for(const side of [-1,0,1])positions.push(side*w,h*(side?.42:1)+.015*Math.cos(u*Math.PI),.42*u-.21);
    if(i)for(let s=0;s<2;s++){const k=i*3+s;indices.push(k-3,k,k-2,k,k+1,k-2);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  mesh(g,geo,material("#50702c",{side:T.DoubleSide}));tube(g,[[0,.015,-.21],[0,.085,0],[0,-.012,.21]],.004,material("#819441"));
}
function bake(root,studio=false){
  const hearth=group(root,0,-.43,-1.25);
  if(!studio){
  const cavity=new T.Shape();cavity.moveTo(-1.18,0);cavity.absellipse(0,0,1.18,.96,Math.PI,0,true,0);cavity.closePath();
  mesh(hearth,new T.ShapeGeometry(cavity,48),material("#38241e",{side:T.DoubleSide}),0,0,-.15);
  mesh(hearth,new T.BoxGeometry(2.84,.16,.76),material("#744c3b"),0,-.08,.06);
  // Tapered firebrick voussoirs pick up the light from inside the oven.
  for(let i=0;i<15;i++){
    const shape=new T.Shape(),a=i*Math.PI/15+.009,b=(i+1)*Math.PI/15-.009;
    shape.moveTo(1.17*Math.cos(a),.94*Math.sin(a));shape.lineTo(1.44*Math.cos(a),1.20*Math.sin(a));
    shape.lineTo(1.44*Math.cos(b),1.20*Math.sin(b));shape.lineTo(1.17*Math.cos(b),.94*Math.sin(b));shape.closePath();
    mesh(hearth,new T.ExtrudeGeometry(shape,{depth:.34,bevelThickness:.022,bevelSize:.023,bevelSegments:2}),material(["#7f4632","#965b40","#70402e","#a56847"][i%4]));
  }
  const flames=group(hearth,0,.02,.04);
  for(let i=0;i<8;i++){
    const flame=lathe(flames,[[.01,0],[.11,.05],[.13,.18],[.075,.39],[.018,.53],[.001,.58]],material(i%2?"#eb7429":"#ffb240",{emissive:"#f67013",emissiveIntensity:.65}),-.80+i*.21,0,-.04);
    flame.rotation.z=.18*Math.sin(i);
  }
  }
  const pizza=group(root,0,-.32,.32);pizza.rotation.x=.14;
  const crust=flecked("#d79850",["#93592d","#633d23","#e2ad66","#4d2a15"],9000), board=group(pizza);
  disk(board,1.49,.085,wood,0,-.18);mesh(board,new T.BoxGeometry(.33,.08,1.25),wood,0,-.18,-1.47);
  disk(pizza,1.27,.14,crust,0,-.025);bakedRim(pizza);
  const sauce=disk(pizza,1.14,.045,flecked("#bb4020",["#8c2d17","#c45327","#af341d","#d16b31"],12000),0,.105);
  const cheese=group(pizza,0,.145),basil=group(pizza,0,.20);
  const cheeseSurface=flecked("#f4d7a1",["#d6a96c","#f4ddb2","#dfb77b"],2400);
  for(let i=0;i<11;i++){const a=i*2.40,r=.91*Math.sqrt((i+.7)/11);const m=oval(cheese,cheeseSurface,Math.cos(a)*r,0,Math.sin(a)*r,.19+noise(i)*.075,.047,.13+noise(i+43)*.065);m.rotation.y=i;
    const p=m.geometry.attributes.position;for(let j=0;j<p.count;j++){const k=1+.16*Math.sin(3*Math.atan2(p.getZ(j),p.getX(j))+i)+.08*Math.sin(7*Math.atan2(p.getZ(j),p.getX(j)));p.setXYZ(j,p.getX(j)*k,p.getY(j),p.getZ(j)*k);}m.geometry.computeVertexNormals();}
  for(let i=0;i<7;i++){const a=i*2.40+.71,r=.82*Math.sqrt((i+.5)/7);basilLeaf(basil,Math.cos(a)*r,0,Math.sin(a)*r,i*.93);}
  return (t,open)=>{pizza.rotation.y=.24+Math.sin(t*.76)*.25;sauce.position.y=.105+.18*open;cheese.position.y=.145+.49*open;basil.position.y=.20+.85*open;
    hearth.children.at(-1)?.children.forEach((f,i)=>{f.scale.y=.50+.25*Math.sin(t*4+i)+.12*Math.cos(t*7.1+i);f.rotation.z=.16*Math.sin(t*2+i);});};
}
function serve(root){
  const dish=group(root,0,-.66);plate(dish,0,0,1.52);
  const pasta=group(dish,0,.24);const noodle=material("#ba7728",{roughness:.38}),red=material("#9d321b");
  // Flat ribbons with twisted edges retain their width as the visitor turns the plate.
  for(let j=0;j<22;j++){
    const pos=[],idx=[];const layers=84;
    for(let i=0;i<=layers;i++){const u=i/layers,a=u*tau*(1.7+noise(j)*.9)+j*1.88;
      const radius=.25+.57*Math.sin(Math.PI*u)+.07*Math.cos(3*a+j);
      const y=.04+.42*(1-u)+.10*Math.sin(a*2+j);
      for(const side of [-1,1]){const r=radius+side*.064;pos.push(r*Math.cos(a),y+side*.032*Math.cos(a*2),r*Math.sin(a));}
      if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();noodle.side=T.DoubleSide;mesh(pasta,geo,noodle);
  }
  for(let i=0;i<15;i++){const a=i*2.4,r=.74*Math.sqrt(i/15);oval(pasta,red,r*Math.cos(a),.38-.14*r,r*Math.sin(a),.13,.05,.10);}
  for(let i=0;i<4;i++){const leaf=oval(pasta,leafGreen,.1*Math.sin(i),.48,.1*Math.cos(i),.09,.023,.20);leaf.rotation.y=i*1.55;}
  const fork=group(dish,.10,1.12,.03);fork.rotation.z=-.26;
  lathe(fork,[[.013,.39],[.046,.44],[.04,.58],[.08,1.10],[.075,1.21],[.016,1.23]],steel);
  for(let i=0;i<4;i++){const x=(i-1.5)*.045;tube(fork,[[x,-.15,0],[x,.22,0],[x*.9,.32,0],[0,.46,0]],.012,steel);}
  tube(fork,[[-.07,.26,0],[0,.29,0],[.07,.26,0]],.034,steel);
  for(let j=0;j<6;j++){
    const pos=[],idx=[];
    for(let i=0;i<=64;i++){
      const u=i/64,a=u*tau*1.65+j,r=.10+.22*u*u;
      for(const side of [-1,1])pos.push((r+side*.035)*Math.cos(a),.17-.83*u+.025*j+side*.018,(r+side*.035)*Math.sin(a));
      if(i){const k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1);}
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    mesh(fork,g,noodle);
  }
  return t=>{dish.rotation.y=.18+Math.sin(t*.45)*.16;fork.rotation.y=t*.68;fork.position.y=1.08+.055*Math.sin(t*.85);};
}
const recipes=KITCHEN_SITE==="studio"?[studioLoaf,root=>bake(root,true),root=>sip(root,true)]:KITCHEN_SITE==="coffee"?[grinder,pourOver,sip]:[knead,bake,serve];
window.buildKitchenModels=()=>recipes.map(build=>{
  const root=new T.Group();
  return {root,animate:build(root)};
});
