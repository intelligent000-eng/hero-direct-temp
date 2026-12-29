import { NextRequest, NextResponse } from "next/server";
import { hashPassword, verifyEmailVerificationToken } from "@/lib/auth";
import {
  ApplicationDocType,
  createContractorApplicationInDb,
  DuplicateContractorEmailError,
  findContractorEmailConflictInDb,
  listContractorsAndApplications,
} from "@/lib/db";
import { notifyApplicationReceived } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DOC_BYTES = 2 * 1024 * 1024; // 2 MB per file (fits cleanly under Vercel 4.5 MB body limit)
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function inferMimeType(fileName: string, rawType: string): string {
  const clean = rawType.trim().toLowerCase();
  if (ALLOWED_MIME_TYPES.has(clean)) {
    return clean === "image/jpg" ? "image/jpeg" : clean;
  }
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return clean;
}

async function parseFormDataFile(
  entry: FormDataEntryValue | null,
  docType: ApplicationDocType,
  friendlyLabel: string
): Promise<{
  docType: ApplicationDocType;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentBase64: string;
}> {
  if (!entry || typeof entry === "string" || entry.size === 0) {
    throw new Error(`${friendlyLabel} file is required.`);
  }
  if (entry.size > MAX_DOC_BYTES) {
    throw new Error(`${friendlyLabel} must be 2 MB or smaller.`);
  }
  const fileName = entry.name || `${docType}.pdf`;
  const mimeType = inferMimeType(fileName, entry.type || "");
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error(
      `${friendlyLabel} must be a PDF, JPG, PNG, or WEBP file.`
    );
  }
  const buffer = Buffer.from(await entry.arrayBuffer());
  return {
    docType,
    fileName,
    mimeType,
    sizeBytes: buffer.length,
    contentBase64: buffer.toString("base64"),
  };
}

export async function GET() {
  try {
    const data = await listContractorsAndApplications();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/pros error:", err);
    return NextResponse.json(
      { error: "Failed to load contractors from database." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

    let businessName = "";
    let tradeSlug = "hvac";
    let primaryRegion = "Toronto";
    let licenseNumber = "";
    let contactEmail = "";
    let contactPhone = "";
    let fsaPrefixes = "";
    let password = "";
    let emailVerificationToken = "";
    const documents: {
      docType: ApplicationDocType;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      contentBase64: string;
    }[] = [];

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      businessName = String(form.get("businessName") ?? "").trim();
      tradeSlug = String(form.get("tradeSlug") ?? "hvac").trim();
      primaryRegion = String(form.get("primaryRegion") ?? "Toronto").trim();
      licenseNumber = String(form.get("licenseNumber") ?? "").trim();
      contactEmail = String(form.get("contactEmail") ?? "").trim().toLowerCase();
      contactPhone = String(form.get("contactPhone") ?? "").trim();
      fsaPrefixes = String(form.get("fsaPrefixes") ?? "").trim();
      password = String(form.get("password") ?? "");
      emailVerificationToken = String(form.get("emailVerificationToken") ?? "").trim();

      try {
        documents.push(
          await parseFormDataFile(
            form.get("proofOfAddress"),
            "proof_of_address_id",
            "Proof of Address (Bank Statement / Driver's Licence)"
          ),
          await parseFormDataFile(
            form.get("articlesOfIncorporation"),
            "articles_of_incorporation",
            "Articles of Incorporation"
          )
        );
      } catch (fileErr) {
        return NextResponse.json(
          {
            error:
              fileErr instanceof Error
                ? fileErr.message
                : "Invalid verification document uploaded.",
          },
          { status: 400 }
        );
      }
    } else {
      const body = (await request.json()) as {
        businessName?: string;
        tradeSlug?: string;
        primaryRegion?: string;
        licenseNumber?: string;
        contactEmail?: string;
        contactPhone?: string;
        fsaPrefixes?: string;
        password?: string;
        emailVerificationToken?: string;
        documents?: {
          docType?: ApplicationDocType;
          fileName?: string;
          mimeType?: string;
          contentBase64?: string;
        }[];
      };

      businessName = (body.businessName ?? "").trim();
      tradeSlug = (body.tradeSlug ?? "hvac").trim();
      primaryRegion = (body.primaryRegion ?? "Toronto").trim();
      licenseNumber = (body.licenseNumber ?? "").trim();
      contactEmail = (body.contactEmail ?? "").trim().toLowerCase();
      contactPhone = (body.contactPhone ?? "").trim();
      fsaPrefixes = (body.fsaPrefixes ?? "").trim();
      password = body.password ?? "";
      emailVerificationToken = (body.emailVerificationToken ?? "").trim();

      for (const rawDoc of body.documents ?? []) {
        if (
          (rawDoc.docType === "proof_of_address_id" ||
            rawDoc.docType === "articles_of_incorporation") &&
          rawDoc.contentBase64
        ) {
          const buf = Buffer.from(rawDoc.contentBase64, "base64");
          if (buf.length === 0 || buf.length > MAX_DOC_BYTES) {
            return NextResponse.json(
              { error: "Each verification document must be between 1 B and 2 MB." },
              { status: 400 }
            );
          }
          const mimeType = inferMimeType(
            rawDoc.fileName ?? `${rawDoc.docType}.pdf`,
            rawDoc.mimeType ?? ""
          );
          if (!ALLOWED_MIME_TYPES.has(mimeType)) {
            return NextResponse.json(
              { error: "Documents must be PDF, JPG, PNG, or WEBP." },
              { status: 400 }
            );
          }
          documents.push({
            docType: rawDoc.docType,
            fileName: rawDoc.fileName || `${rawDoc.docType}.pdf`,
            mimeType,
            sizeBytes: buf.length,
            contentBase64: rawDoc.contentBase64,
          });
        }
      }

      const hasAddress = documents.some(
        (d) => d.docType === "proof_of_address_id"
      );
      const hasArticles = documents.some(
        (d) => d.docType === "articles_of_incorporation"
      );
      if (!hasAddress || !hasArticles) {
        return NextResponse.json(
          {
            error:
              "Upload both Proof of Address (Bank Statement / Driver's Licence) and Articles of Incorporation.",
          },
          { status: 400 }
        );
      }
    }

    if (!businessName) {
      return NextResponse.json(
        { error: "Registered business name is required." },
        { status: 400 }
      );
    }
    if (!contactEmail) {
      return NextResponse.json(
        { error: "Dispatch email is required for contractor sign-up." },
        { status: 400 }
      );
    }
    const existingConflict = await findContractorEmailConflictInDb(contactEmail);
    if (existingConflict) {
      return NextResponse.json(
        { error: new DuplicateContractorEmailError(existingConflict).message },
        { status: 409 }
      );
    }
    if (!verifyEmailVerificationToken(emailVerificationToken, contactEmail)) {
      return NextResponse.json(
        {
          error:
            "Verify your email with the 6-digit code sent to your inbox before submitting.",
        },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Create a password with at least 8 characters." },
        { status: 400 }
      );
    }

    const application = await createContractorApplicationInDb({
      businessName,
      tradeSlug,
      primaryRegion,
      licenseNumber,
      contactEmail,
      contactPhone,
      fsaPrefixes,
      passwordHash: hashPassword(password),
      emailVerified: true,
      documents,
    });

    const notifications = await notifyApplicationReceived(application);

    return NextResponse.json(
      { application, notificationsCount: notifications.length },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DuplicateContractorEmailError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("POST /api/pros error:", err);
    return NextResponse.json(
      { error: "Failed to submit contractor application." },
      { status: 500 }
    );
  }
}
