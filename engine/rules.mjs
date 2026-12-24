// Interpret a closed expression/statement language. Acorn supplies only syntax.
// No native evaluation, dynamic dispatch, host objects or prototype lookups.
import {parse} from "acorn";

const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const bad=msg=>{throw new Error(msg)};
const obj=()=>Object.create(null);
const nodes=new Set(("Program BlockStatement EmptyStatement ExpressionStatement Literal Identifier VariableDeclaration VariableDeclarator IfStatement ForStatement ForOfStatement WhileStatement BreakStatement ContinueStatement FunctionDeclaration ReturnStatement ArrayExpression ObjectExpression Property AssignmentExpression UpdateExpression UnaryExpression BinaryExpression LogicalExpression ConditionalExpression CallExpression MemberExpression TemplateLiteral TemplateElement SequenceExpression").split(" "));
const math="abs min max round floor ceil sqrt hypot sin cos tan asin acos atan atan2 pow sign trunc log exp".split(" ");
const methods=["push","pop","shift","unshift","splice","slice","indexOf","includes"];
const drawing=["rect","circle","line","text","box","orb","cone","cylinder","label","button"];
const builtins=[...drawing,"win","lose","hud","rand","clamp","dist","pressed","hit","random","Number","String","Boolean",...math];
const scal=x=>x!==null&&typeof x==="object"?bad("Expected a number or string"):x;
function bounded(x){
 if(typeof x==="number"&&(!Number.isFinite(x)||Math.abs(x)>1e15))bad("Invalid number");
 if(typeof x==="string"&&x.length>1200)bad("String too long");
 return x
}
function key(x){
 if(typeof x!=="string"&&typeof x!=="number")bad("Invalid field name");
 const k=String(x);
 if(k.length>100||k.startsWith("__")||["constructor","prototype","toString","valueOf","toJSON"].includes(k))bad("Reserved field");
 return k
}
function assign(o,k,v){
 if(!o||typeof o!=="object"||Object.isFrozen(o))bad("Cannot assign "+k);
 if(Array.isArray(o)){
   if(k==="length"){
     if(!Number.isInteger(v)||v<0||v>600)bad("Array length limit");
   }else if(!/^(0|[1-9][0-9]*)$/.test(k)||+k>=600)bad("Array index limit")
 }
 o[k]=bounded(v);return v
}
function binary(op,a,b){
 if(op==="==="||op==="==")return op==="==="?a===b:a==null?b==null:a===b;
 if(op==="!=="||op==="!=")return !binary(op==="!=="?"===":"==",a,b);
 scal(a);scal(b);
 switch(op){
 case "+":return a+b;case "-":return a-b;case "*":return a*b;case "/":return a/b;case "%":return a%b;case "**":return a**b;
 case ">=":return a>=b;case "<=":return a<=b;case ">":return a>b;case "<":return a<b;
 case "&":return a&b;case "|":return a|b;case "^":return a^b;case "<<":return a<<b;case ">>":return a>>b;case ">>>":return a>>>b;
 default:bad("Unsupported operator "+op)
 }
}
export function snapshot(state){
 let size=0,items=0;
 function walk(x,d){
  if(++items>5000||d>14)bad("State is too large or cyclic");
  if(typeof x==="string")size+=x.length;
  if(x&&typeof x==="object"){
    for(const k of Object.keys(x)){size+=k.length;walk(x[k],d+1)}
  }
  if(size>20000)bad("State text limit exceeded")
 }
 walk(state,0);
 const raw=JSON.stringify(state);
 if(raw.length>48000)bad("Save limit exceeded");
 return raw
}

