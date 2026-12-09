import React from 'react';
import {clamp} from '../utils/ik';
import {
  StickmanRigFrame,
  type RigRenderContext,
  type StickmanRigProps,
} from './stickmanShared';

const renderNadiaHead = (ctx: RigRenderContext) => {
  const {p, headCenterCanon, canonHeadAngle, resolvedExpression, isBWImpactSilhouette, silhouetteColor} = ctx;
  const s = p.headRadius / 25;
  const isShock = resolvedExpression === 'shock' || resolvedExpression === 'panic';
  const hairBase = isBWImpactSilhouette ? silhouetteColor : '#5c3a28';
  const hairShade = isBWImpactSilhouette ? silhouetteColor : '#4a2e1f';
  const hairStroke = isBWImpactSilhouette ? 'none' : '#291a12';

  return (
    <g transform={`translate(${headCenterCanon.x.toFixed(2)}, ${headCenterCanon.y.toFixed(2)}) rotate(${canonHeadAngle.toFixed(2)}) scale(${s})`}>
      {/* Tidy low bun behind head */}
      <path
        d="M -21 -10 C -34 -14 -40 1 -34 15 C -30 22 -22 20 -20 12 Z"
        fill={hairShade}
        stroke={hairStroke}
        strokeWidth={1.3}
      />

      {/* Smooth chestnut-brown hair crown with neat layered bangs above eye line */}
      <path
        d="M -27 15 C -29 -13 -22 -36 0 -37 C 21 -38 28 -19 26 9 L 22 4 L 20 -11 L 13 -13 L 7 -9 L 1 -13 L -6 -9 L -13 -12 L -19 -2 L -20 15 Z"
        fill={hairBase}
        stroke={hairStroke}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />

      {/* Subtle layered front bang strand accents */}
      {!isBWImpactSilhouette ? (
        <>
          <path
            d="M -14 -31 C -4 -28 6 -27 16 -22 M -13 -12 C -9 -18 -6 -22 -2 -26 M 1 -13 C 4 -18 8 -22 12 -24"
            fill="none"
            stroke={hairShade}
            strokeWidth={1.2}
            strokeLinecap="round"
          />

          {/* Eyes */}
          {isShock ? (
            <>
              <ellipse cx={6} cy={-3} rx={4.2} ry={3.8} fill="#f8fafc" />
              <circle cx={6.6} cy={-3} r={1.8} fill="#0f766e" />
              <ellipse cx={19} cy={-3} rx={3.8} ry={3.5} fill="#f8fafc" />
              <circle cx={19.4} cy={-3} r={1.8} fill="#0f766e" />
              <ellipse cx={12} cy={10} rx={4.2} ry={2.6} fill="#ef4444" stroke="#f8fafc" strokeWidth={0.8} />
            </>
          ) : (
            <>
              <path d="M 1 -3.5 Q 5.5 0.5 10 -3 Q 5.5 -6 1 -3.5 Z" fill="#e2e8f0" />
              <path d="M 15 -3 Q 19 -0.5 23 -3.5 Q 19 -6 15 -3 Z" fill="#e2e8f0" />
            </>
          )}

          {/* Sleek thin wireframe glasses (no filled neon boxes) */}
          <g fill="none" stroke="#e2e8f0" strokeWidth={1.15} strokeLinejoin="round" strokeLinecap="round">
            <rect x={0.2} y={-7} width={10.8} height={7.2} rx={1.8} />
            <rect x={14.2} y={-7} width={10.2} height={7.2} rx={1.8} />
            <line x1={11} y1={-3.6} x2={14.2} y2={-3.6} />
            <line x1={-6.5} y1={-4.8} x2={0.2} y2={-4.0} />
          </g>
        </>
      ) : null}
    </g>
  );
};

const renderNadiaTorso = (ctx: RigRenderContext) => {
  const {neckVLeft, neckVRight, chestVTip, chestMidPt, tsCollar} = ctx;
  return (
    <g>
      <path
        d={`M ${neckVLeft.x.toFixed(2)} ${neckVLeft.y.toFixed(2)} L ${chestVTip.x.toFixed(2)} ${chestVTip.y.toFixed(2)} L ${neckVRight.x.toFixed(2)} ${neckVRight.y.toFixed(2)} Z`}
        fill="#f8fafc"
        stroke="#cbd5e1"
        strokeWidth={0.9}
      />
      <path
        d={`M ${neckVLeft.x.toFixed(2)} ${neckVLeft.y.toFixed(2)} L ${(chestVTip.x - 2).toFixed(2)} ${chestVTip.y.toFixed(2)} M ${neckVRight.x.toFixed(2)} ${neckVRight.y.toFixed(2)} L ${(chestVTip.x + 2).toFixed(2)} ${chestVTip.y.toFixed(2)}`}
        fill="none"
        stroke="#eab308"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <polygon
        points={`${(chestMidPt.x - 6.5).toFixed(1)},${(tsCollar.center.y + 4).toFixed(1)} ${chestMidPt.x.toFixed(1)},${(tsCollar.center.y + 8).toFixed(1)} ${(chestMidPt.x - 6.5).toFixed(1)},${(tsCollar.center.y + 12).toFixed(1)}`}
        fill="#0f172a"
      />
      <polygon
        points={`${(chestMidPt.x + 6.5).toFixed(1)},${(tsCollar.center.y + 4).toFixed(1)} ${chestMidPt.x.toFixed(1)},${(tsCollar.center.y + 8).toFixed(1)} ${(chestMidPt.x + 6.5).toFixed(1)},${(tsCollar.center.y + 12).toFixed(1)}`}
        fill="#0f172a"
      />
      <circle cx={chestMidPt.x} cy={tsCollar.center.y + 8} r={2} fill="#1e293b" />
    </g>
  );
};

