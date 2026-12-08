import { Inject } from "@nestjs/common";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import * as path from "path";
import type { Logger } from "pino";
import * as fs from "fs";
import { readFileWithoutExt } from "./read-file.util";

export abstract class BaseSeederService {
  @Inject("LOGGER") protected readonly logger: Logger;
  protected readonly repo: RepositoryService;

  constructor(repo: RepositoryService) {
    this.repo = repo;
  }

  getSeederConfig?(): Record<string, any>;

  // protected normalizeRow(row: any) {

  //   const newRow: any = { ...row };
  //   for (const key of Object.keys(newRow)) {
  //     let val = newRow[key];

  //     // null / undefined
  //     if (val === null || val === undefined) {
  //       newRow[key] = null;
  //       continue;
  //     }

  //     // non-string (already parsed by csv/xlsx)
  //     if (typeof val !== 'string') {
  //       newRow[key] = val;
  //       continue;
  //     }

  //     // trim
  //     val = val.trim();

  //     // remove wrapping quotes FIRST ✅
  //     if (
  //       (val.startsWith('"') && val.endsWith('"')) ||
  //       (val.startsWith("'") && val.endsWith("'"))
  //     ) {
  //       val = val.slice(1, -1).trim();
  //     }

  //     // empty string → null
  //     if (val === '') {
  //       newRow[key] = null;
  //       continue;
  //     }

  //     const lower = val.toLowerCase();

  //     // boolean
  //     if (lower === 'true') {
  //       newRow[key] = true;
  //       continue;
  //     }
  //     if (lower === 'false') {
  //       newRow[key] = false;
  //       continue;
  //     }

  //     // version must stay string
  //     if (key === 'version') {
  //       newRow[key] = val;
  //       continue;
  //     }

  //     // number (pure integer)
  //     if (/^-?\d+$/.test(val)) {
  //       newRow[key] = Number(val);
  //       continue;
  //     }

  //     // ✅ yyyy-mm-dd HH:mm:ss(.SSS)
  //     const sqlDateRegex =
  //       /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;

  //     const sqlMatch = val.match(sqlDateRegex);
  //     if (sqlMatch) {
  //       const [, yyyy, mm, dd, hh, min, ss, ms = '0'] = sqlMatch;
  //       const date = new Date(
  //         Number(yyyy),
  //         Number(mm) - 1,
  //         Number(dd),
  //         Number(hh),
  //         Number(min),
  //         Number(ss),
  //         Number(ms)
  //       );
  //       if (!isNaN(date.getTime())) {
  //         newRow[key] = date;
  //         continue;
  //       }
  //     }

  //     // ISO date
  //     const iso = new Date(val);
  //     if (!isNaN(iso.getTime())) {
  //       newRow[key] = iso;
  //       continue;
  //     }

  //     // JSON
  //     if (
  //       (val.startsWith('{') && val.endsWith('}')) ||
  //       (val.startsWith('[') && val.endsWith(']'))
  //     ) {
  //       try {
  //         newRow[key] = JSON.parse(val);
  //         continue;
  //       } catch {}
  //     }

  //     newRow[key] = val;
  //   }

