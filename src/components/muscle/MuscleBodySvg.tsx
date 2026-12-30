"use client";

import { cx } from "@/components/ui";
import type { BodyView, MuscleRegionId } from "@/lib/muscleMap";

export interface MuscleBodySvgProps {
  view: BodyView;
  primary: MuscleRegionId[];
  secondary?: MuscleRegionId[];
  /** Regions to outline with amber dashes (injury flags). */
  injuryHighlights?: MuscleRegionId[];
  selectedRegion?: MuscleRegionId | null;
  onSelectRegion?: (region: MuscleRegionId) => void;
  className?: string;
  /** Decorative label, e.g. "FRONT" / "BACK". */
  label?: string;
}

/** Resolve the fill class for a region based on its role. */
function roleClass(region: MuscleRegionId, primary: MuscleRegionId[], secondary: MuscleRegionId[], selected: MuscleRegionId | null | undefined) {
  if (selected === region) return "fill-accent";
  if (primary.includes(region)) return "fill-[color:var(--color-muscle-primary)]";
  if (secondary.includes(region)) return "fill-[color:var(--color-muscle-secondary)]";
  return "fill-[color:var(--color-muscle-base)]";
}

/**
 * Stylized anterior/posterior body silhouette with 18 clickable muscle regions.
 * Inline SVG so the file stays small (no external image), renders crisply on any
 * DPR, and inherits the active theme via CSS variables.
 */
