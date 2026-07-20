import { NextResponse } from "next/server";

export async function GET() {
  // In a real production app, this would query a database.
  // For now, we statically define the latest app version and the direct download URL.
  // When a new version is built, this file can be updated to prompt users.
  return NextResponse.json({
    latestVersion: "1.0.1",
    minRequiredVersion: "1.0.0",
    releaseNotes: "Performance improvements and native mobile interface updates.",
    // Link to the GitHub releases or a direct APK host
    downloadUrl: "https://github.com/way-makers-1/way-makers-mobile-/actions"
  });
}
