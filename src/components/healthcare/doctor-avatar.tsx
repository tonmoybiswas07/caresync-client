import { UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

const avatarSizes = {
  sm: "size-9 text-xs",
  md: "size-12 text-sm",
  lg: "size-16 text-base",
  xl: "size-20 text-lg",
} as const;

export type DoctorAvatarSize = keyof typeof avatarSizes;

export interface DoctorAvatarProps {
  name: string;
  src?: string | null;
  size?: DoctorAvatarSize;
  /** Shows a decorative availability dot in the corner. Omit to hide it. */
  available?: boolean;
  className?: string;
}

/**
 * Doctor profile image with an initials fallback. Purely presentational:
 * when the image is missing or fails to load, initials (or a generic person
 * icon when no name is provided) are shown instead.
 */
export function DoctorAvatar({
  name,
  src,
  size = "md",
  available,
  className,
}: DoctorAvatarProps) {
  const initials = getInitials(name);

  return (
    <span className={cn("relative inline-flex shrink-0", className)} aria-hidden="true">
      <Avatar className={cn("after:border-border", avatarSizes[size])}>
        {src ? <AvatarImage src={src} alt="" /> : null}
        <AvatarFallback className="font-semibold">
          {initials || <UserRound className="size-1/2" />}
        </AvatarFallback>
      </Avatar>
      {available !== undefined ? (
        <span
          className={cn(
            "absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full ring-2 ring-card",
            available ? "bg-success" : "bg-muted-foreground",
          )}
        />
      ) : null}
    </span>
  );
}
