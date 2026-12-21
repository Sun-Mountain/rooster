import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/get-session";
import { createOpenPractice, getAllOpenPractices } from "@/lib/prisma/openPractice";

const isISODate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
};

const authorizeAdmin = async () => {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN" && session.user.role !== "SUPER") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  return null;
};

export async function GET() {
  const authError = await authorizeAdmin();
  if (authError) return authError;

  try {
    return NextResponse.json(await getAllOpenPractices(), { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load open practices" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const authError = await authorizeAdmin();
  if (authError) return authError;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  try {
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "A valid session is required" }, { status: 400 });
    }

    const data = body as Record<string, unknown>;
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const description = typeof data.description === "string" ? data.description.trim() : "";
    const startDate = data.startDate;
    const startTime = data.startTime;
    const endTime = data.endTime;
    const repeatType = data.repeatType;
    const repeatUntil = data.repeatUntil;

    if (
      !name ||
      !isISODate(startDate) ||
      typeof startTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      typeof endTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
      endTime <= startTime
    ) {
      return NextResponse.json({ error: "Provide a name, valid date, and valid start/end times" }, { status: 400 });
    }

    if (repeatType !== "ONCE" && repeatType !== "WEEKLY") {
      return NextResponse.json({ error: "Choose a valid repeat schedule" }, { status: 400 });
    }

    let weeklyEndDate: string | undefined;
    if (repeatType === "WEEKLY") {
      if (
        !isISODate(repeatUntil) ||
        Date.parse(repeatUntil) - Date.parse(startDate) < 7 * 24 * 60 * 60 * 1000
      ) {
        return NextResponse.json(
          { error: "A weekly session must end at least one week after its first date" },
          { status: 400 },
        );
      }
      weeklyEndDate = repeatUntil;
    }

    const createdPractice = await createOpenPractice({
      name,
      description: description || undefined,
      startDate,
      startTime,
      endTime,
      repeatType,
      repeatUntil: weeklyEndDate,
    });

    return NextResponse.json(createdPractice, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create open practice" },
      { status: 500 },
    );
  }
}
