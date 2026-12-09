import crustPhoto from "../assets/loaf-crust.webp";
import crumbPhoto from "../assets/loaf-crumb.webp";
// Both halves share the same cut boundary. Each has its own closed crust and crumb face.
const T=window.THREE;
const tau=Math.PI*2;
function hash(x,y){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
function grain(x,y){
  const ix=Math.floor(x),iy=Math.floor(y);
  let u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(ix,iy),hash(ix+1,iy),u),T.MathUtils.lerp(hash(ix,iy+1),hash(ix+1,iy+1),u),v);
}
function photograph(url,redraw,repeatX,repeatY){
  const texture=new T.TextureLoader().load(url,redraw);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;
  texture.repeat.set(repeatX,repeatY);return texture;
}
function geometry(pos,colors,uv,indices){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  if(colors)g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  if(uv)g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
function half(sign,crumb,map){
  const obj=new T.Group(),p=[],uvShell=[],col=[],index=[],cut=[],uv=[],faces=[];
  const rings=68,steps=114,brown=new T.Color("#9d4f23"),honey=new T.Color("#d8984a"),flour=new T.Color("#ead4a5"),coal=new T.Color("#5f301d"),color=new T.Color();
  for(let j=0;j<=rings;j++)for(let i=0;i<=steps;i++){
    const u=j/rings*Math.PI/2,a=i/steps*tau,x=sign*1.27*Math.sin(u),v=Math.cos(u);
    const top=Math.cos(a),z=.80*v*Math.sin(a);
    const coarse=grain(x*4+7,z*5+3),fine=grain(x*53+21,z*55+top*12);
    const slash=(x+.50*z-.24*z*z)*5.8,score=Math.exp(-Math.pow(Math.sin(slash)*3.2,2))*Math.max(0,top)**2*Math.min(1,(1.35-Math.abs(x))*3);
    const shape=1+.035*(coarse-.5)+.014*(fine-.5)-.145*score+.040*Math.exp(-Math.pow((Math.sin(slash)-.40)*4,2))*Math.max(0,top)**2;
    const y=v*(top>=0?.79*top:Math.max(-.19,.46*top))*shape;
    p.push(x,y,z*shape);uvShell.push((x+1.27)/2.54,i/steps);
    color.set("#e9c299").lerp(flour,.25*coarse).lerp(coal,.24*(1-coarse)).lerp(honey,.78*score);
    col.push(color.r,color.g,color.b);
    if(j&&i){const k=j*(steps+1)+i,l=k-steps-1;const idx=[l-1,k-1,k,l-1,k,l];index.push(...(sign>0?idx.reverse():idx));}
    if(!j){cut.push(0,y,z*shape);uv.push(.50+z*shape/1.7,(y+.20)/1.04);}
  }
  const capIndex=cut.length/3;cut.push(0,.19,0);uv.push(.5,.38);
  for(let i=0;i<steps;i++)faces.push(capIndex,sign>0?i:i+1,sign>0?i+1:i);
  const crust=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.026,vertexColors:true,roughness:.9,side:T.DoubleSide});
  obj.add(new T.Mesh(geometry(p,col,uvShell,index),crust),new T.Mesh(geometry(cut,null,uv,faces),crumb));return obj;
}
export function studioLoaf(root){
  const board=new T.Group();root.add(board);board.position.y=-.31;
  const c=document.createElement("canvas");c.width=512;c.height=256;const g=c.getContext("2d");
  g.fillStyle="#996c45";g.fillRect(0,0,512,256);
  for(let i=0;i<1500;i++){const y=hash(i,1)*256;g.strokeStyle=i%3?"rgba(68,39,21,.15)":"rgba(242,201,143,.22)";g.beginPath();g.moveTo(0,y);g.bezierCurveTo(162,y-12*hash(i,2),306,y+15*hash(i,4),512,y+3);g.stroke();}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.CylinderGeometry(1.72,1.68,.115,112),new T.MeshStandardMaterial({map,color:"#a77c59",roughness:.62}));plate.scale.z=.77;board.add(plate);
  const redraw=()=>window.kitchenPlayback?.redraw?.();
  const crustMap=photograph(crustPhoto,redraw,3.4,4.2),face=photograph(crumbPhoto,redraw,1.7,1.65);
  const crumb=new T.MeshStandardMaterial({map:face,bumpMap:face,bumpScale:.022,side:T.DoubleSide,roughness:.94});
  const loaf=new T.Group();loaf.rotation.y=-.24;loaf.position.y=.26;board.add(loaf);
  const halves=[half(-1,crumb,crustMap),half(1,crumb,crustMap)];loaf.add(...halves);
  const count=matchMedia("(max-width:720px)").matches?24:52;
  const crumbs=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:"#d0a668"}),count),dummy=new T.Object3D();board.add(crumbs);
  return (t,open)=>{
    halves.forEach((part,i)=>{const d=i?1:-1;part.position.x=d*(.008+open*.34);part.rotation.y=d*open*.68;});
    board.rotation.y=.055*Math.sin(t*.48);
    for(let i=0;i<count;i++){const a=i*2.4,r=.42+hash(i,9)*1.06,air=i<9?open*(.22+.13*Math.sin(t+i)):(0);
      dummy.position.set(r*Math.cos(a),.073+air,r*.72*Math.sin(a));dummy.rotation.set(i,i*.32,t*.06+i);dummy.scale.setScalar(.009+hash(i,7)*.013);dummy.updateMatrix();crumbs.setMatrixAt(i,dummy.matrix);}
    crumbs.instanceMatrix.needsUpdate=true;
  };
}
