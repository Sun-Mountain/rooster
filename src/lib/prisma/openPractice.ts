import db from "@/lib/prisma";
import { OpenPractice } from "../../../generated/prisma/client";
import { OpenPracticeProps } from "@/lib/props";

export interface OpenPracticeInput {
  name: string;
  description?: string;
  startDate: string;
  startTime: string;
  endTime: string;
  repeatType: OpenPracticeProps["repeatType"];
  repeatUntil?: string;
}

export const getAllOpenPractices = async (): Promise<OpenPracticeProps[]> => {
  return db.openPractice.findMany({
    select: {
      id: true,
      name: true,
      description: true,
      startDate: true,
      startTime: true,
      endTime: true,
      repeatType: true,
      repeatUntil: true,
    },
    orderBy: [{ startDate: "asc" }, { startTime: "asc" }],
  });
};

export const createOpenPractice = async (data: OpenPracticeInput): Promise<OpenPractice> => {
  return db.openPractice.create({
    data: {
      ...data,
      repeatUntil: data.repeatType === "WEEKLY" ? data.repeatUntil : null,
    },
  });
};
