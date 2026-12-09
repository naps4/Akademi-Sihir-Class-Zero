export type Vec2 = {
  readonly x: number;
  readonly y: number;
};

export type TwoBoneIKResult = {
  readonly joint: Vec2;
  readonly end: Vec2;
};

export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value));
};

export const lerp = (a: number, b: number, t: number): number => {
  return a + (b - a) * t;
};

export const lerpVec2 = (a: Vec2, b: Vec2, t: number): Vec2 => {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
  };
};

export const smoothstep01 = (t: number): number => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

export const degToRad = (deg: number): number => {
  return (deg * Math.PI) / 180;
};

/**
 * Solves analytical 2-bone Inverse Kinematics in 2D space with:
 * - Maximum reach clamped strictly to 0.98 * (L1 + L2) to avoid hyperextension snaps/jitter
 * - Explicit pole lock based on `facing` when `options.limbType` is provided:
 *   * Knees (`leg`) always bend forward (`+facing`)
 *   * Elbows (`arm`) always bend downward/backward (`-facing`, `+Y`)
 */
export const solveTwoBoneIK = (
  root: Vec2,
  target: Vec2,
  length1: number,
  length2: number,
  bendDirection: 1 | -1 = 1,
  options?: {
    readonly limbType?: 'arm' | 'leg';
    readonly facing?: 1 | -1;
  },
): TwoBoneIKResult => {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);

  const minDist = Math.max(Math.abs(length1 - length2) + 0.5, 4);
  const maxDist = 0.98 * (length1 + length2);
  const dist = clamp(rawDist, minDist, maxDist);

  const baseAngle = rawDist > 0.0001 ? Math.atan2(dy, dx) : Math.PI / 2;
  const cosAngle1 = clamp(
    (length1 * length1 + dist * dist - length2 * length2) / (2 * length1 * dist),
    -1,
    1,
  );
  const offsetAngle = Math.acos(cosAngle1);

  const end: Vec2 =
    Math.abs(dist - rawDist) > 0.001
      ? {
          x: root.x + Math.cos(baseAngle) * dist,
          y: root.y + Math.sin(baseAngle) * dist,
        }
      : target;

  let resolvedBend: 1 | -1 = bendDirection;
  if (options?.limbType && options.facing) {
    const f = options.facing;
    const pole =
      options.limbType === 'leg'
        ? {x: f * 0.98, y: -0.2} // Knees always bend forward (and up in deep crouch)
        : {x: -f * 0.42, y: 0.91}; // Elbows always bend naturally back/down

    const midX = (root.x + end.x) * 0.5;
    const midY = (root.y + end.y) * 0.5;

    const aPlus = baseAngle + offsetAngle;
    const jPlusX = root.x + Math.cos(aPlus) * length1;
    const jPlusY = root.y + Math.sin(aPlus) * length1;

    const aMinus = baseAngle - offsetAngle;
    const jMinusX = root.x + Math.cos(aMinus) * length1;
    const jMinusY = root.y + Math.sin(aMinus) * length1;

    const dotPlus = (jPlusX - midX) * pole.x + (jPlusY - midY) * pole.y;
    const dotMinus = (jMinusX - midX) * pole.x + (jMinusY - midY) * pole.y;
    resolvedBend = dotPlus >= dotMinus ? 1 : -1;
  }

  const angle1 = baseAngle + resolvedBend * offsetAngle;
  const joint: Vec2 = {
    x: root.x + Math.cos(angle1) * length1,
    y: root.y + Math.sin(angle1) * length1,
  };

  return {joint, end};
};

export type FootLockSpec = {
  readonly floorY: number;
  readonly leftLocked?: boolean;
  readonly rightLocked?: boolean;
  readonly leftPlantX?: number;
  readonly rightPlantX?: number;
  readonly maxLegReach?: number;
};

/**
 * Enforces ground contact & algebraic foot-locking on a pose:
 * - Locked feet pin cleanly onto (plantX, floorY)
 * - No foot is ever allowed to sink below floorY
 * - Hip height adjusts safely if a locked foot would exceed maxLegReach
 */
export const enforceFootLock = (
  hip: Vec2,
  leftFoot: Vec2,
  rightFoot: Vec2,
  spec: FootLockSpec,
): {
  readonly hip: Vec2;
  readonly leftFoot: Vec2;
  readonly rightFoot: Vec2;
} => {
  const maxReach = spec.maxLegReach ?? 112;

  const pinnedLeft: Vec2 = spec.leftLocked
    ? {x: spec.leftPlantX ?? leftFoot.x, y: spec.floorY}
    : {x: leftFoot.x, y: Math.min(leftFoot.y, spec.floorY)};

  const pinnedRight: Vec2 = spec.rightLocked
    ? {x: spec.rightPlantX ?? rightFoot.x, y: spec.floorY}
    : {x: rightFoot.x, y: Math.min(rightFoot.y, spec.floorY)};

  // Ensure hip never pulls locked feet off the ground by exceeding leg reach
  let safeHipY = hip.y;
  const checkFoot = (foot: Vec2, isLocked?: boolean) => {
    if (!isLocked) {
      return;
    }
    const dx = Math.abs(foot.x - hip.x);
    if (dx < maxReach - 4) {
      const maxDy = Math.sqrt(Math.max(16, maxReach * maxReach - dx * dx));
      const minAllowedHipY = foot.y - maxDy;
      if (safeHipY < minAllowedHipY) {
        safeHipY = minAllowedHipY;
      }
    }
  };

  checkFoot(pinnedLeft, spec.leftLocked);
  checkFoot(pinnedRight, spec.rightLocked);

  return {
    hip: {x: hip.x, y: safeHipY},
    leftFoot: pinnedLeft,
    rightFoot: pinnedRight,
  };
};

/**
 * Computes algebraic foot-locked gait trajectory (stick-motion + C1 cubic Hermite).
 * During stance (phi < duty), foot offset decreases linearly at -cycleDistance * phi
 * so world position `hipX + relX` has time-derivative 0 (zero ground slide).
 */
export const computeLockedGaitFoot = (
  hipX: number,
  phase01: number,
  cycleDistance: number,
  duty: number,
  stepHeight: number,
  floorY: number,
  facing: 1 | -1 = 1,
  landOffsetForward = 52,
): {readonly foot: Vec2; readonly isStance: boolean} => {
  const phi = ((phase01 % 1) + 1) % 1;
  const swingDuty = 1 - duty;
  const stanceSpan = duty * cycleDistance;
  const toeOffForward = landOffsetForward - stanceSpan;

  if (phi < duty) {
    const relForward = landOffsetForward - phi * cycleDistance;
    return {
      foot: {
        x: hipX + facing * relForward,
        y: floorY,
      },
      isStance: true,
    };
  }

  // C1-continuous cubic Hermite swing matching exact stance velocity at toe-off & touchdown
  const s = (phi - duty) / swingDuty;
  const s2 = s * s;
  const s3 = s2 * s;
  const slope = -swingDuty * cycleDistance;

  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;

  const relForward =
    h00 * toeOffForward + h10 * slope + h01 * landOffsetForward + h11 * slope;
  const sinS = Math.sin(s * Math.PI);
  const lift = stepHeight * sinS * sinS;

  return {
    foot: {
      x: hipX + facing * relForward,
      y: floorY - lift,
    },
    isStance: false,
  };
};
