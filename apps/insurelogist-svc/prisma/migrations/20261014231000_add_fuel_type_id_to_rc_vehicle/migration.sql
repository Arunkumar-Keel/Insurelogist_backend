-- AlterTable
ALTER TABLE "public"."rc_vehicle" ADD COLUMN "fuel_type_id" TEXT;

-- CreateIndex
CREATE INDEX "rc_vehicle_fuel_type_id_idx" ON "public"."rc_vehicle"("fuel_type_id");
