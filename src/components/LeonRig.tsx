import React from 'react';
import {random} from 'remotion';
import {
  StickmanRigFrame,
  type RigRenderContext,
  type StickmanRigProps,
} from './stickmanShared';

const renderLeonHead = (ctx: RigRenderContext) => {
  const {p, headCenterCanon, canonHeadAngle, resolvedExpression, isBWImpactSilhouette, silhouetteColor} = ctx;
  const s = p.headRadius / 25;
  const isShock = resolvedExpression === 'shock' || resolvedExpression === 'panic';

  return (
    <g transform={`translate(${headCenterCanon.x.toFixed(2)}, ${headCenterCanon.y.toFixed(2)}) rotate(${canonHeadAngle.toFixed(2)}) scale(${s})`}>
      <path
        d="M -29 2 C -34 -18 -23 -39 2 -41 C 19 -42 30 -28 28 -10 C 26 -4 21 -8 16 -13 C 6 -21 -9 -17 -19 -5 C -23 0 -25 7 -27 12 Z"
        fill={isBWImpactSilhouette ? silhouetteColor : '#e2e8f0'}
        stroke={isBWImpactSilhouette ? 'none' : '#09090b'}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path
        d="M -23 -24 C -27 -35 -10 -46 6 -42 C -1 -37 -6 -32 -14 -31"
        fill={isBWImpactSilhouette ? silhouetteColor : '#f1f5f9'}
        stroke={isBWImpactSilhouette ? 'none' : '#09090b'}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      {!isBWImpactSilhouette ? (
        <>
          <path
            d="M -16 -27 C -3 -34 13 -30 21 -18"
            fill="none"
            stroke="#fef9c3"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <path
            d={isShock ? 'M -2 -11 Q 5 -14 11 -10' : 'M -3 -10 Q 5 -8 11 -6'}
            stroke="#cbd5e1"
            strokeWidth={2.1}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={isShock ? 'M 14 -10 Q 19 -14 25 -11' : 'M 14 -6 Q 19 -8 25 -10'}
            stroke="#cbd5e1"
            strokeWidth={2.1}
            strokeLinecap="round"
            fill="none"
          />
          {isShock ? (
            <>
              <ellipse cx={5} cy={-3} rx={6} ry={5} fill="#e0f2fe" stroke="#00D4FF" strokeWidth={1.5} />
              <circle cx={6} cy={-3} r={2.2} fill="#0284c7" />
              <ellipse cx={19} cy={-3} rx={5.5} ry={4.8} fill="#e0f2fe" stroke="#00D4FF" strokeWidth={1.5} />
              <circle cx={20} cy={-3} r={2.2} fill="#0284c7" />
              <ellipse cx={12} cy={10} rx={5} ry={3.5} fill="#ef4444" stroke="#f8fafc" strokeWidth={1} />
            </>
          ) : (
            <>
              <path d="M -1 -5 Q 5 1 11 -3 Q 6 -8 -1 -5 Z" fill="#00D4FF" />
              <path d="M 14 -3 Q 19 1 24 -5 Q 19 -8 14 -3 Z" fill="#00D4FF" />
              {resolvedExpression === 'angry' ? (
                <path d="M 4 10 Q 11 7 17 11 Q 11 13 4 10 Z" fill="#f8fafc" />
              ) : null}
            </>
          )}
        </>
      ) : null}
    </g>
  );
};

