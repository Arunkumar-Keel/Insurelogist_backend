import { PrismaService } from "../src/prisma/prisma.service";

export async function createBodyStyle(prisma: PrismaService, row: any) {
  // Check if the body type exists
  const bodyType = await prisma.motorBodyType.findUnique({
    where: { iplBodyTypeId: row.iplBodyTypeId },
  });

  if (!bodyType) {
    throw new Error(`MotorBodyType not found for iplBodyTypeId=${row.iplBodyTypeId}`);
  }

  return prisma.motorBodyStyle.create({
    data: {
      iplBodyStyleId: row.iplBodyStyleId,
      name: row.name,
      iplBodyTypeId: row.iplBodyTypeId,
      motorBodyTypeId: bodyType.id,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}

