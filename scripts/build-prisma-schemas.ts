import fs from "fs";
import path from "path";

const configPath = path.resolve("libs/shared/src/prisma/config/prisma.enum-config.json");
const sharedEnumsDir = path.resolve(
  "libs/shared/src/prisma/shared-enums"
);

const config: Record<string, string[]> = JSON.parse(
  fs.readFileSync(configPath, "utf-8")
);

for (const [service, enumFiles] of Object.entries(config)) {
  const baseSchemaPath = path.resolve(
    `apps/${service}/prisma/schema.prisma`
  );
  const targetSchemaPath = path.resolve(`apps/${service}/prisma/new.schema.prisma`);
  
  if (!fs.existsSync(baseSchemaPath)) {
    console.warn(`Base schema not found for ${service}: ${baseSchemaPath}`);
    continue;
  }

  const baseSchema = fs.readFileSync(baseSchemaPath, "utf-8");

  let mergedEnums = "";
  for (const enumFile of enumFiles) {
    const enumPath = path.join(sharedEnumsDir, enumFile);
    if (fs.existsSync(enumPath)) {
      mergedEnums += fs.readFileSync(enumPath, "utf-8") + "\n\n";
    } else {
      console.warn(`Enum file not found: ${enumPath}`);
    }
  }
  
  const mergedSchema = `${mergedEnums.trim()}\n\n${baseSchema.trim()}\n`;

  fs.writeFileSync(targetSchemaPath, mergedSchema);
  console.log(`Merged schema written for ${service}: ${targetSchemaPath}`);
}
