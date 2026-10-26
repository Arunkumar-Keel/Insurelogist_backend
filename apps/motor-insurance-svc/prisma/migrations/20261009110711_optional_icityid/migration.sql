-- DropForeignKey
ALTER TABLE "public"."insurer_rto" DROP CONSTRAINT "insurer_rto_i_city_id_fkey";

-- AlterTable
ALTER TABLE "insurer_rto" ALTER COLUMN "i_city_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "insurer_rto" ADD CONSTRAINT "insurer_rto_i_city_id_fkey" FOREIGN KEY ("i_city_id") REFERENCES "insurer_city"("id") ON DELETE SET NULL ON UPDATE CASCADE;
