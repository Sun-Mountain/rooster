CREATE TYPE "OpenPracticeRepeatType" AS ENUM ('ONCE', 'WEEKLY');

CREATE TABLE "open_practice" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "startDate" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "repeatType" "OpenPracticeRepeatType" NOT NULL DEFAULT 'ONCE',
    "repeatUntil" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "open_practice_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "open_practice_startDate_idx" ON "open_practice"("startDate");