export function compile(source){
 if(typeof source!=="string"||source.length>30000)bad("Rule program must be under 30000 characters");
 const tree=parse(source,{ecmaVersion:2022,allowReturnOutsideFunction:true});
 const funcs=obj(),calls=new Set(),names=new Set(),declared=new Set();
 for(const f of tree.body)if(f.type==="FunctionDeclaration")funcs[key(f.id.name)]=f;
 let total=0;
 function inspect(n,d=0,parent=null){
   if(!n||typeof n!=="object")return;
   if(++total>12000||d>64)bad("Program too complex");
   if(n.type){
    if(!nodes.has(n.type)||n.async||n.generator||n.method||n.regex||n.bigint||n.optional||n.type==="Property"&&n.kind!=="init")bad("Unsupported syntax "+n.type);
    if(n.type==="Identifier"){
      key(n.name);
      if(!((parent.type==="Property"&&parent.key===n||parent.type==="MemberExpression"&&parent.property===n)&&!parent.computed))names.add(n.name);
    }
    if(n.type==="Literal")bounded(n.value);
    if(n.type==="VariableDeclarator")declared.add(n.id.name);
    if(n.type==="FunctionDeclaration"){
      if(parent!==tree||n.params.length>12)bad("Declare helper functions at the top level");
      n.params.forEach(p=>declared.add(p.name))
    }
    if(n.type==="MemberExpression"&&!n.computed)key(n.property.name);
    if(n.type==="CallExpression"){
      const c=n.callee;
      if(n.arguments.length>16)bad("Too many arguments");
      if(c.type==="Identifier"&&(builtins.includes(c.name)||own(funcs,c.name)))calls.add(c.name);
      else if(c.type==="MemberExpression"&&!c.computed&&
       (methods.includes(c.property.name)||c.object.name==="Math"&&[...math,"random"].includes(c.property.name))){}
      else bad("Unknown call "+(c.name||c.property?.name||"expression"))
    }
   }
   for(const v of Object.values(n))if(v&&typeof v==="object")inspect(v,d+1,n.type?n:parent);
 }
 inspect(tree);
 for(const k of names)if(!declared.has(k)&&!own(funcs,k)&&!builtins.includes(k)&&
 !["s","i","level","levels","dt","time","first","W","H","Math","seed","undefined","PI"].includes(k))bad("Unknown name "+k);
 if(!calls.has("win"))bad("Supply a reachable win(score) action");
 if(!names.has("i")&&!["pressed","hit","button"].some(k=>calls.has(k)))bad("Use interactive controls");
 return function frame(env){
   let budget=90000,depth=0,output="",result=null;
   const commands=[];
   const root={vars:Object.assign(obj(),env,{Math:Object.freeze({PI:Math.PI,E:Math.E}),PI:Math.PI,undefined:undefined,W:1000,H:600}),parent:null};
   const scope=parent=>({vars:obj(),parent});
   function resolve(ctx,k){
    for(let p=ctx;p;p=p.parent)if(own(p.vars,k))return p.vars;
    bad("Undeclared variable "+k)
   }
   function read(o,k){
    if(o==null)bad("Missing object for field "+k);
    return own(o,k)?o[k]:undefined
   }
   function ref(n,ctx){
    if(n.type==="Identifier")return [resolve(ctx,n.name),n.name];
    if(n.type!=="MemberExpression")bad("Invalid assignment");
    return [expr(n.object,ctx),key(n.computed?expr(n.property,ctx):n.property.name)]
   }
   function rand(){
    let r=(Math.imul(env.s._rng??(env.seed>>>0),1664525)+1013904223)>>>0;
    env.s._rng=r;return r/4294967296
   }
   function call(name,a){
    if(own(funcs,name)){
      if(++depth>12)bad("Function call depth limit");
      const f=funcs[name],next=scope(root);
      f.params.forEach((p,j)=>next.vars[p.name]=a[j]);
      const r=exec(f.body,next);depth--;return r?.value
    }
    a.forEach(scal);
    if(math.includes(name))return Math[name](...a);
    const [x,y,w,h]=a;
    const tapped=()=>env.i.tap&&env.i.x>=x&&env.i.x<x+w&&env.i.y>=y&&env.i.y<y+h;
    switch(name){
      case "String":return String(x);case "Number":return Number(x);case "Boolean":return !!x;
      case "random":case "rand":return a.length===0?rand():a.length===1?rand()*x:x+(y-x)*rand();
      case "clamp":return Math.min(w,Math.max(x,y));
      case "dist":return Math.hypot(x-w,y-h);
      case "pressed":return !!env.i.pressed[key(x)];
      case "hit":return tapped();
      case "win":case "lose":result??={win:name==="win",score:Math.round(Math.max(0,Math.min(1e8,Number(x)||0)))};return true;
      case "hud":output=String(x).slice(0,120);return;
    }
    if(commands.length>=600)bad("Too many drawing commands");
    const count={rect:4,box:4,line:4,circle:3,orb:3,cone:3,cylinder:3,text:2,label:2,button:4}[name];
    if(!count||a.length<count+1||a.slice(0,count).some(v=>!Number.isFinite(v)||Math.abs(v)>50000))bad("Invalid "+name+" coordinates or arguments");
    commands.push([name,...a]);return name==="button"?tapped():undefined;
   }
   function expr(n,ctx){
     if(--budget<0)bad("Rule steps per frame exceeded");
     const get=v=>expr(v,ctx);
     switch(n.type){
      case "Literal":return n.value;
      case "Identifier":return resolve(ctx,n.name)[n.name];
      case "MemberExpression":return read(...ref(n,ctx));
      case "ArrayExpression":if(n.elements.length>600)bad("Array limit");return n.elements.map(v=>v?get(v):null);
      case "ObjectExpression":{
        const o=obj();for(const p of n.properties)assign(o,key(p.computed?get(p.key):p.key.name??p.key.value),get(p.value));return o
      }
      case "TemplateLiteral":{
        let t=n.quasis[0].value.cooked;
        n.expressions.forEach((v,j)=>{t=bounded(t+scal(get(v))+n.quasis[j+1].value.cooked)});return t
      }
      case "UnaryExpression":{
        const v=get(n.argument);
        switch(n.operator){case "!":return !v;case "-":return bounded(-scal(v));case "+":return bounded(+scal(v));case "~":return ~scal(v);case "typeof":return typeof v;default:bad("Unsupported unary operation")}
        break;
      }
      case "BinaryExpression":return bounded(binary(n.operator,get(n.left),get(n.right)));
      case "LogicalExpression":{
       const x=get(n.left);return n.operator==="&&"?x&&get(n.right):n.operator==="||"?x||get(n.right):x??get(n.right)
      }
      case "ConditionalExpression":return get(n.test)?get(n.consequent):get(n.alternate);
      case "SequenceExpression":return n.expressions.map(get).at(-1);
      case "UpdateExpression":case "AssignmentExpression":{
       const [o,k]=ref(n.left||n.argument,ctx);
       if(o===root.vars&&own(env,k))bad("Do not reassign "+k);
       const v=read(o,k),op=n.operator;
       if(op==="++"||op==="--"){
         const next=assign(o,k,Number(scal(v))+(op==="++"?1:-1));return n.prefix?next:v
       }
       if(op==="||="||op==="&&="||op==="??=")return (op==="||="?!v:op==="&&="?v:v==null)?assign(o,k,get(n.right)):v;
       const b=get(n.right);return assign(o,k,op==="="?b:binary(op.slice(0,-1),v,b))
      }
      case "CallExpression":{
       const c=n.callee,a=n.arguments.map(get);
       if(c.type==="Identifier")return bounded(call(c.name,a));
       const k=c.property.name;
       if(c.object.name==="Math")return bounded(call(k,a));
       const arr=get(c.object);
       if(!Array.isArray(arr)||Object.isFrozen(arr)||!methods.includes(k))bad("Invalid array method");
       if(["slice","splice"].includes(k))a.slice(0,2).forEach(scal);
       if(["indexOf","includes"].includes(k))scal(a[1]);
       budget-=arr.length+1;
       const r=Array.prototype[k].apply(arr,a);
       if(arr.length>600)bad("Array capacity exceeded");return r
      }
      default:bad("Unsupported expression "+n.type)
     }
   }
   function exec(n,ctx){
    if(--budget<0)bad("Rule steps per frame exceeded");
    switch(n.type){
    case "Program":case "BlockStatement":{
     const next=n===tree?ctx:scope(ctx);
     for(const child of n.body){const r=exec(child,next);if(r)return r}
     break
    }
    case "VariableDeclaration":
     for(const v of n.declarations)ctx.vars[v.id.name]=v.init?expr(v.init,ctx):undefined;
     break;
    case "ExpressionStatement":expr(n.expression,ctx);break;
    case "IfStatement":{const part=expr(n.test,ctx)?n.consequent:n.alternate;return part&&exec(part,ctx)}
    case "ForStatement":case "WhileStatement":case "ForOfStatement":{
     const loop=scope(ctx);
     if(n.init)n.init.type==="VariableDeclaration"?exec(n.init,loop):expr(n.init,loop);
     const list=n.right?expr(n.right,ctx):null;
     if(n.right&&!Array.isArray(list))bad("Expected array in for-of");
     for(let j=0;list?j<list.length:!n.test||expr(n.test,loop);j++){
      if(list){
       const decl=n.left.declarations?.[0];
       if(decl)loop.vars[decl.id.name]=list[j];else assign(...ref(n.left,loop),list[j]);
      }
      const r=exec(n.body,loop);
      if(r?.type==="return")return r;
      if(r?.type==="break")break;
      if(n.update)expr(n.update,loop)
     }break
    }
    case "ReturnStatement":return {type:"return",value:n.argument?expr(n.argument,ctx):undefined};
    case "ContinueStatement":return {type:"continue"};
    case "BreakStatement":return {type:"break"};
    case "FunctionDeclaration":case "EmptyStatement":break;
    default:bad("Unsupported statement "+n.type)
    }
   }
   exec(tree,root);
   return {commands,output,result}
 }
}

export function controls(held={},pressed={},pointer={}){
 const input={x:0,y:0,hold:false,tap:false,...pointer,pressed:Object.freeze({...pressed})};
 for(const k of ["up","down","left","right","a","b","c","d"])input[k]=!!(held[k]||pressed[k]);
 return Object.freeze(input)
}
