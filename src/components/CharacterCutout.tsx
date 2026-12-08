import React from 'react';
import {Img, staticFile} from 'remotion';

export type CropArea = 'full' | 'face' | 'eyes' | 'hand';

export type CharacterName =
  | 'Raka'
  | 'Leon'
  | 'Nadia'
  | 'Pak Darma'
  | 'Npc lainnya';

export type CropRegion = {
  /** Normalized left edge (0..1) on the source sprite sheet */
  readonly x: number;
  /** Normalized top edge (0..1) on the source sprite sheet */
  readonly y: number;
  /** Normalized width (0..1) of the crop region */
  readonly w: number;
  /** Normalized height (0..1) of the crop region */
  readonly h: number;
};

type SheetSpec = {
  readonly fileName: string;
  readonly sheetWidth: number;
  readonly sheetHeight: number;
  readonly regions: Record<CropArea, CropRegion>;
};

const SHEET_SPECS: Record<string, SheetSpec> = {
  raka: {
    fileName: 'Raka.jpg',
    sheetWidth: 2720,
    sheetHeight: 1530,
    regions: {
      full: {x: 0.145, y: 0.06, w: 0.23, h: 0.91},
      face: {x: 0.56, y: 0.06, w: 0.37, h: 0.56},
      eyes: {x: 0.625, y: 0.255, w: 0.225, h: 0.155},
      hand: {x: 0.165, y: 0.455, w: 0.1, h: 0.16},
    },
  },
  leon: {
    fileName: 'Leon.jpg',
    sheetWidth: 2720,
    sheetHeight: 1530,
    regions: {
      full: {x: 0.085, y: 0.06, w: 0.295, h: 0.91},
      face: {x: 0.57, y: 0.075, w: 0.36, h: 0.55},
      eyes: {x: 0.63, y: 0.265, w: 0.22, h: 0.14},
      hand: {x: 0.085, y: 0.4, w: 0.145, h: 0.31},
    },
  },
  nadia: {
    fileName: 'Nadia.jpg',
    sheetWidth: 2720,
    sheetHeight: 1530,
    regions: {
      full: {x: 0.095, y: 0.06, w: 0.25, h: 0.91},
      face: {x: 0.57, y: 0.08, w: 0.36, h: 0.55},
      eyes: {x: 0.625, y: 0.275, w: 0.22, h: 0.15},
      hand: {x: 0.095, y: 0.23, w: 0.125, h: 0.24},
    },
  },
  'pak darma': {
    fileName: 'Pak Darma.jpg',
    sheetWidth: 2720,
    sheetHeight: 1530,
    regions: {
      full: {x: 0.155, y: 0.055, w: 0.23, h: 0.92},
      face: {x: 0.575, y: 0.065, w: 0.35, h: 0.55},
      eyes: {x: 0.635, y: 0.26, w: 0.22, h: 0.14},
      hand: {x: 0.165, y: 0.3, w: 0.135, h: 0.155},
    },
  },
  'npc lainnya': {
    fileName: 'Npc lainnya.jpg',
    sheetWidth: 2720,
    sheetHeight: 1530,
    regions: {
      full: {x: 0.04, y: 0.05, w: 0.92, h: 0.92},
      face: {x: 0.38, y: 0.12, w: 0.22, h: 0.25},
      eyes: {x: 0.42, y: 0.18, w: 0.14, h: 0.08},
      hand: {x: 0.58, y: 0.36, w: 0.12, h: 0.15},
    },
  },
};

const DEFAULT_REGIONS: Record<CropArea, CropRegion> = {
  full: {x: 0.1, y: 0.05, w: 0.28, h: 0.92},
  face: {x: 0.56, y: 0.06, w: 0.37, h: 0.56},
  eyes: {x: 0.625, y: 0.26, w: 0.225, h: 0.15},
  hand: {x: 0.12, y: 0.35, w: 0.14, h: 0.22},
};

