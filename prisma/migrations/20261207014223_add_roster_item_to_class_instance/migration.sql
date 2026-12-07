/*
  Warnings:

  - You are about to drop the column `classTermRosterId` on the `roster_item` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[classTermDetailsId]` on the table `class_instance` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[classInstanceId,userId]` on the table `roster_item` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `classInstanceId` to the `roster_item` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "roster_item" DROP COLUMN "classTermRosterId",
ADD COLUMN     "classInstanceId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "class_instance_classTermDetailsId_key" ON "class_instance"("classTermDetailsId");

-- CreateIndex
CREATE UNIQUE INDEX "roster_item_classInstanceId_userId_key" ON "roster_item"("classInstanceId", "userId");

-- AddForeignKey
ALTER TABLE "roster_item" ADD CONSTRAINT "roster_item_classInstanceId_fkey" FOREIGN KEY ("classInstanceId") REFERENCES "class_instance"("id") ON DELETE CASCADE ON UPDATE CASCADE;
