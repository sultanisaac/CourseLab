import { NextResponse } from "next/server";
import { buildTrialIcsContent } from "@/lib/ics";
import { getLocalizedText } from "@/lib/schemas/common";
import { getAllBranches, getProgramBySlug, getTrialBookingById } from "@/server/repositories";

export async function GET(_request: Request, context: { params: Promise<{ trialId: string }> }) {
  const { trialId } = await context.params;
  const trial = await getTrialBookingById(trialId);
  if (!trial) {
    return NextResponse.json({ error: "Trial booking not found" }, { status: 404 });
  }

  const [program, branches] = await Promise.all([
    getProgramBySlug(trial.programSlug),
    getAllBranches(),
  ]);

  const programName = program ? getLocalizedText(program.name, trial.locale) : trial.programSlug;
  const branch = trial.branchId ? branches.find((b) => b.id === trial.branchId) : null;
  const location = branch ? branch.address : "Online (Zoom / Google Meet)";

  const ics = buildTrialIcsContent({
    trialId: trial.id,
    title: `CourseLab Trial: ${programName} (${trial.level})`,
    description: `Student: ${trial.studentName} | Booking Ref: ${trial.id}`,
    location,
    startDate: new Date(trial.scheduledAtIso),
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="courselab-trial-${trial.id}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
