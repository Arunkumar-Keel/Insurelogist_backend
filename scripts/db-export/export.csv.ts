import { PrismaClient } from "@prisma/client-api-engine";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

async function getAllModelNames() {
  const schemaPath = path.join(
    process.cwd(),
    "apps",
    "api-engine-svc",
    "prisma",
    "schema.prisma"
  );

  const schema = fs.readFileSync(schemaPath, "utf8");
  
  const matches = [...schema.matchAll(/model\s+(\w+)\s+{/g)];

  return matches.map((m) => {
    const modelName = m[1];
    return modelName.charAt(0).toLowerCase() + modelName.slice(1);
  });
}

async function exportAllToCSV() {
  const models = await getAllModelNames();

  const exportDir = path.join(process.cwd(), "exports/master-management");
  if (!fs.existsSync(exportDir)) fs.mkdirSync(exportDir);

  console.log(`Found models: ${models.join(", ")}`);

  for (const model of models) {
    try {
      const rows = await prisma[model].findMany();

      if (!rows.length) {
        console.log(`Skipping ${model} (no data)...`);
        continue;
      }

      const filePath = path.join(exportDir, `${model}.csv`);
      const headers = Object.keys(rows[0]) as string[];
      const csvLines: string[] = [];

      csvLines.push(headers.join(","));

      for (const row of rows) {
        const values = headers.map((h) => {
          const value = row[h];
          if (value === null || value === undefined) return "";
          return `"${String(value).replace(/"/g, '""')}"`;
        });
        csvLines.push(values.join(","));
      }

      fs.writeFileSync(filePath, csvLines.join("\n"), "utf-8");
      console.log(`Exported: ${model}.csv`);
    } catch (err) {
      console.error(`Error exporting ${model}:`, err);
    }
  }
}

exportAllToCSV().finally(() => prisma.$disconnect());
