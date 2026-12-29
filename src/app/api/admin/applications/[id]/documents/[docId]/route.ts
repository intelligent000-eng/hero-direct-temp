import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getApplicationDocumentFromDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string; docId: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const { id, docId } = await context.params;
    const doc = await getApplicationDocumentFromDb(id, docId);
    if (!doc) {
      return NextResponse.json(
        { error: "Verification document not found." },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const asAttachment = searchParams.get("download") === "1";
    const safeName = doc.fileName.replace(/["\r\n]/g, "_");
    const bytes = Buffer.from(doc.contentBase64, "base64");

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Length": String(bytes.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `${asAttachment ? "attachment" : "inline"}; filename="${safeName}"`,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/applications/[id]/documents/[docId] error:", err);
    return NextResponse.json(
      { error: "Failed to load verification document." },
      { status: 500 }
    );
  }
}
