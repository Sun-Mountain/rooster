import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import * as XLSX from 'xlsx';

function excelDate(value: number, date1904: boolean): string {
  const date: unknown = XLSX.SSF.parse_date_code(value, { date1904 });
  if (!Number.isInteger(value) || !date || typeof date !== 'object' ||
      !('y' in date) || typeof date.y !== 'number' ||
      !('m' in date) || typeof date.m !== 'number' ||
      !('d' in date) || typeof date.d !== 'number') {
    throw new Error('Expected an Excel date without a time component');
  }
  return `${String(date.y).padStart(4, '0')}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
}

function excelTime(value: number): string {
  const minutes = Math.round(value * 1440);
  if (value < 0 || value >= 1 || minutes >= 1440 ||
      Math.abs(value * 1440 - minutes) > 1e-7) {
    throw new Error('Expected an Excel time with whole minutes and no date component');
  }
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export async function readSpreadsheetAsCsv(path: string): Promise<string> {
  const extension = extname(path).toLowerCase();
  if (extension === '.csv') return readFile(path, 'utf8');
  if (extension !== '.xlsx' && extension !== '.xls') {
    throw new Error(`${path}: expected a .csv, .xlsx, or .xls file`);
  }
  const workbook = XLSX.read(await readFile(path), { type: 'buffer', cellNF: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error(`${path}: workbook has no sheets`);
  const sheet = workbook.Sheets[sheetName];
  if (!sheet?.['!ref']) throw new Error(`${path}: first worksheet is empty`);
  const range = XLSX.utils.decode_range(sheet['!ref']);
  const date1904 = workbook.Workbook?.WBProps?.date1904 === true;
  for (let column = range.s.c; column <= range.e.c; column++) {
    const header = sheet[XLSX.utils.encode_cell({ r: range.s.r, c: column })]?.v;
    for (let row = range.s.r; row <= range.e.r; row++) {
      const address = XLSX.utils.encode_cell({ r: row, c: column });
      const cell: XLSX.CellObject | undefined = sheet[address];
      if (!cell) continue;
      try {
        if (cell.f || cell.t === 'e') throw new Error('Replace formulas and cell errors with literal values');
        if (typeof cell.v !== 'number' || row === range.s.r) continue;
        let value: string;
        if (header === 'startDate' || header === 'endDate') {
          value = excelDate(cell.v, date1904);
        } else if (header === 'startTime' || header === 'endTime') {
          value = excelTime(cell.v);
        } else if (header === 'weeks' || header === 'price' || header === 'capacity') {
          value = String(cell.v);
        } else {
          continue;
        }
        sheet[address] = { t: 's', v: value };
      } catch (error: unknown) {
        throw new Error(`${path}, ${sheetName}!${address}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  return XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
}
