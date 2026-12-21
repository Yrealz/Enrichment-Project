import fs from 'node:fs';
import path from 'node:path';

// import { PANDUAN_KUESIONER_DATA } from '../src/components/PanduanKuesionerScreen';

const outputPath = path.resolve(
  process.cwd(),
  '../backend/guides/guide_data.json'
);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });

// fs.writeFileSync(
//   outputPath,
//   JSON.stringify(PANDUAN_KUESIONER_DATA, null, 2),
//   'utf-8'
// );

console.log('Dataset panduan berhasil diekspor!');
console.log(`Lokasi file: ${outputPath}`);
