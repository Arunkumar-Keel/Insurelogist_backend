/*
  Warnings:

  - A unique constraint covering the columns `[entity_id]` on the table `proposal_transactions` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "proposal_transactions_entity_id_key" ON "public"."proposal_transactions"("entity_id");
