import { NextRequest, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { createDocumentSchema } from "@/lib/validations";
import { createDocument, getUserDocuments } from "@/services/document.service";
import { isSameOriginRequest } from "@/lib/request-security";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const documents = await getUserDocuments(user.id);

    return NextResponse.json({ documents });
  } catch (error) {
    console.error("Fetch documents error:", error);

    return NextResponse.json(
      { message: "Failed to fetch documents" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body: unknown = await request.json();

    const result = createDocumentSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          message: "Invalid document data",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const document = await createDocument(
      user.id,
      result.data.title,
      result.data.content,
    );

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error("Create document error:", error);

    return NextResponse.json(
      { message: "Failed to create document" },
      { status: 500 },
    );
  }
}
