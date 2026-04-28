-- AlterTable
ALTER TABLE "motor_key_value_store" ADD COLUMN     "is_t_w" BOOLEAN DEFAULT false;

-- CreateIndex
CREATE INDEX "motor_key_value_store_is_t_w_idx" ON "motor_key_value_store"("is_t_w");
