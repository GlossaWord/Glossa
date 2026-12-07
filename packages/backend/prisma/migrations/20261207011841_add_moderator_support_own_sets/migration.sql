-- CreateEnum
CREATE TYPE "support_status" AS ENUM ('WAITING', 'ANSWERED');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_moderator" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "words" ADD COLUMN     "set_id" INTEGER;

-- CreateTable
CREATE TABLE "own_word_sets" (
    "id" SERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(30) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "own_word_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_messages" (
    "id" SERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "status" "support_status" NOT NULL DEFAULT 'WAITING',
    "is_spam" BOOLEAN NOT NULL DEFAULT false,
    "reply" TEXT,
    "answered_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answered_at" TIMESTAMP(3),

    CONSTRAINT "support_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "own_word_sets_user_id_idx" ON "own_word_sets"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "own_word_sets_user_id_name_key" ON "own_word_sets"("user_id", "name");

-- CreateIndex
CREATE INDEX "support_messages_user_id_created_at_idx" ON "support_messages"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "support_messages_status_created_at_idx" ON "support_messages"("status", "created_at");

-- CreateIndex
CREATE INDEX "words_set_id_idx" ON "words"("set_id");

-- AddForeignKey
ALTER TABLE "words" ADD CONSTRAINT "words_set_id_fkey" FOREIGN KEY ("set_id") REFERENCES "own_word_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "own_word_sets" ADD CONSTRAINT "own_word_sets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_messages" ADD CONSTRAINT "support_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_messages" ADD CONSTRAINT "support_messages_answered_by_fkey" FOREIGN KEY ("answered_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
