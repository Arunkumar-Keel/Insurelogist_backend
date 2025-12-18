//change client import to match the service being exported
//folder: apps/**svc name**/prisma
//change export to path

import { PrismaClient } from "@prisma/client-orchestration";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

const SCHEMA_PATH = path.join(
  process.cwd(),
  "apps",
  "orchestration-svc",
  "prisma",
  "schema.prisma"
);

function getModelFieldsFromSchema(modelName: string): string[] {
  const schema = fs.readFileSync(SCHEMA_PATH, "utf8");

  const className = modelName.charAt(0).toUpperCase() + modelName.slice(1);

  const regex = new RegExp(`model\\s+${className}\\s+{([\\s\\S]*?)}`, "m");
  const match = schema.match(regex);

  if (!match) {
    console.warn(`Model ${className} not found in schema`);
    return [];
  }

  const body = match[1];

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
        !l.includes("[]") &&
        !l.includes("@relation") &&
        !l.includes("@@")
    )
    .map((l) => l.split(" ")[0]);
}

async function getAllModelNames() {
  const schema = fs.readFileSync(SCHEMA_PATH, "utf8");

  const matches = [...schema.matchAll(/model\s+(\w+)\s+{/g)];

  return matches.map((m) => {
    const modelName = m[1];
    return modelName.charAt(0).toLowerCase() + modelName.slice(1);
  });
}

async function exportAllToCSV() {
  const models = await getAllModelNames();

  const exportDir = path.join(process.cwd(), "exports", "orchestration-svc");

  fs.mkdirSync(exportDir, { recursive: true });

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

      csvLines.push(headers.join(","));

      for (const row of rows) {
        const values = headers.map((h) => {
          const value = row[h];

          if (value === null || value === undefined) return "";

          if (typeof value === "object") {
            return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
          }

          return `"${String(value).replace(/"/g, '""')}"`;
        });

        csvLines.push(values.join(","));
      }

      const filePath = path.join(exportDir, `${model}.csv`);
      fs.writeFileSync(filePath, csvLines.join("\n"), "utf-8");
    } catch (err) {
      console.error(`Error exporting ${model}:`, err);
    }
  }
}

exportAllToCSV().finally(() => prisma.$disconnect());
