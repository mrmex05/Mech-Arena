import assert from "node:assert/strict";
import test from "node:test";
import { aggregateCertificationDiagnostics, runCertificationDiagnosticMatch } from "../../src/diagnostics/combat-baseline-certification.js";
import { experimentalMatchConfiguration, observeFacingMatch } from "../../src/reporting/facing-integration.js";

test("certification diagnostics are deterministic and observational",()=>{const a=runCertificationDiagnosticMatch("0000000000000000"),b=runCertificationDiagnosticMatch("0000000000000000");assert.equal(a.gameplay.eventHash,b.gameplay.eventHash);assert.equal(a.gameplay.finalStateHash,b.gameplay.finalStateHash);assert.equal(a.gameplay.rngDrawCount,b.gameplay.rngDrawCount);assert.equal(a.diagnosticHash,b.diagnosticHash);assert.equal(aggregateCertificationDiagnostics([a]).analysisHash,aggregateCertificationDiagnostics([b]).analysisHash);});
test("sparse certification removes nonparticipants after activation and completes",()=>{const result=observeFacingMatch(experimentalMatchConfiguration("00000000c0b00006",["medium-generalist","assault-brawler"]),2);assert.notEqual(result.finishReason,"HARD_TIMEOUT");assert.deepEqual(result.builds,["medium-generalist","assault-brawler"]);});
test("facing-directed static rejection does not regenerate an equivalent route loop",()=>{const result=runCertificationDiagnosticMatch("00000000000002a3");assert.ok(result.diagnostic.combatants.every(c=>c.equivalentReplans<3));assert.equal(result.gameplay.finishReason,"COMBAT_VICTORY");});
