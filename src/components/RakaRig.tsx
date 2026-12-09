import React from 'react';
import {random} from 'remotion';
import {
  StickmanRigFrame,
  type RigRenderContext,
  type StickmanRigProps,
} from './stickmanShared';

const renderRakaHead = (ctx: RigRenderContext) => {
  const {p, headCenterCanon, canonHeadAngle, resolvedExpression, isBWImpactSilhouette, silhouetteColor} = ctx;
  const s = p.headRadius / 25;
  const isAngry = resolvedExpression === 'angry' || resolvedExpression === 'glare';
  const fill = isBWImpactSilhouette ? silhouetteColor : '#09090b';

  return (
    <g transform={`translate(${headCenterCanon.x.toFixed(2)}, ${headCenterCanon.y.toFixed(2)}) rotate(${canonHeadAngle.toFixed(2)}) scale(${s})`}>
      <path
        d="M -29 6 C -34 -11 -28 -29 -13 -37 C 1 -43 18 -38 28 -22 C 33 -12 31 0 26 8 L 24 -7 L 19 -17 L 15 -4 L 8 -19 L 1 -5 L -5 -18 L -11 -5 L -17 -15 L -22 6 Z"
        fill={fill}
        stroke={isBWImpactSilhouette ? 'none' : '#334155'}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <polygon points="-24,-18 -38,-25 -22,-31" fill={fill} />
      <polygon points="-14,-31 -23,-45 -2,-36" fill={fill} />
      <polygon points="2,-36 16,-47 18,-31" fill={fill} />
      <polygon points="18,-28 34,-33 27,-17" fill={fill} />
      <polygon points="25,-12 37,-10 27,-1" fill={fill} />
      <polygon points="-26,2 -36,10 -22,12" fill={fill} />

      {!isBWImpactSilhouette ? (
        <>
          <path
            d={isAngry ? 'M -2 -6 Q 5 1 12 -3 Q 6 -10 -2 -6 Z' : 'M -1 -5 Q 5 0 11 -4 Q 5 -8 -1 -5 Z'}
            fill="#ffffff"
          />
          <path
            d={isAngry ? 'M 14 -4 Q 19 0 24 -7 Q 19 -11 14 -4 Z' : 'M 14 -4 Q 19 0 24 -5 Q 19 -8 14 -4 Z'}
            fill="#ffffff"
          />
          {resolvedExpression === 'angry' ? (
            <path d="M 3 10 Q 9 8 15 11 Q 9 13 3 10 Z" fill="#e2e8f0" />
          ) : null}
          <path
            d="M -11 7 Q -8 11 -5 14 M -5 7 Q -8 11 -11 14"
            stroke="#cbd5e1"
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : null}
    </g>
  );
};

const renderRakaTorso = (ctx: RigRenderContext) => {
  const {neckVLeft, neckVRight, chestVTip, hemFrontPt} = ctx;
  return (
    <g>
      <path
        d={`M ${neckVLeft.x.toFixed(2)} ${neckVLeft.y.toFixed(2)} L ${chestVTip.x.toFixed(2)} ${chestVTip.y.toFixed(2)} L ${neckVRight.x.toFixed(2)} ${neckVRight.y.toFixed(2)} Z`}
        fill="#f8fafc"
        stroke="#cbd5e1"
        strokeWidth={0.9}
      />
      <path
        d={`M ${(hemFrontPt.x - 2.6).toFixed(2)} ${(hemFrontPt.y - 6).toFixed(2)} L ${(hemFrontPt.x + 2.6).toFixed(2)} ${(hemFrontPt.y - 6).toFixed(2)} L ${(hemFrontPt.x + 3.2).toFixed(2)} ${(hemFrontPt.y - 0.5).toFixed(2)} L ${(hemFrontPt.x - 3.2).toFixed(2)} ${(hemFrontPt.y - 0.5).toFixed(2)} Z`}
        fill="#f1f5f9"
      />
      <path
        d={`M ${neckVLeft.x.toFixed(2)} ${neckVLeft.y.toFixed(2)} L ${(chestVTip.x - 2.5).toFixed(2)} ${chestVTip.y.toFixed(2)} M ${neckVRight.x.toFixed(2)} ${neckVRight.y.toFixed(2)} L ${(chestVTip.x + 2.5).toFixed(2)} ${chestVTip.y.toFixed(2)}`}
        fill="none"
        stroke="#eab308"
        strokeWidth={2.0}
        strokeLinecap="round"
      />
      <circle cx={chestVTip.x} cy={chestVTip.y + 6} r={1.5} fill="#eab308" />
      <circle cx={chestVTip.x} cy={chestVTip.y + 15} r={1.5} fill="#eab308" />
    </g>
  );
};

const renderRakaEffects = (ctx: RigRenderContext) => {
  const {id, animFrame, hipY, isBWImpactSilhouette, sparkStrength, canonTrailDir} = ctx;
  if (isBWImpactSilhouette || sparkStrength <= 0.15) {
    return null;
  }
  return (
    <g fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" opacity={sparkStrength * 0.85}>
      {Array.from({length: 4}).map((_, i) => {
        const bucket = Math.floor(animFrame / 2);
        const wy = hipY - 80 + i * 36 + (random(`raka-wy-${id}-${i}-${bucket}`) - 0.5) * 16;
        const wx1 = canonTrailDir * (14 + random(`raka-wx-${id}-${i}-${bucket}`) * 26);
        const wx2 = wx1 + canonTrailDir * (26 + sparkStrength * 34);
        return <path key={i} d={`M ${wx1} ${wy} Q ${(wx1 + wx2) * 0.5} ${wy - 6} ${wx2} ${wy - 4}`} />;
      })}
    </g>
  );
};

/**
 * Modular Raka rig (Rank 0): spiked black hair, white bandages, golden emblem "0",
 * single smooth Bezier arms, and kinetic wind sparks.
 */
export const RakaRig: React.FC<StickmanRigProps> = (props) => {
  return (
    <StickmanRigFrame
      {...props}
      defaultCharacter="raka"
      renderHeadDetails={renderRakaHead}
      renderTorsoDetails={renderRakaTorso}
      renderForegroundEffects={renderRakaEffects}
    />
  );
};
