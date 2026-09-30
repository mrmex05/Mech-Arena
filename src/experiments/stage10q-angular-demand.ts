import { normalizeAngleRadians } from "../arena/geometry.js";
import { MOVEMENT_CONFIG } from "../content/movement.js";
import { canonicalSha256 } from "../core/hashes.js";
import type { ArmorFacing } from "../domain/armor.js";
import { runStage10i, type Stage10iCapability, type Stage10iEventObservation, type Stage10iObservation, type Stage10iTerrain } from "./stage10i-facing-tactics.js";
import { runStage10p, type Stage10pResult, type Stage10pSpec } from "./stage10p-shared-authority.js";
import { STAGE10B_SPEEDS, STAGE10B_TURNS } from "./stage10b-flanking.js";
export const STAGE10Q_SCHEMA = "stage10q-angular-demand-v1" as const, STAGE10Q_RADII = Object.freeze([4, 5, 6, 8, 12, 16] as const), STAGE10Q_MINIMUM_RADIUS = 3.61, STAGE10Q_DELIVERY_FRACTION = .5, STAGE10Q_MINIMUM_ANGULAR_TRAVEL = Math.PI / 2, STAGE10Q_MINIMUM_DELIVERY_TICKS = 60;
export interface Stage10qSpec {
    readonly seed: string;
    readonly attackerCapability: Stage10iCapability;
    readonly terrain: Stage10iTerrain;
    readonly flank: "CW" | "CCW";
    readonly radius: number;
    readonly reverseRatio: 0 | .25 | .4 | .5;
}
export interface ExposureCombat {
    readonly volleys: number;
    readonly attacks: number;
    readonly hits: number;
    readonly armorDamage: number;
    readonly structureDamage: number;
    readonly destructions: number;
}
export interface Stage10qResult {
    readonly spec: Stage10qSpec;
    readonly theoretical: {
        readonly tangentialSpeed: number;
        readonly angularDemand: number;
        readonly defenderTurnCapability: number;
        readonly demandTurnRatio: number;
    };
    readonly physical: {
        readonly minimumRadius: number;
        readonly radiusValid: boolean;
        readonly meanRealizedRadius: number;
    };
    readonly qualification: {
        readonly requested: boolean;
        readonly routeConstructed: boolean;
        readonly routePathValid: boolean;
        readonly legacyValid: boolean;
        readonly challengeQualified: boolean;
        readonly delivered: boolean;
        readonly deliveryReason: string;
    };
    readonly realized: {
        readonly samples: number;
        readonly angularDisplacement: number;
        readonly mean: number;
        readonly median: number;
        readonly p90: number;
        readonly p99UsefulMaximum: number;
        readonly maximum: number;
        readonly overCapabilityTicks: number;
        readonly longestOverCapability: number;
    };
    readonly presentation: {
        readonly FRONT: number;
        readonly LEFT: number;
        readonly RIGHT: number;
        readonly REAR: number;
        readonly frontPercent: number;
        readonly sidePercent: number;
        readonly rearPercent: number;
        readonly error: {
            readonly mean: number;
            readonly median: number;
            readonly p90: number;
            readonly p95: number;
            readonly maximum: number;
            readonly above22_5: number;
            readonly above45: number;
            readonly above90: number;
            readonly above135: number;
        };
    };
    readonly exposure: {
        readonly any: boolean;
        readonly atLeast15: number;
        readonly atLeast30: number;
        readonly atLeast60: number;
        readonly longestSide: number;
        readonly longestRear: number;
        readonly longestNonFront: number;
        readonly transitions: Readonly<Record<string, number>>;
    };
    readonly budget: Stage10pResult["budget"];
    readonly movement: Stage10pResult["movement"];
    readonly exposureCombat: ExposureCombat;
    readonly rngDraws: number;
    readonly eventHash: string;
    readonly stateHash: string;
}
const pct = (v: number[], p: number) => { const a = [...v].sort((x, y) => x - y); if (!a.length)
    return 0; const n = (a.length - 1) * p, l = Math.floor(n), h = Math.ceil(n); return a[l]! + (a[h]! - a[l]!) * (n - l); }, mean = (v: number[]) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0, cap = (v: readonly {
    readonly id: string;
    readonly value: number;
}[], id: string) => v.find(x => x.id === id)?.value ?? 0;
export function theoreticalAngularDemand(attacker: Stage10iCapability, radius: number) { if (radius < STAGE10Q_MINIMUM_RADIUS)
    throw new Error(`Radius ${radius} violates physical minimum ${STAGE10Q_MINIMUM_RADIUS}`); const tangentialSpeed = cap(STAGE10B_SPEEDS, attacker) * MOVEMENT_CONFIG.speedUnitsPerRelativePoint, defenderTurnCapability = cap(STAGE10B_TURNS, "assault") * MOVEMENT_CONFIG.turnRadiansPerSecondPerRelativePoint, angularDemand = tangentialSpeed / radius; return { tangentialSpeed, angularDemand, defenderTurnCapability, demandTurnRatio: angularDemand / defenderTurnCapability }; }
