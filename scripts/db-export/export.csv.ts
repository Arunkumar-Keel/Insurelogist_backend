import { PrismaClient } from "@prisma/client-api-engine";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

const SCHEMA_PATH = path.join(
  process.cwd(),
  "apps",
  "api-engine-svc",
  "prisma",
  "schema.prisma"
);


function getModelFieldsFromSchema(modelName: string): string[] {
  const schema = fs.readFileSync(SCHEMA_PATH, "utf8");

  const className = modelName.charAt(0).toUpperCase() + modelName.slice(1);

  // Find the model block
  const regex = new RegExp(`model\\s+${className}\\s+{([\\s\\S]*?)}`, "m");
  const match = schema.match(regex);

  if (!match) {
    console.warn(`Model ${className} not found in schema`);
    return [];
  }

  const body = match[1];

  // Extract fields (ignore relations, indexes, comments)
  return body
    .split("\n")
    .map((l) => l.trim())
    .filter(
      (l) =>
        l &&
        !l.startsWith("//") &&
        !l.startsWith("///") &&
        !l.startsWith("@") &&
        !l.startsWith("}") &&
        !l.includes("[]") && // skip relation arrays
        !l.includes("@relation") &&
        !l.includes("@@") // skip indexes & constraints
    )
    .map((l) => l.split(" ")[0]); // return only field name
}

// ---------------------------------------------
// 🔍 Extract all models from schema.prisma
// ---------------------------------------------
async function getAllModelNames() {
  const schema = fs.readFileSync(SCHEMA_PATH, "utf8");

  const matches = [...schema.matchAll(/model\s+(\w+)\s+{/g)];

  return matches.map((m) => {
    const modelName = m[1];
    return modelName.charAt(0).toLowerCase() + modelName.slice(1);
  });
}

// ---------------------------------------------
// 📤 Export ALL models into CSV files
// ---------------------------------------------
async function exportAllToCSV() {
  const models = await getAllModelNames();

  const exportDir = path.join(process.cwd(), "exports", "api-engine");

  fs.mkdirSync(exportDir, { recursive: true });

  console.log(`Found models: ${models.join(", ")}`);

  for (const model of models) {
    try {
      const rows = await prisma[model].findMany();

      let headers: string[];

      if (rows.length > 0) {
        headers = Object.keys(rows[0]);
      } else {
        headers = getModelFieldsFromSchema(model);
      }

      const csvLines: string[] = [];

      // CSV header row always included
      csvLines.push(headers.join(","));

      // CSV data rows
      for (const row of rows) {
        const values = headers.map((h) => {
          const value = row[h];
          if (value === null || value === undefined) return "";
          return `"${String(value).replace(/"/g, '""')}"`;
        });

        csvLines.push(values.join(","));
      }

      const filePath = path.join(exportDir, `${model}.csv`);
      fs.writeFileSync(filePath, csvLines.join("\n"), "utf-8");

      console.log(`Exported: ${model}.csv`);
    } catch (err) {
      console.error(`Error exporting ${model}:`, err);
    }
  }
}

exportAllToCSV().finally(() => prisma.$disconnect());
