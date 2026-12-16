CREATE TABLE "FreeAnswerUsage" (
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "answerHash" TEXT,
  "voicedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "FreeAnswerUsage_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "FreeAnswerUsage_createdAt_idx" ON "FreeAnswerUsage"("createdAt");
