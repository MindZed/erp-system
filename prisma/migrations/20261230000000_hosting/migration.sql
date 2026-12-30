-- CreateTable
CREATE TABLE "HostingService" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "config" JSONB NOT NULL,
    "expires" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HostingService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HostingEvent" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT,
    "invoiceId" TEXT,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HostingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HostingService_expires_idx" ON "HostingService"("expires");

-- CreateIndex
CREATE INDEX "HostingEvent_serviceId_createdAt_idx" ON "HostingEvent"("serviceId", "createdAt");

-- CreateIndex
CREATE INDEX "HostingEvent_invoiceId_idx" ON "HostingEvent"("invoiceId");

-- AddForeignKey
ALTER TABLE "HostingService" ADD CONSTRAINT "HostingService_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HostingEvent" ADD CONSTRAINT "HostingEvent_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "HostingService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HostingEvent" ADD CONSTRAINT "HostingEvent_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
