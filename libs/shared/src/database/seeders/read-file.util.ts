import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';

/**
 * Finds the project root directory where the 'seeders' folder lives,
 * allowing scripts to be run either from root or from inside apps/<service-svc>.
 */
function getRootDir(): string {
  let dir = process.cwd();
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, 'seeders'))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  return process.cwd();
}

export function readFileWithoutExt(filePathWithoutExt: string): any[] {
  const possibleExts = ['.xlsx', '.xls', '.csv'];
  let filePath: string | null = null;
  const rootDir = getRootDir();

  // When running in LIVE mode, check seeders/live-seeders/<service>/<file> first
  if (process.env.SEEDER_ENV === 'live') {
    const normalizedPath = filePathWithoutExt.replace(/\\/g, '/');
    const match = normalizedPath.match(/seeders\/([^/]+)\/(.+)$/);

    if (match) {
      const [, serviceName, moduleName] = match;
      if (serviceName !== 'live-seeders') {
        const liveBasePath = path.join(
          rootDir,
          'seeders',
          'live-seeders',
          serviceName,
          moduleName
        );

        for (const ext of possibleExts) {
          const fullLivePath = `${liveBasePath}${ext}`;
          if (fs.existsSync(fullLivePath)) {
            filePath = fullLivePath;
            break;
          }
        }
      }
    }
  }

  // Fallback to normal path: seeders/<service>/<file>
  if (!filePath) {
    for (const ext of possibleExts) {
      const fullPath = `${filePathWithoutExt}${ext}`;
      if (fs.existsSync(fullPath)) {
        filePath = fullPath;
        break;
      }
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
