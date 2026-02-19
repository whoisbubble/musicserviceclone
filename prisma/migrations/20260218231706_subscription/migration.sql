/*
  Warnings:

  - You are about to drop the column `lifetimeAccess` on the `Entitlement` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Entitlement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "accessUntil" DATETIME,
    "paidAt" DATETIME,
    CONSTRAINT "Entitlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Entitlement" ("id", "paidAt", "userId") SELECT "id", "paidAt", "userId" FROM "Entitlement";
DROP TABLE "Entitlement";
ALTER TABLE "new_Entitlement" RENAME TO "Entitlement";
CREATE UNIQUE INDEX "Entitlement_userId_key" ON "Entitlement"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
