-- AlterTable
ALTER TABLE "photo" ADD COLUMN     "video_duration" INTEGER,
ADD COLUMN     "video_url" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "photo_video_url_key" ON "photo"("video_url");
