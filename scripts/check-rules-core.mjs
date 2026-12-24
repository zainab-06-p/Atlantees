// The same interpreter runs here and in the offline player.
import {compile,controls,snapshot} from "../engine/rules.mjs";
export function check({source,buttons,directions,count,start=1,seed=1,tests,carry}){
 const run=compile(source);
 const keys=["a","b","c","d"].slice(0,buttons.length);
 if(directions)keys.push("up","right","down","left");
 for(let j=0;j<4;j++){
   const k="abcd"[j];
   if(!keys.includes(k)&&new RegExp("\\bi\\."+k+"\\b").test(source))throw Error("Undeclared input i."+k)
 }
 let last={};
 for(let level=start;level<start+count;level++){
  const env={s:{},i:controls(),first:true,dt:1/30,time:0,seed,level,levels:start+count-1};
  const steps=tests[level-start].trim().split(";").map(s=>s.trim()).filter(Boolean);
  const realtime=steps[0]==="live";
  if(realtime)steps.shift();
  if(!steps.length)throw Error("Provide test inputs for level "+level);
  let frames=0,finished=false,interactive=false;
  const live={...env,s:carry?last:{}};
  const initial=run(live);
  if(initial.result)throw Error("Level "+level+" finishes immediately");
  live.first=false;live.time=live.dt;
  for(const step of steps){
    const m=/^(?:(\d+)\s*,\s*(\d+)|([a-z]+))(?:\\*(\d+))?$/.exec(step);
    if(!m||m[3]&&m[3]!=="wait"&&!keys.includes(m[3]))throw Error("Unknown playtest action "+step.slice(0,30));
    const amount=Number(m[4]||1);
    if(frames+amount>900||amount<1)throw Error("Use 1-900 frames per test");
    const key=m[3];
    for(let f=0;f<amount;f++){
      frames++;
      live.i=key?controls({[key]:true},f?{}:{[key]:true}):controls({},{},{tap:!f,hold:true,x:+m[1],y:+m[2]});
      const idle={...live,s:JSON.parse(snapshot(live.s)),i:controls()};
      const outcome=run(live);live.time+=live.dt;
      if(!interactive){
        const neutral=run(idle);
        interactive=snapshot(idle.s)!==snapshot(live.s)||JSON.stringify(outcome)!==JSON.stringify(neutral);
      }
      if(outcome.result){
        if(!outcome.result.win)throw Error("Level "+level+" test loses after "+step);
        finished=true;break;
      }
    }
    if(finished)break;
  }
  if(!interactive)throw Error("Test input did not affect the game at level "+level);
  if(!finished&&!realtime)throw Error("Level "+level+" test never wins. Balance tasks and costs, check coordinates and initial resources. Final state "+snapshot(live.s).slice(0,130));
  if(carry&&finished)last=live.s;
  const first=run(env);
  if(first.result)throw Error("Level "+level+" ends on the first frame");
  if(!first.commands.length)throw Error("Draw the playable scene every frame");
  const state=snapshot(env.s);
  const targets=first.commands.filter(c=>c[0]==="button").map(([,x,y,w,h])=>[x+w/2,y+h/2]);
  const trials=[...keys.map(k=>controls({},{[k]:true})),...[...targets,[500,300],[200,200],[800,400],[80,100],[600,490],[360,240],[500,100],[100,440]].map(([x,y])=>controls({},{},{tap:true,hold:true,x,y}))];
  env.first=false;env.time=1/30;
  const simulate=i=>{
    const s=JSON.parse(state);
    const result=run({...env,s,i});return snapshot(s)+JSON.stringify(result);
  };
  const baseline=simulate(controls());
  let responds=false;
  for(const t of trials)if(simulate(t)!==baseline)responds=true;
  for(let j=0;j<45;j++){
    env.time+=env.dt;
    env.i=j%4===0?trials[(j/4)%trials.length]:controls();
    const saved=snapshot(env.s);
    const out=run(env);
    if(j%4===0&&!responds){
      const s=JSON.parse(saved);
      const idle=run({...env,s,i:controls()});
      responds=JSON.stringify(idle)!==JSON.stringify(out)||snapshot(s)!==snapshot(env.s)
    }
    if(out.result)break;
  }
  snapshot(env.s);
  if(!responds&&!/\b(?:tap|hold|hit|button)\b/.test(source))throw Error("No response to enabled controls on level "+level);
 }
}
