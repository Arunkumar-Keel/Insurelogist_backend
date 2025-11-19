import * as XLSX from 'xlsx';


export function readExcel(filePath: string): any[] {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0]; 

    const sheet = workbook.Sheets[sheetName];

    return XLSX.utils.sheet_to_json(sheet, {
      raw: true,
      defval: null, 
    });
  } catch (error) {
    console.error(`Error reading excel: ${filePath}`, error);
    throw error;
  }
}
