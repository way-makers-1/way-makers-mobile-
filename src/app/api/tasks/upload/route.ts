import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * POST /api/tasks/upload  [DEPRECATED]
 *
 * This endpoint is deprecated. The platform now uses link-based submissions
 * (Google Drive, OneDrive, etc.) submitted directly to /api/tasks/submissions.
 *
 * Kept for backward compatibility with any existing clients.
 *
 * Generates a Cloudflare R2 pre-signed PUT URL so the client can upload
 * a file directly to R2 without routing it through our server.
 */
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { taskId, fileName, fileType, fileSize } = body;

  if (!taskId || !fileName || !fileType) {
    return NextResponse.json({ error: "Missing required fields: taskId, fileName, fileType" }, { status: 400 });
  }

  // Validate file size (max 50MB)
  const MAX_SIZE = 50 * 1024 * 1024;
  if (fileSize && fileSize > MAX_SIZE) {
    return NextResponse.json({ error: "File size exceeds 50MB limit" }, { status: 400 });
  }

  // Build R2 object key: submissions/{taskId}/{userId}/{timestamp}-{fileName}
  const timestamp = Date.now();
  const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const objectKey = `submissions/${taskId}/${user.id}/${timestamp}-${safeFileName}`;

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return NextResponse.json({ error: "Storage not configured" }, { status: 500 });
  }

  try {
    // Use AWS Signature V4 to generate pre-signed URL for R2 (S3-compatible)
    const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
    const region = "auto";
    const service = "s3";
    const expiresIn = 300; // 5 minutes

    const now = new Date();
    const dateStamp = now.toISOString().replace(/[:-]|\.\d{3}/g, "").slice(0, 8);
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "").slice(0, 15) + "Z";

    const credential = `${accessKeyId}/${dateStamp}/${region}/${service}/aws4_request`;
    const signedHeaders = "host";
    const host = `${accountId}.r2.cloudflarestorage.com`;

    const queryParams = [
      `X-Amz-Algorithm=AWS4-HMAC-SHA256`,
      `X-Amz-Credential=${encodeURIComponent(credential)}`,
      `X-Amz-Date=${amzDate}`,
      `X-Amz-Expires=${expiresIn}`,
      `X-Amz-SignedHeaders=${signedHeaders}`,
    ].join("&");

    const canonicalRequest = [
      "PUT",
      `/${bucketName}/${objectKey}`,
      queryParams,
      `host:${host}\n`,
      signedHeaders,
      "UNSIGNED-PAYLOAD",
    ].join("\n");

    const encoder = new TextEncoder();

    async function hmacSign(key: ArrayBuffer, data: string): Promise<ArrayBuffer> {
      const cryptoKey = await crypto.subtle.importKey(
        "raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" as const }, false, ["sign"]
      );
      return crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data));
    }

    const baseKey = encoder.encode(`AWS4${secretAccessKey}`).buffer as ArrayBuffer;
    const dateKey = await hmacSign(baseKey, dateStamp);
    const regionKey = await hmacSign(dateKey, region);
    const serviceKey = await hmacSign(regionKey, service);
    const signingKey = await hmacSign(serviceKey, "aws4_request");

    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(canonicalRequest));
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      `${dateStamp}/${region}/${service}/aws4_request`,
      hashHex,
    ].join("\n");

    const signatureBuffer = await hmacSign(signingKey, stringToSign);
    const signature = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const uploadUrl = `${endpoint}/${bucketName}/${encodeURIComponent(objectKey)}?${queryParams}&X-Amz-Signature=${signature}`;
    const publicUrl = `${endpoint}/${bucketName}/${objectKey}`;

    return NextResponse.json({
      uploadUrl,
      publicUrl,
      key: objectKey,
      expiresIn,
    });
  } catch (err: unknown) {
    console.error("R2 pre-signed URL generation error:", err);
    return NextResponse.json({ error: "Failed to generate upload URL" }, { status: 500 });
  }
}
