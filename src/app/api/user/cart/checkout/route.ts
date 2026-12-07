import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/get-session";

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Development checkout is unavailable" }, { status: 404 });
  }

  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "A checkout outcome and non-empty cart are required" }, { status: 400 });
    }

    const data = body as Record<string, unknown>;
    const outcome = data.outcome;
    const itemCount = data.itemCount;
    if (
      (outcome !== "success" && outcome !== "failure") ||
      typeof itemCount !== "number" ||
      !Number.isInteger(itemCount) ||
      itemCount < 1
    ) {
      return NextResponse.json({ error: "A valid checkout outcome and non-empty cart are required" }, { status: 400 });
    }

    if (outcome === "failure") {
      return NextResponse.json(
        { outcome, error: "Simulated checkout failed. Your cart has not been changed." },
        { status: 402 },
      );
    }

    return NextResponse.json(
      { outcome, message: "Simulated checkout succeeded. Your cart has been cleared." },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to complete checkout" },
      { status: 500 },
    );
  }
}
