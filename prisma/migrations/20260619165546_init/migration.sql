-- CreateEnum
CREATE TYPE "DealStatus" AS ENUM ('draft', 'pitched', 'live', 'won');

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "vertical" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "status" "DealStatus" NOT NULL DEFAULT 'draft',
    "subdomain" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandGuide" (
    "id" TEXT NOT NULL,
    "primary" TEXT NOT NULL,
    "secondary" TEXT NOT NULL,
    "logoUrl" TEXT,
    "headingFont" TEXT NOT NULL,
    "bodyFont" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,

    CONSTRAINT "BrandGuide_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Section" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "fields" JSONB NOT NULL,
    "projectId" TEXT NOT NULL,

    CONSTRAINT "Section_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BrandGuide_projectId_key" ON "BrandGuide"("projectId");

-- CreateIndex
CREATE INDEX "Section_projectId_idx" ON "Section"("projectId");

-- AddForeignKey
ALTER TABLE "BrandGuide" ADD CONSTRAINT "BrandGuide_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
