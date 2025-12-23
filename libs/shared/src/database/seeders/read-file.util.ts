import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';

export function readFileWithoutExt(filePathWithoutExt: string): any[] {
  const possibleExts = ['.xlsx', '.xls', '.csv'];
  let filePath: string | null = null;

  for (const ext of possibleExts) {
     const fullPath = `${filePathWithoutExt}${ext}`;;
    if (fs.existsSync(fullPath)) {
      filePath = fullPath;
      break;
    }
  }

  if (!filePath) {
    throw new Error(`No file found for base name: ${filePathWithoutExt}`);
  }

  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.xlsx' || ext === '.xls') {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(sheet, { defval: '' });
  } else if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf-8');
    return parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } else {
    throw new Error(`Unsupported file type: ${ext}`);
  }
}