const renderLeonTorso = (ctx: RigRenderContext) => {
  const {tsCollar, tsShoulder, chestMidPt, chestVTip, hemFrontPt} = ctx;
  return (
    <g>
      <path
        d={`M ${(tsCollar.center.x - 9).toFixed(2)} ${(tsCollar.center.y + 2).toFixed(2)} L ${(tsCollar.center.x - 8).toFixed(2)} ${(tsCollar.center.y - 7).toFixed(2)} L ${(tsCollar.center.x + 8).toFixed(2)} ${(tsCollar.center.y - 7).toFixed(2)} L ${(tsCollar.center.x + 9).toFixed(2)} ${(tsCollar.center.y + 2).toFixed(2)} Z`}
        fill="#0f172a"
        stroke="#eab308"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <polygon
        points={`${(chestMidPt.x - 3.2).toFixed(1)},${(tsCollar.center.y - 5).toFixed(1)} ${(chestMidPt.x + 3.2).toFixed(1)},${(tsCollar.center.y - 5).toFixed(1)} ${chestMidPt.x.toFixed(1)},${(tsCollar.center.y + 5).toFixed(1)}`}
        fill="#f8fafc"
      />
      <path
        d={`M ${tsShoulder.left.x.toFixed(2)} ${tsShoulder.left.y.toFixed(2)} L ${(tsCollar.left.x - 2).toFixed(2)} ${tsCollar.left.y.toFixed(2)} M ${tsShoulder.right.x.toFixed(2)} ${tsShoulder.right.y.toFixed(2)} L ${(tsCollar.right.x + 2).toFixed(2)} ${tsCollar.right.y.toFixed(2)}`}
        stroke="#eab308"
        strokeWidth={1.9}
        strokeLinecap="round"
      />
      <path
        d={`M ${chestMidPt.x.toFixed(2)} ${tsCollar.center.y.toFixed(2)} L ${chestVTip.x.toFixed(2)} ${chestVTip.y.toFixed(2)} L ${hemFrontPt.x.toFixed(2)} ${hemFrontPt.y.toFixed(2)}`}
        stroke="#eab308"
        strokeWidth={1.5}
        fill="none"
      />
      {[-4, 8, 20].map((dy, idx) => (
        <line
          key={idx}
          x1={chestMidPt.x - 5}
          y1={chestMidPt.y + dy}
          x2={chestMidPt.x + 5}
          y2={chestMidPt.y + dy}
          stroke="#cbd5e1"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ))}
      <path
        d={`M ${tsShoulder.left.x.toFixed(2)} ${(tsShoulder.left.y + 4).toFixed(2)} Q ${chestMidPt.x.toFixed(2)} ${(tsShoulder.center.y + 12).toFixed(2)} ${tsShoulder.right.x.toFixed(2)} ${(tsShoulder.right.y + 4).toFixed(2)}`}
        fill="none"
        stroke="#eab308"
        strokeWidth={1.6}
      />
    </g>
  );
};

/**
 * Modular Leon rig (Rank 1): swept silver hair, clean sleek gold-trimmed uniform
 * (zero dorsal fin or hip dots), cyan electric aura arcs, and crystal magic wand.
 */
export const LeonRig: React.FC<StickmanRigProps> = (props) => {
  const showWand = props.showWand ?? true;

  const renderLeonEffects = (ctx: RigRenderContext) => {
    const {
      id,
      animFrame,
      shoulderCanon,
      resolvedAppearance,
      isBWImpactSilhouette,
      silhouetteColor,
      activeWandArmCanon,
      resolvedWandAngleCanon,
    } = ctx;

    return (
      <>
        {!isBWImpactSilhouette && (resolvedAppearance.auraIntensity ?? 1) > 0.2 ? (
          <g fill="none" stroke="#00D4FF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.82}>
            {Array.from({length: 3}).map((_, i) => {
              const bucket = Math.floor(animFrame / 3);
              const yOff = 10 + i * 26 + (random(`leon-arc-y-${id}-${i}-${bucket}`) - 0.5) * 12;
              const x1 = -12 + (random(`leon-arc-x1-${id}-${i}-${bucket}`) - 0.5) * 28;
              const x2 = x1 + (random(`leon-arc-x2-${id}-${i}-${bucket}`) - 0.5) * 24;
              const x3 = x2 + (random(`leon-arc-x3-${id}-${i}-${bucket}`) - 0.5) * 20;
              return <path key={i} d={`M ${x1} ${shoulderCanon.y + yOff} Q ${x2} ${shoulderCanon.y + yOff - 10} ${x3} ${shoulderCanon.y + yOff - 18}`} />;
            })}
          </g>
        ) : null}

        {showWand ? (
          <g transform={`translate(${activeWandArmCanon.end.x.toFixed(2)}, ${activeWandArmCanon.end.y.toFixed(2)}) rotate(${resolvedWandAngleCanon.toFixed(2)})`}>
            <path d="M -14 0 Q 20 -2 54 0" stroke={isBWImpactSilhouette ? silhouetteColor : '#475569'} strokeWidth={5} strokeLinecap="round" fill="none" />
            {!isBWImpactSilhouette ? (
              <>
                <path d="M -12 0 Q 20 -2 50 0" stroke="#cbd5e1" strokeWidth={2} strokeLinecap="round" fill="none" />
                <ellipse cx={46} cy={0} rx={4} ry={10.5} fill="none" stroke="#00D4FF" strokeWidth={1.9} />
                <polygon points="52,-6.5 74,0 52,6.5 46,0" fill="#bae6fd" stroke="#00D4FF" strokeWidth={1.8} />
                <circle cx={64} cy={0} r={5.5} fill="#ffffff" opacity={0.92} />
              </>
            ) : null}
          </g>
        ) : null}
      </>
    );
  };

  return (
    <StickmanRigFrame
      {...props}
      defaultCharacter="leon"
      renderHeadDetails={renderLeonHead}
      renderTorsoDetails={renderLeonTorso}
      renderForegroundEffects={renderLeonEffects}
    />
  );
};
