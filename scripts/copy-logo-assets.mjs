import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = resolve(projectRoot, 'dist', 'Logo');

await mkdir(outputDirectory, { recursive: true });
await Promise.all(
  ['logo_1.jpeg', 'logo_4.png'].map((filename) =>
    copyFile(resolve(projectRoot, 'Logo', filename), resolve(outputDirectory, filename)),
  ),
);
