-- CreateEnum
CREATE TYPE "GameMode" AS ENUM ('CLASSIC', 'REVERSE', 'GORBOV', 'LETTERS');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('IN_PROGRESS', 'FINISHED', 'ABANDONED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "displayName" VARCHAR(32),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mode" "GameMode" NOT NULL,
    "size" INTEGER NOT NULL,
    "cells" JSONB NOT NULL,
    "sequence" JSONB NOT NULL,
    "fixation" BOOLEAN NOT NULL DEFAULT false,
    "status" "SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "serverDurationMs" INTEGER,
    "correctTaps" INTEGER NOT NULL DEFAULT 0,
    "wrongTaps" INTEGER NOT NULL DEFAULT 0,
    "accuracy" DOUBLE PRECISION,
    "avgReactionMs" INTEGER,
    "bestReactionMs" INTEGER,
    "worstReactionMs" INTEGER,

    CONSTRAINT "GameSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tap" (
    "id" SERIAL NOT NULL,
    "sessionId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "target" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "correct" BOOLEAN NOT NULL,
    "atMs" INTEGER NOT NULL,
    "reactionMs" INTEGER NOT NULL,

    CONSTRAINT "Tap_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "User_lastSeenAt_idx" ON "User"("lastSeenAt");

-- CreateIndex
CREATE INDEX "GameSession_userId_startedAt_idx" ON "GameSession"("userId", "startedAt" DESC);

-- CreateIndex
CREATE INDEX "GameSession_userId_status_mode_size_idx" ON "GameSession"("userId", "status", "mode", "size");

-- CreateIndex
CREATE INDEX "GameSession_mode_size_durationMs_idx" ON "GameSession"("mode", "size", "durationMs");

-- CreateIndex
CREATE INDEX "Tap_sessionId_atMs_idx" ON "Tap"("sessionId", "atMs");

-- AddForeignKey
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tap" ADD CONSTRAINT "Tap_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
