import {join} from "node:path";
import {loadAssetManifest,validateAssetSet} from "../presentation/assets.js";
const root=join(process.cwd(),"assets"),manifest=loadAssetManifest(join(root,"mechs/manifest.json")),results=manifest.assets.map(a=>validateAssetSet(root,a));console.log(JSON.stringify({schemaVersion:manifest.schemaVersion,results},null,2));if(results.some(x=>x.status==="INVALID"))process.exitCode=1;
