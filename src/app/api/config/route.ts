import { NextResponse } from "next/server";
import servicesConfig from "@/lib/data/services_config.json";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET() {
  const defaults = {
    google_drive: false,
    storage_destination: "r2"
  };

  try {
    return NextResponse.json({
      google_drive_enabled: !!servicesConfig.google_drive,
      storage_destination: servicesConfig.storage_destination || "r2"
    });
  } catch (e) {
    console.error("Error reading services_config.json:", e);
    return NextResponse.json({
      google_drive_enabled: defaults.google_drive,
      storage_destination: defaults.storage_destination
    });
  }
}
