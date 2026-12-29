import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteContractorFromDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await deleteContractorFromDb(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Verified contractor not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/contractors/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete verified contractor." },
      { status: 500 }
    );
  }
}
