// import { PrismaService } from 'apps/master-management-svc/src/prisma/prisma.service';

// export async function createBodyStyle(prisma: PrismaService, dto: any) {
//   const bodyType = await prisma.motorBodyType.findUnique({
//     where: { iplBodyTypeId: dto.iplBodyTypeId },
//   });

//   if (!bodyType) {
//     throw new Error(`MotorBodyType not found for iplBodyTypeId=${dto.iplBodyTypeId}`);
//   }

//   return prisma.motorBodyStyle.create({
//     data: {
//       iplBodyStyleId: dto.iplBodyStyleId,
//       name: dto.name,
//       iplBodyTypeId: dto.iplBodyTypeId,
//       motorBodyTypeId: bodyType.id,
//       active: dto.active ?? true,
//       deleted: dto.deleted ?? false,
//       createdBy: dto.createdBy,
//     },
//   });
// }
