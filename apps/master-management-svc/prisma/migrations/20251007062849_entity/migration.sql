/*
  Warnings:

  - A unique constraint covering the columns `[id]` on the table `general_entity_type` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "general_entity_type_id_key" ON "public"."general_entity_type"("id");
