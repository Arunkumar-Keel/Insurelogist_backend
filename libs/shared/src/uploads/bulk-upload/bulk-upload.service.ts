// import { Injectable, BadRequestException } from '@nestjs/common';
// import * as XLSX from 'xlsx';
// import Papa from 'papaparse';
// import { PrismaService } from 'apps/master-management-svc/src/prisma/prisma.service';
// import { BulkUploadConfig } from './bulk-upload.config';
// import { ForeignKeyConfig } from '@app/shared/interfaces/configs-handler.interface';
// import * as Handlers from './bulk-upload.handlers'; // 👈 custom handlers live here

// @Injectable()
// export class BulkUploadService {
//   constructor(private prisma: PrismaService) {}

//   async handleUpload(entity: string, fileBuffer: Buffer, filename: string) {
//     if (!fileBuffer) throw new BadRequestException('No file uploaded');

//     const config = BulkUploadConfig[entity];
//     if (!config) throw new BadRequestException(`Unsupported entity: ${entity}`);

//     // 1️⃣ Parse CSV / Excel
//     let rows: any[] = [];
//     if (filename.endsWith('.csv')) {
//       rows = Papa.parse(fileBuffer.toString(), { header: true }).data;
//     } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
//       const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
//       const sheet = workbook.Sheets[workbook.SheetNames[0]];
//       rows = XLSX.utils.sheet_to_json(sheet);
//     } else {
//       throw new BadRequestException('Only CSV or Excel files are supported');
//     }

//     // 2️⃣ Validate Required Fields
//     for (const [i, row] of rows.entries()) {
//       for (const f of config.requiredFields) {
//         if (!row[f]) {
//           throw new BadRequestException(`Row ${i + 1}: Missing required field ${f}`);
//         }
//       }
//     }

//     // 3️⃣ Validate Foreign Keys
//     if (config.foreignKeys) {
//       for (const [fkField, fkConfig] of Object.entries(config.foreignKeys) as [string, ForeignKeyConfig][]) {
//         const uniqueValues = [...new Set(rows.map(r => r[fkField]))];

//         const found = await this.prisma[fkConfig.table].findMany({
//           where: { [fkConfig.field]: { in: uniqueValues } },
//           select: { [fkConfig.field]: true },
//         });

//         const validSet = new Set(found.map(x => x[fkConfig.field]));
//         for (const value of uniqueValues) {
//           if (!validSet.has(value)) {
//             throw new BadRequestException(
//               `Foreign key violation: ${fkField}=${value} not found in ${fkConfig.table}`,
//             );
//           }
//         }
//       }
//     }

//     // 4️⃣ Custom handler logic (if defined in config)
//     if (config.handler && typeof Handlers[config.handler] === 'function') {
//       let inserted = 0;
//       for (const row of rows) {
//         try {
//           await Handlers[config.handler](this.prisma, row);
//           inserted++;
//         } catch (err) {
//           console.error(`Row failed: ${JSON.stringify(row)} -> ${err.message}`);
//         }
//       }
//       return { success: true, count: inserted };
//     }

//     // 5️⃣ Default bulk insert
//     return this.prisma[config.table].createMany({
//       data: rows,
//       skipDuplicates: true,
//     });
//   }
// }
