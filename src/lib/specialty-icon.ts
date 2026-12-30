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
  type LucideIcon,
} from "lucide-react";
import type { Department } from "@/types/department";

/**
 * Keyword → icon rules for department cards. Departments store a free-text
 * `icon` label plus a `name`, so both are matched case-insensitively. Rules are
 * evaluated in order; the first match wins and `Stethoscope` is the fallback.
 */
const SPECIALTY_ICON_RULES: ReadonlyArray<{ pattern: RegExp; icon: LucideIcon }> = [
  { pattern: /cardio|heart/i, icon: HeartPulse },
  { pattern: /derma|skin/i, icon: Sparkles },
  { pattern: /neuro|brain|nerve/i, icon: Brain },
  { pattern: /pediat|child|baby|neonat/i, icon: Baby },
  { pattern: /ortho|bone|joint|spine/i, icon: Bone },
  { pattern: /eye|ophthal|vision/i, icon: Eye },
  { pattern: /ear|ent\b|otolar|hearing|nose|throat/i, icon: Ear },
  { pattern: /dental|dent|tooth|oral/i, icon: Smile },
  { pattern: /gastro|digest|stomach|liver/i, icon: Activity },
  { pattern: /pulmo|respir|lung|chest/i, icon: Activity },
  { pattern: /endo|diabet|hormone|thyroid/i, icon: Activity },
  { pattern: /immun|allerg|vaccin/i, icon: Syringe },
  { pattern: /pharma|medicine|drug/i, icon: Pill },
  { pattern: /lab|patholog|diagnos/i, icon: Microscope },
  { pattern: /general|family|internal|primary/i, icon: Stethoscope },
];

/** Resolves a Lucide icon for a department using its `icon` label and `name`. */
export function getSpecialtyIcon(department: Pick<Department, "name" | "icon">): LucideIcon {
  const haystack = `${department.icon ?? ""} ${department.name}`;

  for (const rule of SPECIALTY_ICON_RULES) {
    if (rule.pattern.test(haystack)) {
      return rule.icon;
    }
  }

  return Stethoscope;
}
