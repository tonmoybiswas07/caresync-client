import {
  CalendarCheck,
  CircleCheck,
  CircleX,
  Clock,
  RotateCcw,
  Video,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  APPOINTMENT_PAYMENT_STATUS_META,
  APPOINTMENT_STATUS_META,
} from "@/constants/appointment";
import { humanizeEnum } from "@/lib/format";
import type { AppointmentPaymentStatus, AppointmentStatus } from "@/types/appointment";

const statusIcons: Record<AppointmentStatus, LucideIcon> = {
  pending: Clock,
  confirmed: CalendarCheck,
  in_progress: Video,
  completed: CircleCheck,
  cancelled: CircleX,
};

const paymentIcons: Record<AppointmentPaymentStatus, LucideIcon> = {
  unpaid: Wallet,
  paid: CircleCheck,
  refunded: RotateCcw,
  failed: CircleX,
};

export interface AppointmentStatusBadgeProps {
  /** Backend appointment status (`pending`, `confirmed`, `in_progress`, `completed`, `cancelled`). */
  status: AppointmentStatus;
  className?: string;
}

/** Status pill for the backend `AppointmentStatus` enum. */
export function AppointmentStatusBadge({ status, className }: AppointmentStatusBadgeProps) {
  const meta = APPOINTMENT_STATUS_META[status] ?? {
    label: humanizeEnum(status),
    tone: "neutral" as const,
  };
  const Icon = statusIcons[status];

  return (
    <StatusBadge tone={meta.tone} icon={Icon} className={className}>
      {meta.label}
    </StatusBadge>
  );
}

export interface PaymentStatusBadgeProps {
  /** Backend appointment payment status (`unpaid`, `paid`, `refunded`, `failed`). */
  status: AppointmentPaymentStatus;
  className?: string;
}

/** Status pill for the backend `AppointmentPaymentStatus` enum. */
export function PaymentStatusBadge({ status, className }: PaymentStatusBadgeProps) {
  const meta = APPOINTMENT_PAYMENT_STATUS_META[status] ?? {
    label: humanizeEnum(status),
    tone: "neutral" as const,
  };
  const Icon = paymentIcons[status];

  return (
    <StatusBadge tone={meta.tone} icon={Icon} className={className}>
      {meta.label}
    </StatusBadge>
  );
}