const resolveSheetSpec = (character: string): SheetSpec => {
  const normalized = character
    .replace(/\.(jpg|jpeg|png|webp)$/i, '')
    .trim()
    .toLowerCase();
  const known = SHEET_SPECS[normalized];
  if (known) {
    return known;
  }

  const fileName = /\.(jpg|jpeg|png|webp)$/i.test(character)
    ? character
    : `${character}.jpg`;

  return {
    fileName,
    sheetWidth: 2720,
    sheetHeight: 1530,
    regions: DEFAULT_REGIONS,
  };
};

export type CharacterCutoutProps = {
  /** Character name (e.g. 'Raka', 'Leon', 'Nadia', 'Pak Darma') or file name inside public/karakter/ */
  readonly character: CharacterName | (string & {});
  /** Region of the character reference sheet to display */
  readonly cropArea?: CropArea;
  /** Optional custom normalized crop overrides (0..1) */
  readonly customCrop?: Partial<CropRegion>;
  /** Optional explicit container width in px */
  readonly width?: number;
  /** Optional explicit container height in px */
  readonly height?: number;
  /** How the cropped region fits when both width and height are provided */
  readonly fit?: 'contain' | 'cover';
  /** Mirror the cropped character horizontally */
  readonly flipX?: boolean;
  /** Additional styles applied to the outer cutout container */
  readonly style?: React.CSSProperties;
};

export const CharacterCutout: React.FC<CharacterCutoutProps> = ({
  character,
  cropArea = 'full',
  customCrop,
  width,
  height,
  fit = 'contain',
  flipX = false,
  style,
}) => {
  const spec = resolveSheetSpec(character);
  const baseRegion = spec.regions[cropArea];
  const region: CropRegion = {
    x: customCrop?.x ?? baseRegion.x,
    y: customCrop?.y ?? baseRegion.y,
    w: customCrop?.w ?? baseRegion.w,
    h: customCrop?.h ?? baseRegion.h,
  };

  const cropPixelW = region.w * spec.sheetWidth;
  const cropPixelH = region.h * spec.sheetHeight;
  const cropAspect = cropPixelW / cropPixelH;

  const resolvedWidth =
    width ?? (typeof style?.width === 'number' ? style.width : undefined);
  const resolvedHeight =
    height ?? (typeof style?.height === 'number' ? style.height : undefined);

  // Compute aspect-locked inner viewport when both dimensions are numeric
  let innerViewportStyle: React.CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    transform: flipX ? 'scaleX(-1)' : undefined,
  };

  if (resolvedWidth !== undefined && resolvedHeight !== undefined) {
    const containerAspect = resolvedWidth / resolvedHeight;
    const useWidthAsDriver =
      fit === 'cover'
        ? containerAspect > cropAspect
        : containerAspect < cropAspect;

    const innerW = useWidthAsDriver
      ? resolvedWidth
      : resolvedHeight * cropAspect;
    const innerH = useWidthAsDriver
      ? resolvedWidth / cropAspect
      : resolvedHeight;

    innerViewportStyle = {
      position: 'absolute',
      width: innerW,
      height: innerH,
      left: (resolvedWidth - innerW) / 2,
      top: (resolvedHeight - innerH) / 2,
      overflow: 'hidden',
      transform: flipX ? 'scaleX(-1)' : undefined,
    };
  }

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        mixBlendMode: 'multiply',
        aspectRatio:
          resolvedWidth !== undefined && resolvedHeight !== undefined
            ? undefined
            : `${cropPixelW} / ${cropPixelH}`,
        width,
        height,
        ...style,
      }}
    >
      <div style={innerViewportStyle}>
        <Img
          src={staticFile(`karakter/${spec.fileName}`)}
          style={{
            position: 'absolute',
            width: `${(1 / region.w) * 100}%`,
            height: `${(1 / region.h) * 100}%`,
            left: `${-(region.x / region.w) * 100}%`,
            top: `${-(region.y / region.h) * 100}%`,
            maxWidth: 'none',
            maxHeight: 'none',
            display: 'block',
          }}
        />
      </div>
    </div>
  );
};
