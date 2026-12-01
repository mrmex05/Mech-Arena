import { createReadStream, existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { STAGE13D_DEFAULT_CONFIGURATION } from "../presentation/sandbox-host.js";
import {ContinuousMatchLoop} from "../presentation/continuous-match-loop.js";
import { serializeReplay } from "../presentation/replay.js";
import { loadAssetManifest, validateAssetSet } from "../presentation/assets.js";

const host=new ContinuousMatchLoop(process.argv[2],STAGE13D_DEFAULT_CONFIGURATION),port=Number(process.env.MECH_SANDBOX_PORT??4173);let accumulator=0,last=performance.now();
setInterval(()=>{const now=performance.now();accumulator+=(now-last)/1000*host.playbackSpeed()*host.tickRate();last=now;const ticks=Math.min(host.tickRate()*4,Math.floor(accumulator));if(ticks>0){host.advance(ticks);accumulator-=ticks;}},16);
const types:Record<string,string>={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".map":"application/json"};
const assetRoot=join(process.cwd(),"assets"),manifest=loadAssetManifest(join(assetRoot,"mechs/manifest.json")),assetResponse={...manifest,validation:manifest.assets.map(a=>validateAssetSet(assetRoot,a))};
const joinToken=process.env.MECH_JOIN_TOKEN;
createServer((request,response)=>{const url=new URL(request.url??"/","http://localhost");if(url.pathname==="/api/join"){
  const reply=(status:number,result:string)=>{response.writeHead(status,{"content-type":"application/json"});response.end(JSON.stringify({result}));};
  if(request.method!=="POST"){reply(405,"post-required");return;}
  if(!joinToken || joinToken.length<32){reply(503,"token-unconfigured");return;}
  if(request.headers.authorization!=="Bearer "+joinToken){reply(401,"unauthorized");return;}
  const chunks:Buffer[]=[];let bytes=0;
  request.on("data",(chunk:Buffer)=>{bytes+=chunk.length;if(bytes<=2048)chunks.push(chunk);});
  request.on("end",()=>{if(bytes>2048){host.ingress.rejected++;reply(413,"oversize");return;}
    let input:unknown;try{input=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{input=null;}
    const result=host.submit(input);reply(result==="accepted"?201:result==="rate-limit"?429:result==="invalid"?400:409,result);
  });return;
}if(url.pathname==="/api/frame"){response.setHeader("content-type","application/json");response.end(JSON.stringify({...host.frame(),adapterReady:(joinToken?.length??0)>=32}));return;}if(url.pathname==="/api/assets"){response.setHeader("content-type","application/json");response.end(JSON.stringify(assetResponse));return;}if(url.pathname==="/api/replay"&&request.method==="GET"){response.setHeader("content-type","application/json");response.setHeader("content-disposition",`attachment; filename=${host.frame().current.seed}.render-replay.json`);response.end(serializeReplay(host.exportReplay()));return;}if(url.pathname==="/api/replay"&&request.method==="POST"){let body="";request.on("data",c=>body+=String(c));request.on("end",()=>{try{host.loadReplay(body);response.end("ok");}catch(error){response.statusCode=400;response.end(error instanceof Error?error.message:"bad replay");}});return;}if(url.pathname==="/api/command"&&request.method==="POST"){let body="";request.on("data",c=>body+=String(c));request.on("end",()=>{try{const data=JSON.parse(body) as {command:string,value?:unknown};host.command(data.command,data.value);response.end("ok");}catch(error){response.statusCode=400;response.end(error instanceof Error?error.message:"bad command");}});return;}if(url.pathname==="/favicon.ico"){response.statusCode=204;response.end();return;}const file=url.pathname.startsWith("/assets/")?join(process.cwd(),url.pathname.slice(1)):url.pathname==="/app.js"?join(process.cwd(),"dist/src/presentation/browser/app.js"):url.pathname.endsWith(".js")?join(process.cwd(),"dist/src/presentation",url.pathname.slice(1)):join(process.cwd(),"sandbox",url.pathname==="/"?"index.html":url.pathname.slice(1));if(!existsSync(file)){response.statusCode=404;response.end("not found");return;}response.setHeader("content-type",types[extname(file)]??(file.endsWith(".png")?"image/png":"application/octet-stream"));if(file.endsWith(".html"))response.end(readFileSync(file));else createReadStream(file).pipe(response);}).listen(port,"127.0.0.1",()=>console.log(`Visual combat sandbox: http://127.0.0.1:${port}`));
