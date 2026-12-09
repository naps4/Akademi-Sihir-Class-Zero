import React from 'react';
import {LeonRig} from './LeonRig';
import {NadiaRig} from './NadiaRig';
import {RakaRig} from './RakaRig';
import {
  computeStickmanJoints,
  StickmanRigFrame,
  type SolvedStickmanJoints,
  type StickmanAppearance,
  type StickmanCharacter,
  type StickmanExpression,
  type StickmanPose,
  type StickmanProportions,
  type StickmanRigProps,
} from './stickmanShared';

export type {
  SolvedStickmanJoints,
  StickmanAppearance,
  StickmanCharacter,
  StickmanExpression,
  StickmanPose,
  StickmanProportions,
  StickmanRigProps,
};

export {computeStickmanJoints, LeonRig, NadiaRig, RakaRig};

/**
 * Unified StickmanRig router preserving full backwards-compatible props and exports
 * while delegating character-specific SVG visuals to modular RakaRig, LeonRig, and NadiaRig.
 */
export const StickmanRig: React.FC<StickmanRigProps> = (props) => {
  switch (props.character) {
    case 'raka':
      return <RakaRig {...props} />;
    case 'leon':
      return <LeonRig {...props} />;
    case 'nadia':
      return <NadiaRig {...props} />;
    default:
      return <StickmanRigFrame {...props} />;
  }
};
