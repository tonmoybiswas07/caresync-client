import {
  Activity,
  Baby,
  Bone,
  Brain,
  Ear,
  Eye,
  HeartPulse,
  Microscope,
  Pill,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
} from "lucide-react";

/**
 * Keyword → icon rules for department cards. Departments store a free-text
 * `icon` label plus a `name`, so both are matched case-insensitively. Rules are
 * evaluated in order; the first match wins and `Stethoscope` is the fallback.
 */
const SPECIALTY_ICON_RULES: ReadonlyArray<{ pattern: RegExp; Icon: typeof HeartPulse }> = [
  { pattern: /cardio|heart/i, Icon: HeartPulse },
  { pattern: /derma|skin/i, Icon: Sparkles },
  { pattern: /neuro|brain|nerve/i, Icon: Brain },
  { pattern: /pediat|child|baby|neonat/i, Icon: Baby },
  { pattern: /ortho|bone|joint|spine/i, Icon: Bone },
  { pattern: /eye|ophthal|vision/i, Icon: Eye },
  { pattern: /ear|ent\b|otolar|hearing|nose|throat/i, Icon: Ear },
  { pattern: /dental|dent|tooth|oral/i, Icon: Smile },
  { pattern: /gastro|digest|stomach|liver/i, Icon: Activity },
  { pattern: /pulmo|respir|lung|chest/i, Icon: Activity },
  { pattern: /endo|diabet|hormone|thyroid/i, Icon: Activity },
  { pattern: /immun|allerg|vaccin/i, Icon: Syringe },
  // Checked before "medicine"/"drug" so "General Medicine" with an explicit
  // "stethoscope" label keeps the stethoscope instead of a pill icon.
  { pattern: /stethoscope|general|family|internal|primary/i, Icon: Stethoscope },
  { pattern: /pharma|medicine|drug/i, Icon: Pill },
  { pattern: /lab|patholog|diagnos/i, Icon: Microscope },
];

export interface SpecialtyIconProps {
  /** Department `name` from the API. */
  name: string;
  /** Optional department `icon` label from the API. */
  icon?: string | null;
  className?: string;
}

/**
 * Decorative Lucide icon chosen from a department's `icon` label and `name`.
 * Purely presentational; the adjacent heading names the specialty.
 */
export function SpecialtyIcon({ name, icon, className }: SpecialtyIconProps) {
  const haystack = `${icon ?? ""} ${name}`;
  const matched = SPECIALTY_ICON_RULES.find((rule) => rule.pattern.test(haystack));
  const Icon = matched ? matched.Icon : Stethoscope;

  return <Icon className={className} aria-hidden="true" />;
}