  //   return newRow;
  // }
  protected normalizeRow(row: any) {
    const newRow: any = { ...row };

    // Remove any empty key (like the trailing empty column)
    if ("" in newRow) {
      delete newRow[""];
    }

    // Check for BOM in the first key and fix it
    const keys = Object.keys(newRow);
    if (keys.length > 0) {
      const firstKey = keys[0];
      // Check if the first key contains a BOM or other invisible characters
      if (
        firstKey.charCodeAt(0) === 0xfeff || // UTF-16 BOM
        firstKey.charCodeAt(0) === 0xfffe || // UTF-16 BOM (swapped)
        firstKey.charCodeAt(0) === 0xefbbbf || // Part of UTF-8 BOM
        firstKey.includes("∩╗┐") || // The visible mojibake
        /^[^\w]/.test(firstKey)
      ) {
        // Starts with non-word character

        // Clean the key - remove any non-word characters from the start
        const cleanedKey = firstKey.replace(/^[^\w]+/, "");
        // console.log(
        //   `[DEBUG] Fixed BOM in key: "${firstKey}" -> "${cleanedKey}"`,
        // );

        // Rename the key
        newRow[cleanedKey] = newRow[firstKey];
        delete newRow[firstKey];
      }
    }

    for (const key of Object.keys(newRow)) {
      let val = newRow[key];

      // null / undefined
      if (val === null || val === undefined) {
        newRow[key] = null;
        continue;
      }

      // non-string (already parsed by csv/xlsx)
      if (typeof val !== "string") {
        newRow[key] = val;
        continue;
      }

      // trim
      val = val.trim();

      // remove wrapping quotes
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1).trim();
      }

      // Handle the string "null" -> convert to actual null
      if (val === "null" || val === "NULL") {
        newRow[key] = null;
        continue;
      }

      // empty string → null
      if (val === "") {
        newRow[key] = null;
        continue;
      }

      const lower = val.toLowerCase();

      // boolean
      if (lower === "true") {
        newRow[key] = true;
        continue;
      }
      if (lower === "false") {
        newRow[key] = false;
        continue;
      }

      // version must stay string
      const forceStringFields = [
        "version",
        "apiVersion",
        "scheduleExpression",
        "cron",
        "name",
        "cronExpression",
        "pincode",
        "pinCode",
        "code",
        "keyName",
        "stateCode",
        "rtoCode",
        "createdBy",
        "taluk",
        "featureCrispValue",
        "featureText",
        "crispValue",
        "normalizedMmv",
        "rtoName",
        "insurerQuestionCode",
        "insurerOptionCode",
        "insurerOptionLabel",
        "scopeKey",
        "questionCode",
        "variantCode"
      ];

      if (forceStringFields.includes(key)) {
        newRow[key] = val;
        continue;
      }

      // number (pure integer or decimal)
      if (/^-?\d+(\.\d+)?$/.test(val)) {
        newRow[key] = Number(val);
        continue;
      }

      // Handle date formats
      // ISO date format
      const isoDate = new Date(val);
      if (!isNaN(isoDate.getTime()) && val.includes("-")) {
        newRow[key] = isoDate;
        continue;
      }

