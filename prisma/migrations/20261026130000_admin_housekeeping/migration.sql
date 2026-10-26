-- AlterTable
ALTER TABLE "ContactMessage" ADD COLUMN     "handledAt" TIMESTAMP(3),
ADD COLUMN     "handledBy" TEXT;

-- CreateTable
CREATE TABLE "AdminDismissal" (
    "id" TEXT NOT NULL,
    "adminEmail" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "itemState" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminDismissal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminDismissal_adminEmail_itemId_key" ON "AdminDismissal"("adminEmail", "itemId");


-- Server-only table: no client access through the Supabase API.
ALTER TABLE "public"."AdminDismissal" ENABLE ROW LEVEL SECURITY;