export function MuscleBodySvg({
  view,
  primary,
  secondary = [],
  injuryHighlights = [],
  selectedRegion,
  onSelectRegion,
  className,
  label,
}: MuscleBodySvgProps) {
  const primaryKey = primary.join(",");
  const secondaryKey = secondary.join(",");
  const injuryKey = injuryHighlights.join(",");
  const selectedKey = selectedRegion ?? "";

  return (
    <svg
      viewBox="0 0 200 380"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Anatomical body, ${view} view, highlighting ${primary.length} primary muscles`}
      className={cx("h-full w-auto max-h-[340px]", className)}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id="bodyGlow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="var(--color-muscle-primary)" stopOpacity="0.10" />
          <stop offset="100%" stopColor="var(--color-muscle-base)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Pearl glow behind the figure */}
      <rect x="0" y="0" width="200" height="380" fill="url(#bodyGlow)" />

      {view === "front" ? (
        <FrontFigure
          primaryKey={primaryKey}
          primary={primary}
          secondaryKey={secondaryKey}
          secondary={secondary}
          injuryKey={injuryKey}
          injuryHighlights={injuryHighlights}
          selectedKey={selectedKey}
          onSelect={onSelectRegion}
        />
      ) : (
        <BackFigure
          primaryKey={primaryKey}
          primary={primary}
          secondaryKey={secondaryKey}
          secondary={secondary}
          injuryKey={injuryKey}
          injuryHighlights={injuryHighlights}
          selectedKey={selectedKey}
          onSelect={onSelectRegion}
        />
      )}

      {label ? (
        <text
          x="100"
          y="370"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          letterSpacing="0.18em"
          fill="var(--color-ink-muted)"
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
}

type FigureProps = {
  primaryKey: string;
  primary: MuscleRegionId[];
  secondaryKey: string;
  secondary: MuscleRegionId[];
  injuryKey: string;
  injuryHighlights: MuscleRegionId[];
  selectedKey: string;
  onSelect?: (region: MuscleRegionId) => void;
};

function RegionPath({
  d,
  region,
  primary,
  secondary,
  selected,
  injury,
  onSelect,
}: {
  d: string;
  region: MuscleRegionId;
  primary: MuscleRegionId[];
  secondary: MuscleRegionId[];
  selected: boolean;
  injury: boolean;
  onSelect?: (region: MuscleRegionId) => void;
}) {
  const fill = roleClass(region, primary, secondary, selected ? region : null);
  const stroke = injury ? "var(--color-sleep)" : "var(--color-muscle-stroke)";
  const strokeDash = injury ? "3 2" : "0";
  return (
    <path
      d={d}
      fill={fill}
      stroke={stroke}
      strokeWidth={injury ? 1.5 : 0.75}
      strokeDasharray={strokeDash}
      opacity={selected ? 1 : 0.95}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      aria-label={onSelect ? `${region} — tap to highlight exercises for this muscle` : undefined}
      onClick={onSelect ? () => onSelect(region) : undefined}
      onKeyDown={
        onSelect
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(region);
              }
            }
          : undefined
      }
      className={cx(
        "transition-colors duration-200",
        onSelect && "cursor-pointer hover:opacity-100 focus-visible:outline-none focus-visible:[stroke:var(--color-accent)] focus-visible:[stroke-width:2]",
      )}
    />
  );
}

/** Front view: chest, delts, biceps, core, quads, calves, hip flexors, adductors. */
function FrontFigure(p: FigureProps) {
  const { primary, secondary, injuryHighlights, selectedKey, onSelect } = p;
  const isInjury = (r: MuscleRegionId) => injuryHighlights.includes(r);
  const isSelected = (r: MuscleRegionId) => selectedKey === r;

  return (
    <g>
      {/* Head */}
      <circle cx="100" cy="28" r="14" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="1" />
      {/* Neck */}
      <rect x="92" y="40" width="16" height="12" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />

      {/* Torso frame */}
      <path
        d="M70 56 L130 56 L138 80 L142 120 L138 160 L130 200 L70 200 L62 160 L58 120 L62 80 Z"
        fill="var(--color-muscle-base)"
        stroke="var(--color-muscle-stroke)"
        strokeWidth="0.75"
      />

      {/* Chest (left + right) */}
      <RegionPath
        d="M73 65 Q90 58 100 60 Q110 58 127 65 L130 90 Q120 100 100 100 Q80 100 70 90 Z"
        region="chest"
        primary={primary}
        secondary={secondary}
        selected={isSelected("chest")}
        injury={isInjury("chest")}
        onSelect={onSelect}
      />

      {/* Front Delts (left + right) */}
      <RegionPath
        d="M62 60 Q58 70 60 88 L70 90 L72 75 Q70 65 75 60 Z M138 60 Q142 70 140 88 L130 90 L128 75 Q130 65 125 60 Z"
        region="front_delts"
        primary={primary}
        secondary={secondary}
        selected={isSelected("front_delts")}
        injury={isInjury("front_delts")}
        onSelect={onSelect}
      />

      {/* Side Delts */}
      <RegionPath
        d="M55 75 Q50 90 55 105 L62 100 L60 82 Z M145 75 Q150 90 145 105 L138 100 L140 82 Z"
        region="side_delts"
        primary={primary}
        secondary={secondary}
        selected={isSelected("side_delts")}
        injury={isInjury("side_delts")}
        onSelect={onSelect}
      />

      {/* Biceps */}
      <RegionPath
        d="M48 110 Q44 130 48 150 L58 148 L60 110 Z M152 110 Q156 130 152 150 L142 148 L140 110 Z"
        region="biceps"
        primary={primary}
        secondary={secondary}
        selected={isSelected("biceps")}
        injury={isInjury("biceps")}
        onSelect={onSelect}
      />

      {/* Forearms */}
      <RegionPath
        d="M44 152 Q42 175 46 195 L58 192 L58 150 Z M156 152 Q158 175 154 195 L142 192 L142 150 Z"
        region="forearms"
        primary={primary}
        secondary={secondary}
        selected={isSelected("forearms")}
        injury={isInjury("forearms")}
        onSelect={onSelect}
      />

      {/* Core */}
      <RegionPath
        d="M85 102 L115 102 L120 145 L100 152 L80 145 Z"
        region="core"
        primary={primary}
        secondary={secondary}
        selected={isSelected("core")}
        injury={isInjury("core")}
        onSelect={onSelect}
      />

      {/* Hip flexors (front of pelvis) */}
      <RegionPath
        d="M78 200 L122 200 L120 218 L100 224 L80 218 Z"
        region="hip_flexors"
        primary={primary}
        secondary={secondary}
        selected={isSelected("hip_flexors")}
        injury={isInjury("hip_flexors")}
        onSelect={onSelect}
      />

      {/* Adductors / Groin (inner upper thigh) */}
      <RegionPath
        d="M82 224 L118 224 L114 244 L100 250 L86 244 Z"
        region="adductors_groin"
        primary={primary}
        secondary={secondary}
        selected={isSelected("adductors_groin")}
        injury={isInjury("adductors_groin")}
        onSelect={onSelect}
      />

      {/* Quads */}
      <RegionPath
        d="M65 224 Q60 270 64 310 L82 308 L82 224 Z M135 224 Q140 270 136 310 L118 308 L118 224 Z"
        region="quads"
        primary={primary}
        secondary={secondary}
        selected={isSelected("quads")}
        injury={isInjury("quads")}
        onSelect={onSelect}
      />

      {/* Calves (front lower leg) */}
      <RegionPath
        d="M64 310 Q62 330 66 350 L82 348 L82 310 Z M136 310 Q138 330 134 350 L118 348 L118 310 Z"
        region="calves"
        primary={primary}
        secondary={secondary}
        selected={isSelected("calves")}
        injury={isInjury("calves")}
        onSelect={onSelect}
      />

      {/* Hands */}
      <circle cx="50" cy="200" r="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
      <circle cx="150" cy="200" r="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
      {/* Feet */}
      <ellipse cx="73" cy="358" rx="11" ry="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
      <ellipse cx="127" cy="358" rx="11" ry="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
    </g>
  );
}

/** Back view: upper back, lats, traps, rear delts, triceps, glutes, hams, calves, lower back. */
function BackFigure(p: FigureProps) {
  const { primary, secondary, injuryHighlights, selectedKey, onSelect } = p;
  const isInjury = (r: MuscleRegionId) => injuryHighlights.includes(r);
  const isSelected = (r: MuscleRegionId) => selectedKey === r;

  return (
    <g>
      {/* Head */}
      <circle cx="100" cy="28" r="14" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="1" />
      {/* Neck */}
      <rect x="92" y="40" width="16" height="12" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />

      {/* Torso frame */}
      <path
        d="M70 56 L130 56 L138 80 L142 120 L138 160 L130 200 L70 200 L62 160 L58 120 L62 80 Z"
        fill="var(--color-muscle-base)"
        stroke="var(--color-muscle-stroke)"
        strokeWidth="0.75"
      />

      {/* Traps */}
      <RegionPath
        d="M85 56 L115 56 L120 75 L100 80 L80 75 Z"
        region="traps"
        primary={primary}
        secondary={secondary}
        selected={isSelected("traps")}
        injury={isInjury("traps")}
        onSelect={onSelect}
      />

      {/* Rear Delts */}
      <RegionPath
        d="M62 60 Q58 70 60 88 L70 90 L72 75 Q70 65 75 60 Z M138 60 Q142 70 140 88 L130 90 L128 75 Q130 65 125 60 Z"
        region="rear_delts"
        primary={primary}
        secondary={secondary}
        selected={isSelected("rear_delts")}
        injury={isInjury("rear_delts")}
        onSelect={onSelect}
      />

      {/* Upper Back (rhomboids / mid-traps) */}
      <RegionPath
        d="M75 80 L125 80 L128 110 L100 116 L72 110 Z"
        region="upper_back"
        primary={primary}
        secondary={secondary}
        selected={isSelected("upper_back")}
        injury={isInjury("upper_back")}
        onSelect={onSelect}
      />

      {/* Lats */}
      <RegionPath
        d="M65 110 L100 116 L135 110 L138 145 L130 160 L70 160 L62 145 Z"
        region="lats"
        primary={primary}
        secondary={secondary}
        selected={isSelected("lats")}
        injury={isInjury("lats")}
        onSelect={onSelect}
      />

      {/* Triceps */}
      <RegionPath
        d="M48 110 Q44 130 48 150 L58 148 L60 110 Z M152 110 Q156 130 152 150 L142 148 L140 110 Z"
        region="triceps"
        primary={primary}
        secondary={secondary}
        selected={isSelected("triceps")}
        injury={isInjury("triceps")}
        onSelect={onSelect}
      />

      {/* Forearms */}
      <RegionPath
        d="M44 152 Q42 175 46 195 L58 192 L58 150 Z M156 152 Q158 175 154 195 L142 192 L142 150 Z"
        region="forearms"
        primary={primary}
        secondary={secondary}
        selected={isSelected("forearms")}
        injury={isInjury("forearms")}
        onSelect={onSelect}
      />

      {/* Lower Back */}
      <RegionPath
        d="M75 160 L125 160 L122 195 L100 200 L78 195 Z"
        region="lower_back"
        primary={primary}
        secondary={secondary}
        selected={isSelected("lower_back")}
        injury={isInjury("lower_back")}
        onSelect={onSelect}
      />

      {/* Glutes */}
      <RegionPath
        d="M70 200 L130 200 L130 235 L100 240 L70 235 Z"
        region="glutes"
        primary={primary}
        secondary={secondary}
        selected={isSelected("glutes")}
        injury={isInjury("glutes")}
        onSelect={onSelect}
      />

      {/* Hamstrings */}
      <RegionPath
        d="M65 240 Q60 280 64 310 L82 308 L82 240 Z M135 240 Q140 280 136 310 L118 308 L118 240 Z"
        region="hamstrings"
        primary={primary}
        secondary={secondary}
        selected={isSelected("hamstrings")}
        injury={isInjury("hamstrings")}
        onSelect={onSelect}
      />

      {/* Calves (back lower leg) */}
      <RegionPath
        d="M64 310 Q60 335 66 350 L82 348 L82 310 Z M136 310 Q140 335 134 350 L118 348 L118 310 Z"
        region="calves"
        primary={primary}
        secondary={secondary}
        selected={isSelected("calves")}
        injury={isInjury("calves")}
        onSelect={onSelect}
      />

      {/* Adductors / Groin (inner upper thigh, back) */}
      <RegionPath
        d="M82 200 L118 200 L116 224 L100 230 L84 224 Z"
        region="adductors_groin"
        primary={primary}
        secondary={secondary}
        selected={isSelected("adductors_groin")}
        injury={isInjury("adductors_groin")}
        onSelect={onSelect}
      />

      {/* Hands */}
      <circle cx="50" cy="200" r="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
      <circle cx="150" cy="200" r="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
      {/* Feet (no heel, more elliptical) */}
      <ellipse cx="73" cy="358" rx="11" ry="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
      <ellipse cx="127" cy="358" rx="11" ry="5" fill="var(--color-muscle-base)" stroke="var(--color-muscle-stroke)" strokeWidth="0.75" />
    </g>
  );
}