      // Handle the specific date format in your data: "2025-12-04 15:03:05.709"
      if (val.match(/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}\.\d{3}$/)) {
        const [datePart, timePart] = val.split(" ");
        const [year, month, day] = datePart.split("-").map(Number);
        const [time, ms] = timePart.split(".");
        const [hour, minute, second] = time.split(":").map(Number);

        const date = new Date(
          year,
          month - 1,
          day,
          hour,
          minute,
          second,
          parseInt(ms),
        );
        if (!isNaN(date.getTime())) {
          newRow[key] = date;
          continue;
        }
      }

      // DD-MM-YYYY HH:mm(:ss)(.SSS) format
      const ddMmYyyyRegex =
        /^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d{1,3}))?$/;
      const ddMmMatch = val.match(ddMmYyyyRegex);
      if (ddMmMatch) {
        const [, dd, mm, yyyy, hh, min, ss = "0", ms = "0"] = ddMmMatch;
        const date = new Date(
          Number(yyyy),
          Number(mm) - 1,
          Number(dd),
          Number(hh),
          Number(min),
          Number(ss),
          Number(ms.padEnd(3, "0")),
        );
        if (!isNaN(date.getTime())) {
          newRow[key] = date;
          continue;
        }
      }

      // SQL datetime format: "2025-12-04 15:03:05.709"
      const sqlDateRegex =
        /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;
      const sqlMatch = val.match(sqlDateRegex);
      if (sqlMatch) {
        const [, yyyy, mm, dd, hh, min, ss, ms = "0"] = sqlMatch;
        const date = new Date(
          Number(yyyy),
          Number(mm) - 1,
          Number(dd),
          Number(hh),
          Number(min),
          Number(ss),
          Number(ms.padEnd(3, "0")),
        );
        if (!isNaN(date.getTime())) {
          newRow[key] = date;
          continue;
        }
      }

      // JSON - but only for fields that should contain JSON
      if (
        (val.startsWith("{") && val.endsWith("}")) ||
        (val.startsWith("[") && val.endsWith("]"))
      ) {
        try {
          newRow[key] = JSON.parse(val);
          continue;
        } catch { }
      }

      newRow[key] = val;
    }

    return newRow;
  }

  async run(group: string, module: string) {
    const baseDir = path.join(process.cwd(), "seeders", group);

    const xlsxPath = path.join(baseDir, `${module}.xlsx`);
    const csvPath = path.join(baseDir, `${module}.csv`);

    let filePath: string;
    if (fs.existsSync(xlsxPath)) {
      filePath = xlsxPath;
    } else if (fs.existsSync(csvPath)) {
      filePath = csvPath;
    } else {
      throw new Error(
        `Seeder file not found: ${group}/${module} (.xlsx or .csv)`,
      );
    }

    this.logger.info(`Seeding → ${path.basename(filePath)}`);
    const rows = readFileWithoutExt(filePath);

    let inserted = 0;
    let skipped = 0;

    for (const rawRow of rows) {
      const row = this.normalizeRow(rawRow);
      try {
        const success = await this.genericInsert(module, row);
        success ? inserted++ : skipped++;
      } catch (err) {
        this.logger.error(`Seeder error → ${group}.${module}`, err);
        skipped++;
      }
    }

    return { inserted, skipped };
  }

  async genericInsert(table: string, row: any): Promise<boolean> {
    const data = this.normalizeRow(row);

    // Skip rows where all business (non-system) fields are null or empty
    const systemFields = [
      "version",
      "apiVersion",
      "isActive",
      "isDeleted",
      "createdBy",
      "updatedBy",
      "deletedBy",
      "createdAt",
      "updatedAt",
      "deletedAt",
      "isExternalOnlyField",
      "isArrayMapping",
      "arrayDepth",
    ];
    const nonNullBusinessKeys = Object.keys(data).filter(
      (k) =>
        !systemFields.includes(k) &&
        data[k] !== null &&
        data[k] !== undefined &&
        data[k] !== "",
    );
    if (nonNullBusinessKeys.length === 0) {
      return false;
    }

    // Apply defaults
    data.isActive ??= true;
    data.isDeleted ??= false;
    data.createdBy ??= "system";
    if (table === "fieldMapping" || table === "FieldMapping") {
      data.isExternalOnlyField ??= false;
      data.isArrayMapping ??= false;
    }

    // If the row has an explicit id, use upsert so that re-seeding after a
    // reset updates existing records (e.g. workflowStepId changes) instead of
    // silently skipping them.
    if (data.id) {
      const { id, ...updateData } = data;

      // Remove auto-managed fields from the update payload to avoid conflicts
      delete updateData.createdAt;
      delete updateData.createdBy;

      const existing = await this.repo.findFirst(table, {
        id,
        isDeleted: false,
      });

      if (existing) {
        // Record exists → update it with the latest CSV values
        await this.repo.update(table, { id }, updateData);
        return false; // counted as "updated" (skipped in old terminology)
      }

      // Record does not exist → create it
      await this.repo.create(table, data);
      return true;
    }

    // No id provided → always insert
    await this.repo.create(table, data);
    return true;
  }

  /**
   * Fast batch seeder: normalizes, deduplicates, checks existing IDs in bulk,
   * uses createMany (batches of 500) for new rows with row-level fallback on error,
   * and updates existing rows in parallel chunks.
   */
  async seedModuleBatch(
    table: string,
    rawRows: any[],
    options: { batchSize?: number; updateConcurrency?: number } = {},
  ): Promise<{ inserted: number; skipped: number }> {
    const batchSize = options.batchSize ?? 500;
    const updateConcurrency = options.updateConcurrency ?? 20;
    const skipExisting = process.env.SEEDER_SKIP_EXISTING === "true";

    const systemFields = [
      "version",
      "apiVersion",
      "isActive",
      "isDeleted",
      "createdBy",
      "updatedBy",
      "deletedBy",
      "createdAt",
      "updatedAt",
      "deletedAt",
      "isExternalOnlyField",
      "isArrayMapping",
      "arrayDepth",
    ];

    const dedupedById = new Map<string, any>();
    const rowsWithoutId: any[] = [];
    let skipped = 0;

    for (const rawRow of rawRows) {
      const data = this.normalizeRow(rawRow);
      const nonNullBusinessKeys = Object.keys(data).filter(
        (k) =>
          !systemFields.includes(k) &&
          data[k] !== null &&
          data[k] !== undefined &&
          data[k] !== "",
      );
      if (nonNullBusinessKeys.length === 0) {
        skipped++;
        continue;
      }

      data.isActive ??= true;
      data.isDeleted ??= false;
      data.createdBy ??= "system";
      if (table === "fieldMapping" || table === "FieldMapping") {
        data.isExternalOnlyField ??= false;
        data.isArrayMapping ??= false;
      }

      if (data.id) {
        dedupedById.set(String(data.id), data);
      } else {
        rowsWithoutId.push(data);
      }
    }

    const keyedRows = Array.from(dedupedById.values());
    if (keyedRows.length === 0 && rowsWithoutId.length === 0) {
      return { inserted: 0, skipped };
    }

    // Fetch all existing IDs in bulk
    const existingIds = new Set<string>();
    const ids = keyedRows.map((r) => r.id);
    for (let i = 0; i < ids.length; i += 10000) {
      const idSlice = ids.slice(i, i + 10000);
      const found = await this.repo.findAll<any>(table, {
        where: { id: { in: idSlice } },
        select: { id: true },
      });
      for (const rec of found) {
        existingIds.add(String(rec.id));
      }
    }

    const toInsert: any[] = [...rowsWithoutId];
    const toUpdate: any[] = [];

    for (const row of keyedRows) {
      if (existingIds.has(String(row.id))) {
        toUpdate.push(row);
      } else {
        toInsert.push(row);
      }
    }

    let inserted = 0;
    let firstErrorLogged = false;

    // 1. Batch insert new rows
    for (let i = 0; i < toInsert.length; i += batchSize) {
      const batch = toInsert.slice(i, i + batchSize);
      try {
        const res = await this.repo.createMany(table, batch);
        inserted += res?.count ?? batch.length;
      } catch {
        // Fallback to single-row create only for the failed batch
        for (const row of batch) {
          try {
            await this.repo.create(table, row);
            inserted++;
          } catch (err: any) {
            if (!firstErrorLogged) {
              console.error(`Seeder error for ${table}:`, err?.message || err);
              firstErrorLogged = true;
            }
            skipped++;
          }
        }
      }
    }

    // 2. Update existing rows in parallel chunks (or skip if configured)
    if (skipExisting) {
      skipped += toUpdate.length;
    } else {
      for (let i = 0; i < toUpdate.length; i += updateConcurrency) {
        const chunk = toUpdate.slice(i, i + updateConcurrency);
        const results = await Promise.allSettled(
          chunk.map((row) => {
            const { id, ...updateData } = row;
            delete updateData.createdAt;
            delete updateData.createdBy;
            return this.repo.update(table, { id }, updateData);
          }),
        );
        for (const r of results) {
          if (r.status === "rejected" && !firstErrorLogged) {
            console.error(
              `Seeder update error for ${table}:`,
              r.reason?.message || r.reason,
            );
            firstErrorLogged = true;
          }
          skipped++;
        }
      }
    }

    return { inserted, skipped };
  }
}
