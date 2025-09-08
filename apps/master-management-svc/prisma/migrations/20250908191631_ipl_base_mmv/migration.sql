-- CreateTable
CREATE TABLE "public"."vehicle_make" (
    "ipl_make_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo" TEXT,
    "ipl_vehicle_category" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicle_make_pkey" PRIMARY KEY ("ipl_make_id")
);

-- CreateTable
CREATE TABLE "public"."vehicle_model" (
    "ipl_model_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ipl_vehicle_category" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "ipl_make_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicle_model_pkey" PRIMARY KEY ("ipl_model_id")
);

-- CreateTable
CREATE TABLE "public"."vehicle_variant" (
    "ipl_variant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "launch_year" INTEGER,
    "ipl_vehicle_category" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "ipl_model_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicle_variant_pkey" PRIMARY KEY ("ipl_variant_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_model_name_ipl_make_id_key" ON "public"."vehicle_model"("name", "ipl_make_id");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_variant_name_ipl_model_id_key" ON "public"."vehicle_variant"("name", "ipl_model_id");

-- AddForeignKey
ALTER TABLE "public"."vehicle_model" ADD CONSTRAINT "vehicle_model_ipl_make_id_fkey" FOREIGN KEY ("ipl_make_id") REFERENCES "public"."vehicle_make"("ipl_make_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."vehicle_variant" ADD CONSTRAINT "vehicle_variant_ipl_model_id_fkey" FOREIGN KEY ("ipl_model_id") REFERENCES "public"."vehicle_model"("ipl_model_id") ON DELETE RESTRICT ON UPDATE CASCADE;
