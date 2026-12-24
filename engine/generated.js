import {compile,controls,snapshot} from "./rules.mjs";
import {renderer} from "./draw";
import "./generated.css";

export default function generated({g,index,l,c,look,post,fail}){
 const spec=g.programs[l.program], run=compile(spec.source);
 const $=id=>document.getElementById(id);
 document.body.classList.add("generated");
 const view=$("stage");
 const draw=renderer(view,look,c,g.dimension==="3D");
 const overlay=document.createElement("div");
 overlay.id="frameUI";
 overlay.innerHTML='<div id="info"><strong></strong><span></span></div><div id="actions"></div><div id="direction"></div>';
 document.body.appendChild(overlay);
 const status=$("info").querySelector("span");
 $("info").querySelector("strong").textContent=c.objective;
 $("pause").textContent="Ⅱ";$("headline").textContent=c.name;
 $("note").textContent=c.objective;$("hint").textContent=spec.controls;
 const saved=g.checkpoint;
 const env={s:saved?.state||{},first:!saved||saved.enter,time:saved?.time||0,level:index+1,levels:g.layouts.length,seed:l.seed,dt:1/30};
 let held={},taps={},pointer={x:0,y:0,hold:false,tap:false};
 let paused=false,ended=false,previous=0,lastSave=0,lastData="";
 const checkpoint=()=>({state:env.s,time:env.time,enter:env.first});
 const save=()=>{
   const data=snapshot(env.s);
   if(data!==lastData){
    post({type:"checkpoint",checkpoint:checkpoint()});
    lastData=data;
   }
 };
 function pause(value){
   paused=value;
   $("veil").hidden=!value;
   pointer.hold=pointer.tap=false;held={};taps={};previous=0;
   if(value&&!env.first)save()
 }
 $("pause").onclick=()=>pause(true);
 $("resume").onclick=()=>pause(false);
 $("exit").onclick=()=>{ended=true;post({type:"exit",checkpoint:checkpoint()})};
 const retry=document.createElement("button");retry.textContent="Restart level";
 retry.onclick=()=>{ended=true;post({type:"restart"})};
 $("veil").append(retry);
 const keys={arrowup:"up",arrowdown:"down",arrowleft:"left",arrowright:"right",w:"up",a:"left",s:"down",d:"right"," ":"a",j:"a",k:"b",l:"c",i:"d","1":"a","2":"b","3":"c","4":"d"};
 function press(key){
   if(!held[key])taps[key]=true;
   held[key]=true;
 }
 function add(parent,key,label){
   const b=document.createElement("button");
   b.textContent=label;b.dataset.key=key;
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(key)};
   b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>held[key]=false;
   $(parent).append(b)
 }
 if(spec.directions)for(const [k,t] of Object.entries({up:"↑",left:"←",down:"↓",right:"→"}))add("direction",k,t);
 spec.buttons.forEach((t,j)=>add("actions","abcd"[j],t));
 const enabled=new Set([...overlay.querySelectorAll("button")].map(b=>b.dataset.key));
 window.addEventListener("keydown",e=>{
   const key=keys[e.key.toLowerCase()];
   if(e.key==="Escape"&&!e.repeat)pause(!paused);
   if(!paused&&enabled.has(key)){e.preventDefault();press(key)}
 });
 window.addEventListener("keyup",e=>held[keys[e.key.toLowerCase()]]=false);
 window.addEventListener("blur",()=>{held={};pointer.hold=false});
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&!ended)pause(true)});
 function position(e){
   const r=view.getBoundingClientRect();
   pointer.x=Math.max(0,Math.min(999.99,1000*(e.clientX-r.left)/r.width));
   pointer.y=Math.max(0,Math.min(599.99,600*(e.clientY-r.top)/r.height))
 }
 view.onpointerdown=e=>{
   position(e);view.setPointerCapture(e.pointerId);pointer.hold=pointer.tap=true;
 };
 view.onpointermove=e=>{if(!pointer.tap)position(e)};
 view.onpointercancel=view.onpointerup=()=>pointer.hold=false;
 function resize(){
   const w=innerWidth,h=innerHeight,top=$("info").offsetHeight+18;
   const bottom=enabled.size?Math.max($("actions").offsetHeight,$("direction").offsetHeight)+22:10;
   const width=Math.max(10,Math.min(w-12,(h-top-bottom)*5/3));
   Object.assign(view.style,{width:width+"px",height:width*.6+"px",left:(w-width)/2+"px",top:top+(h-top-bottom-width*.6)/2+"px"})
 }
 resize();window.addEventListener("resize",resize);
 new ResizeObserver(resize).observe($("info"));
 function frame(now){
   if(ended)return;
   if(!paused){
    try{
     env.dt=previous?Math.min(.06,(now-previous)/1000):1/30;previous=now;
     env.i=controls(held,taps,pointer);
     const active=pointer.tap||Object.keys(taps).length;
     const {commands,output,result}=run(env);
     env.time+=env.dt;env.first=false;
     pointer.tap=false;taps={};
     if(status.textContent!==output)status.textContent=output;
     draw(commands);
     if(result){
       ended=true;snapshot(env.s);
       post({type:"result",...result,checkpoint:result.win&&spec.carry?{state:env.s,time:0,enter:true}:null});
       return
     }
     if(active||now-lastSave>2000){save();lastSave=now}
    }catch(e){ended=true;fail(e);return}
   }
   requestAnimationFrame(frame)
 }
 if(g.surprise&&index===g.layouts.length-1&&!saved){
  $("note").textContent=c.beat+" "+c.objective;pause(true)
 }
 requestAnimationFrame(frame)
}
