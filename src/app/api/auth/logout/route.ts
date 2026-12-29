import { NextRequest, NextResponse } from "next/server";

import { destroySession } from "@/lib/auth";
import { isSameOriginRequest } from "@/lib/request-security";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { message: "Cross-origin request rejected" },
      { status: 403 },
    );
  }

  await destroySession();

  return NextResponse.json({
    message: "Logged out successfully",
  });
}
