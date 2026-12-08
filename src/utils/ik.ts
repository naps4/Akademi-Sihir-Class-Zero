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

export const degToRad = (deg: number): number => {
  return (deg * Math.PI) / 180;
};

/**
 * Solves analytical 2-bone Inverse Kinematics in 2D space.
 * @param root Origin joint (shoulder or hip)
 * @param target Desired end-effector position (hand or foot)
 * @param length1 Length of first bone (upper arm or thigh)
 * @param length2 Length of second bone (forearm or shin)
 * @param bendDirection +1 or -1 to choose elbow/knee bend side
 */
export const solveTwoBoneIK = (
  root: Vec2,
  target: Vec2,
  length1: number,
  length2: number,
  bendDirection: 1 | -1 = 1,
): TwoBoneIKResult => {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);

  const minDist = Math.abs(length1 - length2) + 0.001;
  const maxDist = length1 + length2 - 0.001;
  const dist = clamp(rawDist, minDist, maxDist);

  const baseAngle = Math.atan2(dy, dx);
  const cosAngle1 = clamp(
    (length1 * length1 + dist * dist - length2 * length2) / (2 * length1 * dist),
    -1,
    1,
  );
  const angle1 = baseAngle + bendDirection * Math.acos(cosAngle1);

  const joint: Vec2 = {
    x: root.x + Math.cos(angle1) * length1,
    y: root.y + Math.sin(angle1) * length1,
  };

  // Clamp end-effector cleanly if target is beyond max reach
  const endAngle = Math.atan2(dy, dx);
  const end: Vec2 =
    rawDist > maxDist
      ? {
          x: root.x + Math.cos(endAngle) * maxDist,
          y: root.y + Math.sin(endAngle) * maxDist,
        }
      : target;

  return {joint, end};
};
