import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const suspendedResponse = () =>
  NextResponse.json(
    {
      error: "Community module is temporarily suspended",
      suspended: true,
    },
    { status: 410 },
  );

export async function GET() {
  return suspendedResponse();
}

export async function POST() {
  return suspendedResponse();
}

export async function PATCH() {
  return suspendedResponse();
}

export async function DELETE() {
  return suspendedResponse();
}
