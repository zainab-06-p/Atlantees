import {stage} from "./stage";
import {Vector3} from "@babylonjs/core";
const num=(v,d=0)=>typeof v==="number"?Math.max(-5000,Math.min(5000,v)):d;
const ink=(value,fallback="#f1f9ff")=>/^#[0-9a-f]{6}$/i.test(value)?value:fallback;
function dark(h,k=.7){
 return "#"+h.slice(1).match(/../g).map(a=>Math.round(parseInt(a,16)*k).toString(16).padStart(2,"0")).join("");
}

export function renderer(view,look,c,spatial){
 const three=spatial?stage({look,c}):null;
 const canvas=document.createElement("canvas");
 view.append(canvas);
 const ctx=canvas.getContext("2d");
 const pool=new Map(),mats=new Map(),counts=new Map();
 const sine=.84,cos=Math.sqrt(1-sine*sine);
 if(three){
   const {cam}=three;
   cam.maxZ=100;cam.mode=1;
   cam.orthoLeft=-5;cam.orthoRight=5;cam.orthoTop=3;cam.orthoBottom=-3;
   cam.position.set(0,24*sine,-24*cos);cam.setTarget(Vector3.Zero());
 }
 function resize(){
   const ratio=look.pixel?.55:Math.max(1,Math.min(2,view.clientWidth*devicePixelRatio/1000));
   canvas.width=Math.round(1000*ratio);canvas.height=Math.round(600*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
   three?.engine.resize()
 }
 resize();new ResizeObserver(resize).observe(view);
 function mesh(kind,x,y,w,d,h,color,angle=0){
   if(!mats.has(color)){
    if(mats.size>=160)color=mats.keys().next().value;
    else mats.set(color,three.mat(color,.09))
   }
   if(!pool.has(kind))pool.set(kind,[]);
   const arr=pool.get(kind),j=counts.get(kind)||0;
   const m=arr[j]??(arr[j]=three.shape(kind,null,mats.get(color),0,0,0,1,1,1));
   m.setEnabled(true);m.material=mats.get(color);m.rotation.y=angle;
   m.scaling.set(Math.max(.001,w/100),Math.max(.001,h/100),Math.max(.001,d/100/sine));
   m.position.set((x-500)/100,h/200+order/30000,(300-y)/100/sine);
   counts.set(kind,j+1)
 }
 function panel(x,y,w,h,color,r=6){
   ctx.beginPath();
   if(ctx.roundRect)ctx.roundRect(x,y,w,h,look.pixel?0:r);else ctx.rect(x,y,w,h);
   ctx.fillStyle=color;ctx.fill()
 }
 function text(x,y,t,size,color,maxWidth){
    ctx.font="bold "+Math.min(95,Math.max(10,num(size,21)))+"px "+(look.pixel?"monospace":"system-ui");
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=color;
    ctx.lineJoin="round";ctx.lineWidth=3;ctx.strokeStyle="#071322bf";
    const msg=String(t).slice(0,160);
    const width=Math.max(5,maxWidth||Math.min(x*2,2000-x*2));
    ctx.strokeText(msg,x,y,width);ctx.fillText(msg,x,y,width)
 }
 let order=0;
 function draw([op,x,y,a,b,d,e]){
   order++;
   if(op==="text"||op==="label")return text(x,y,a,b,ink(d));
   if(op==="button"){
    const tone=ink(e,"#207e75");
    panel(x,y+4,a,b,dark(tone),12);panel(x,y,a,b,tone,12);
    text(x+a/2,y+b/2,d,b*.42,"#ffffff",a-10);return;
   }
   if(op==="line"){
     const width=num(e,3);
     if(three){
       const dx=a-x,dy=(b-y)/sine;
       return mesh("box",(x+a)/2,(y+b)/2,Math.hypot(dx,dy),width,2,ink(d),Math.atan2(dy,dx))
     }
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.lineWidth=width;ctx.strokeStyle=ink(d);
     ctx.lineCap="round";ctx.stroke();return
   }
   if(op==="box"||op==="rect"){
     const flat=op==="rect",height=flat?1:num(d,15),col=ink(flat?d:e);
     if(three)return mesh("box",flat?x+a/2:x,flat?y+b/2:y,a,b,height,col);
     if(flat)return panel(x,y,a,b,col,look.toon?7:2);
     const rise=Math.min(65,height*.34);
     panel(x-a/2,y-b/2-rise,a,b+rise,dark(col),4);
     return panel(x-a/2,y-b/2-rise,a,b,col,5)
   }
   const round=op==="orb"||op==="circle",color=ink(round?b:d);
   const r=Math.max(.01,a),h=round?(op==="circle"?1:2*r):num(b,25);
   if(three)return mesh(op==="cone"?"cone":op==="orb"?"orb":"pole",x,y,r*2,r*2,h,color);
   ctx.beginPath();
   if(op==="cone"){
      ctx.moveTo(x-r,y);ctx.lineTo(x,y-h);ctx.lineTo(x+r,y);ctx.closePath()
   }else if(op==="cylinder"){
      panel(x-r,y-h*.38,2*r,h*.38+r*.43,dark(color));ctx.beginPath();
      ctx.ellipse(x,y-h*.38,r,r*.5,0,0,Math.PI*2)
   }else ctx.arc(x,y,r,0,Math.PI*2);
   if(op==="orb"&&!look.pixel){
     const v=ctx.createRadialGradient(x-r*.28,y-r*.36,0,x,y,r);v.addColorStop(0,"#ffffff");v.addColorStop(.31,color);v.addColorStop(1,dark(color,.56));ctx.fillStyle=v
   }else ctx.fillStyle=color;
   ctx.fill()
 }
 return commands=>{
    ctx.clearRect(0,0,1000,600);counts.clear();order=0;
    for(const command of commands)draw(command);
    if(three){
     for(const [kind,list] of pool)for(let i=counts.get(kind)||0;i<list.length;i++)list[i].setEnabled(false);
     three.scene.render()
    }
 }
}