const renderNadiaSkirt = (ctx: RigRenderContext) => {
  const {tsHip, bodyProfile, leftLegCanon, rightLegCanon, hipY, isBWImpactSilhouette, silhouetteColor} = ctx;
  const avgLegY = Math.max(18, (leftLegCanon.joint.y + rightLegCanon.joint.y) * 0.5 - hipY);
  const skirtLen = clamp(avgLegY * 0.56, 22, 30);
  const skirtTopCenter = tsHip.center;
  const skirtBotCenter = {x: skirtTopCenter.x + skirtLen * 0.08, y: skirtTopCenter.y + skirtLen};
  const skirtTopHalfW = bodyProfile.hipHalfW * 0.96;
  const skirtBotHalfW = bodyProfile.hipHalfW * 1.68;
  const skirtPath = `M ${(skirtTopCenter.x - tsHip.rightNorm.x * skirtTopHalfW).toFixed(2)} ${(skirtTopCenter.y - tsHip.rightNorm.y * skirtTopHalfW).toFixed(2)} L ${(skirtTopCenter.x + tsHip.rightNorm.x * skirtTopHalfW).toFixed(2)} ${(skirtTopCenter.y + tsHip.rightNorm.y * skirtTopHalfW).toFixed(2)} L ${(skirtBotCenter.x + tsHip.rightNorm.x * skirtBotHalfW).toFixed(2)} ${(skirtBotCenter.y + tsHip.rightNorm.y * skirtBotHalfW).toFixed(2)} Q ${skirtBotCenter.x.toFixed(2)} ${(skirtBotCenter.y + 4).toFixed(2)} ${(skirtBotCenter.x - tsHip.rightNorm.x * skirtBotHalfW).toFixed(2)} ${(skirtBotCenter.y - tsHip.rightNorm.y * skirtBotHalfW).toFixed(2)} Z`;

  return (
    <g>
      <path
        d={skirtPath}
        fill={isBWImpactSilhouette ? silhouetteColor : '#0A0A0A'}
        stroke={isBWImpactSilhouette ? 'none' : '#262626'}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      {!isBWImpactSilhouette ? (
        <>
          <path
            d={`M ${(skirtBotCenter.x - tsHip.rightNorm.x * (skirtBotHalfW - 1)).toFixed(2)} ${(skirtBotCenter.y - tsHip.rightNorm.y * (skirtBotHalfW - 1) - 2).toFixed(2)} Q ${skirtBotCenter.x.toFixed(2)} ${(skirtBotCenter.y + 2).toFixed(2)} ${(skirtBotCenter.x + tsHip.rightNorm.x * (skirtBotHalfW - 1)).toFixed(2)} ${(skirtBotCenter.y + tsHip.rightNorm.y * (skirtBotHalfW - 1) - 2).toFixed(2)}`}
            fill="none"
            stroke="#ca8a04"
            strokeWidth={1.4}
          />
          {[-0.55, -0.18, 0.18, 0.55].map((f, idx) => (
            <line
              key={idx}
              x1={skirtTopCenter.x + tsHip.rightNorm.x * skirtTopHalfW * f}
              y1={skirtTopCenter.y + tsHip.rightNorm.y * skirtTopHalfW * f + 2}
              x2={skirtBotCenter.x + tsHip.rightNorm.x * skirtBotHalfW * f}
              y2={skirtBotCenter.y + tsHip.rightNorm.y * skirtBotHalfW * f}
              stroke="#171717"
              strokeWidth={1.2}
            />
          ))}
        </>
      ) : null}
    </g>
  );
};

/**
 * Modular Nadia rig (Rank 42): 100% pure jet-black (#0A0A0A) vector body & pleated skirt,
 * thin wireframe glasses (no filled neon boxes), neat layered brown bangs, and emblem "42".
 */
export const NadiaRig: React.FC<StickmanRigProps> = (props) => {
  return (
    <StickmanRigFrame
      {...props}
      defaultCharacter="nadia"
      renderHeadDetails={renderNadiaHead}
      renderTorsoDetails={renderNadiaTorso}
      renderSkirtOrHipOverlay={renderNadiaSkirt}
    />
  );
};
