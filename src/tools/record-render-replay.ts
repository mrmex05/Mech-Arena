import {mkdirSync,writeFileSync} from "node:fs";
import {dirname} from "node:path";
import {MatchPhase} from "../domain/match.js";
import {SandboxMatchHost} from "../presentation/sandbox-host.js";
import {serializeReplay} from "../presentation/replay.js";
const seed=process.argv[2]??"0000000000000004",output=process.argv[3]??`replays/${seed}.render-replay.json`,host=new SandboxMatchHost(seed);host.command("resume");while(host.authoritativeStateForTest().phase!==MatchPhase.FINISHED)host.advance(1);mkdirSync(dirname(output),{recursive:true});const replay=host.exportReplay(),text=serializeReplay(replay);writeFileSync(output,text);console.log(JSON.stringify({seed,output,bytes:Buffer.byteLength(text),frames:replay.frames.length,streamHash:replay.streamHash}));
