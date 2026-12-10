import { NextResponse, NextRequest } from "next/server";
import { deactivateUserById } from "@/lib/prisma/user";

export async function PUT(request: NextRequest) {
  try {
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const deactivatedUser = await deactivateUserById(userId);

    return NextResponse.json(deactivatedUser);
  } catch (error) {
    return NextResponse.json({ error: `${error}` }, { status: 500 });
  }
};