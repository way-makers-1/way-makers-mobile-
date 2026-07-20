import { NextResponse, type NextRequest } from "next/server";

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return NextResponse.json(
    { error: "Community module is temporarily suspended. Post edits history is unavailable." },
    { status: 410 }
  );
}
