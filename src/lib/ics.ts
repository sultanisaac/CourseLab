function formatIcsUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export interface TrialIcsInput {
  trialId: string;
  title: string;
  description: string;
  location: string;
  startDate: Date;
  durationMinutes?: number;
}

export function buildTrialIcsContent(input: TrialIcsInput): string {
  const durationMs = (input.durationMinutes ?? 45) * 60 * 1000;
  const endDate = new Date(input.startDate.getTime() + durationMs);
  const dtStamp = formatIcsUtc(new Date());

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CourseLab Jakarta//Trial Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(input.trialId)}@courselab.id`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatIcsUtc(input.startDate)}`,
    `DTEND:${formatIcsUtc(endDate)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
    `DESCRIPTION:${escapeIcsText(input.description)}`,
    `LOCATION:${escapeIcsText(input.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}
