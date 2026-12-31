import { formatTime, formatWeekday } from "@/lib/format";
import type { PublicDoctorSlot } from "@/types/slot";

/** MongoDB ObjectId hex format required by doctor and slot endpoints. */
const DOCTOR_ID_HEX_PATTERN = /^[0-9a-fA-F]{24}$/;

/**
 * True when `value` is a 24-character hexadecimal id. The doctor profile page
 * checks this before calling the API so malformed links are reported as an
 * invalid doctor link instead of a backend request.
 */
export function isValidDoctorId(value: unknown): value is string {
  return typeof value === "string" && DOCTOR_ID_HEX_PATTERN.test(value);
}

/** Available slots for one UTC calendar day, sorted by start time. */
export interface DoctorAvailabilityDay {
  /** UTC calendar day key in `YYYY-MM-DD` format. */
  date: string;
  slots: PublicDoctorSlot[];
}

/**
 * Groups the public slots response into UTC calendar days for display.
 *
 * Only slots the backend confirms as `status: "available"` for this doctor are
 * kept, so the page can never present a booked or blocked slot as available.
 * Days are sorted by date and slots within a day by start time, then end time,
 * preserving the backend's chronological order even if a payload arrives
 * out of order. Slots with an unparseable date are ignored.
 */
export function groupAvailableSlotsByDay(
  slots: readonly PublicDoctorSlot[],
  doctorId: string,
): DoctorAvailabilityDay[] {
  const targetDoctorId = doctorId.toLowerCase();
  const grouped = new Map<string, PublicDoctorSlot[]>();

  for (const slot of slots) {
    if (slot.status !== "available" || slot.doctorId.toLowerCase() !== targetDoctorId) {
      continue;
    }

    const date = new Date(slot.date);
    if (Number.isNaN(date.getTime())) {
      continue;
    }

    const dayKey = date.toISOString().slice(0, 10);
    const daySlots = grouped.get(dayKey);
    if (daySlots) {
      daySlots.push(slot);
    } else {
      grouped.set(dayKey, [slot]);
    }
  }

  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, daySlots]) => ({
      date,
      slots: [...daySlots].sort(
        (left, right) =>
          left.startTime.localeCompare(right.startTime) ||
          left.endTime.localeCompare(right.endTime) ||
          left.id.localeCompare(right.id),
      ),
    }));
}

/**
 * Short availability summary for the booking card, derived only from the
 * grouped public slots and the backend `meta.total` count.
 */
export function summarizeAvailability(
  days: readonly DoctorAvailabilityDay[],
  totalAvailable: number,
): string {
  if (totalAvailable <= 0 || days.length === 0) {
    return "No upcoming availability";
  }

  const nextDay = days[0];
  const nextSlot = nextDay.slots[0];
  const dayLabel = formatWeekday(nextDay.date) ?? nextDay.date;
  const nextTime = nextSlot ? formatTime(nextSlot.startTime) : null;
  const nextLabel = nextTime ? `${dayLabel} at ${nextTime}` : dayLabel;
  const slotLabel = `${totalAvailable} available ${totalAvailable === 1 ? "slot" : "slots"}`;

  return `Next: ${nextLabel} · ${slotLabel}`;
}
