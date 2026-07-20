import { NextResponse } from "next/server";

/**
 * /api/meetings/controls — DEPRECATED
 *
 * The Meetings module has been temporarily suspended pending platform
 * stabilization. This endpoint returns 410 Gone.
 * It will be re-enabled when the Meetings module is reinstated.
 */
export async function GET() {
  return NextResponse.json(
    { error: "Meetings module is temporarily suspended", suspended: true },
    { status: 410 }
  );
}

export async function POST() {
  return NextResponse.json(
    { error: "Meetings module is temporarily suspended", suspended: true },
    { status: 410 }
  );
}