export function stage10qDemandLevels() { return STAGE10Q_RADII.map(radius => ({ radius, ...theoreticalAngularDemand("light", radius) })); }
export function deliveredDemandQualified(input: {
    routeConstructed: boolean;
    routePathValid: boolean;
    samples: number;
    angularDisplacement: number;
    mean: number;
    theoretical: number;
}) { return input.routeConstructed && input.routePathValid && input.samples >= STAGE10Q_MINIMUM_DELIVERY_TICKS && input.angularDisplacement >= STAGE10Q_MINIMUM_ANGULAR_TRAVEL && input.mean >= input.theoretical * STAGE10Q_DELIVERY_FRACTION; }
export function lowestDemandCrossover<T extends { readonly theoretical: { readonly angularDemand: number }; readonly qualification: { readonly delivered: boolean } }>(results: readonly T[], predicate: (result: T) => boolean): number | null {
    return [...results].filter(x => x.qualification.delivered).sort((a, b) => a.theoretical.angularDemand - b.theoretical.angularDemand).find(predicate)?.theoretical.angularDemand ?? null;
}
const nonFront = (f: ArmorFacing) => f !== "FRONT";
export function runStage10q(spec: Stage10qSpec): Stage10qResult { const theoretical = theoreticalAngularDemand(spec.attackerCapability, spec.radius), pSpec: Stage10pSpec = { seed: spec.seed, firstCapability: spec.attackerCapability, secondCapability: "assault", terrain: spec.terrain, flank: spec.flank, reverseRatio: spec.reverseRatio, defenseModel: "PHYSICALLY_CONSTRAINED_FACING_DEFENSE", routeSource: "PRECONSTRUCTED_VALID_ANGULAR_ROUTE", recoveryMode: "SHARED_TURN_TRANSLATION_AUTHORITY", experimentalOrbitRadius: spec.radius }, base = runStage10p(pSpec), samples: Stage10iObservation[] = [], events: Stage10iEventObservation[] = []; const stage = runStage10i(pSpec, x => samples.push(x), x => events.push(x)); if (stage.eventHash !== base.eventHash || stage.stateHash !== base.stateHash || stage.rngDraws !== base.rngDraws)
    throw new Error("Stage 10Q observer changed execution");
    const ds = samples.filter(x => x.actorIndex === 1 && x.mode === "FACING_DEFENSE");
    const defenseTicks = new Set(ds.map(x => x.tick));
    const as = samples.filter(x => x.actorIndex === 0 && x.mode === "ANGULAR_ATTACK" && defenseTicks.has(x.tick));
    const rates: number[] = [];
    let angularDisplacement = 0, longest = 0, run = 0;
    for (let i = 1; i < as.length; i++) {
    const a = as[i - 1]!, b = as[i]!, d = Math.abs(normalizeAngleRadians(Math.atan2(b.actorPosition.y - b.targetPosition.y, b.actorPosition.x - b.targetPosition.x) - Math.atan2(a.actorPosition.y - a.targetPosition.y, a.actorPosition.x - a.targetPosition.x))), rate = d * 60;
    angularDisplacement += d;
    rates.push(rate);
    run = rate > theoretical.defenderTurnCapability ? run + 1 : 0;
    longest = Math.max(longest, run);
} const errors = ds.map(x => x.presentationError), meanRate = mean(rates), delivered = deliveredDemandQualified({ routeConstructed: base.qualification.constructed, routePathValid: base.qualification.pathValid, samples: rates.length, angularDisplacement, mean: meanRate, theoretical: theoretical.angularDemand }), ticks = base.presentation.FRONT + base.presentation.LEFT + base.presentation.RIGHT + base.presentation.REAR, transitions: Record<string, number> = {}; for (const w of base.windows) {
    const key = w.maximumFacing === "REAR" ? "FRONT_SIDE_REAR" : w.recoveredFront ? "FRONT_SIDE_FRONT" : "NON_FRONT_UNRESOLVED";
    transitions[key] = (transitions[key] ?? 0) + 1;
} const exposureEvents = events.filter(x => x.attackerIndex === 0 && x.targetIndex === 1 && x.targetNonFrontRun >= 15 && x.targetPresentationSector && nonFront(x.targetPresentationSector)), combat: ExposureCombat = { volleys: exposureEvents.filter(x => x.event.type === "WEAPON_GROUP_FIRED").length, attacks: exposureEvents.filter(x => x.event.type === "ATTACK_HIT" || x.event.type === "ATTACK_MISSED").length, hits: exposureEvents.filter(x => x.event.type === "ATTACK_HIT").length, armorDamage: exposureEvents.filter(x => x.event.type === "ARMOR_DAMAGED").reduce((s, x) => s + Number((x.event.payload as any).amountApplied ?? 0), 0), structureDamage: exposureEvents.filter(x => x.event.type === "STRUCTURE_DAMAGED").reduce((s, x) => s + Number((x.event.payload as any).amountApplied ?? 0), 0), destructions: exposureEvents.filter(x => x.event.type === "MECH_DESTROYED").length }; return { spec, theoretical, physical: { minimumRadius: STAGE10Q_MINIMUM_RADIUS, radiusValid: spec.radius >= STAGE10Q_MINIMUM_RADIUS, meanRealizedRadius: mean(as.map(x => x.distance)) }, qualification: { requested: true, routeConstructed: base.qualification.constructed, routePathValid: base.qualification.pathValid, legacyValid: base.legacyValid, challengeQualified: base.challengeQualified, delivered, deliveryReason: delivered ? "DELIVERED" : !base.qualification.constructed ? "ROUTE_NOT_CONSTRUCTED" : !base.qualification.pathValid ? "ROUTE_NOT_PATH_VALID" : rates.length < STAGE10Q_MINIMUM_DELIVERY_TICKS ? "INSUFFICIENT_DURATION" : angularDisplacement < STAGE10Q_MINIMUM_ANGULAR_TRAVEL ? "INSUFFICIENT_ANGULAR_TRAVEL" : "INSUFFICIENT_REALIZED_RATE" }, realized: { samples: rates.length, angularDisplacement, mean: meanRate, median: pct(rates, .5), p90: pct(rates, .9), p99UsefulMaximum: pct(rates, .99), maximum: Math.max(0, ...rates), overCapabilityTicks: rates.filter(x => x > theoretical.defenderTurnCapability).length, longestOverCapability: longest }, presentation: { FRONT: base.presentation.FRONT, LEFT: base.presentation.LEFT, RIGHT: base.presentation.RIGHT, REAR: base.presentation.REAR, frontPercent: ticks ? base.presentation.FRONT / ticks : 0, sidePercent: ticks ? (base.presentation.LEFT + base.presentation.RIGHT) / ticks : 0, rearPercent: ticks ? base.presentation.REAR / ticks : 0, error: { mean: mean(errors), median: pct(errors, .5), p90: pct(errors, .9), p95: pct(errors, .95), maximum: Math.max(0, ...errors), above22_5: errors.filter(x => x > Math.PI / 8).length, above45: errors.filter(x => x > Math.PI / 4).length, above90: errors.filter(x => x > Math.PI / 2).length, above135: errors.filter(x => x > 3 * Math.PI / 4).length } }, exposure: { any: base.windows.length > 0, atLeast15: base.windows.filter(x => x.duration >= 15).length, atLeast30: base.windows.filter(x => x.duration >= 30).length, atLeast60: base.windows.filter(x => x.duration >= 60).length, longestSide: base.presentation.longestSide, longestRear: base.presentation.longestRear, longestNonFront: Math.max(0, ...base.windows.map(x => x.duration)), transitions }, budget: base.budget, movement: base.movement, exposureCombat: combat, rngDraws: stage.rngDraws, eventHash: stage.eventHash, stateHash: stage.stateHash }; }
export function stage10qHash(v: unknown) { return canonicalSha256(v); }
