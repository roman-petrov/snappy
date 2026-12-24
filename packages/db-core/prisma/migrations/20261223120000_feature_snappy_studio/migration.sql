-- CreateTable
CREATE TABLE "studio_chat" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "scenario" TEXT NOT NULL DEFAULT 'ask',
    "preview" TEXT NOT NULL DEFAULT '',
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "studio_chat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "studio_preference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "studio_preference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "studio_context" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "src" TEXT NOT NULL DEFAULT '',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "studio_context_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "studio_profile" (
    "userId" TEXT NOT NULL,
    "style" TEXT NOT NULL DEFAULT 'balanced',
    "learning" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "studio_profile_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "studio_chat_userId_updatedAt_id_idx" ON "studio_chat"("userId", "updatedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "studio_preference_userId_category_idx" ON "studio_preference"("userId", "category");

-- CreateIndex
CREATE INDEX "studio_context_userId_createdAt_idx" ON "studio_context"("userId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "studio_chat" ADD CONSTRAINT "studio_chat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "studio_preference" ADD CONSTRAINT "studio_preference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "studio_context" ADD CONSTRAINT "studio_context_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "studio_profile" ADD CONSTRAINT "studio_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
