import { readFile, writeFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { logger } from '../../src/helpers/logger';

async function main() {
  for (const name of ['roster', 'classes']) {
    const rows: string[][] = parse(await readFile(new URL(`./${name}.csv`, import.meta.url), 'utf8'));
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    for (let column = 0; column < rows[0].length; column++) {
      const header = rows[0][column];
      for (let row = 1; row < rows.length; row++) {
        const value = rows[row][column];
        const address = XLSX.utils.encode_cell({ r: row, c: column });
        if (header === 'startDate' || header === 'endDate') {
          sheet[address] = {
            t: 'n', v: (Date.parse(`${value}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86400000,
            z: 'yyyy-mm-dd',
          };
        } else if (['weeks', 'price', 'capacity'].includes(header)) {
          sheet[address] = { t: 'n', v: Number(value), z: header === 'price' ? '0.00' : '0' };
        } else {
          sheet[address].z = '@';
        }
      }
    }
    sheet['!cols'] = rows[0].map((header) => ({ wch: Math.max(header.length + 2, 20) }));
    sheet['!autofilter'] = { ref: sheet['!ref']! };
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, name === 'roster' ? 'Users' : 'Classes');
    await writeFile(new URL(`./${name}.xlsx`, import.meta.url),
      XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
    logger.info(`Generated ${name}.xlsx`);
  }
}

main().catch((error: unknown) => {
  logger.error(`Example generation failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
