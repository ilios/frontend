import { createReadStream, createWriteStream } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createBrotliCompress, createGzip } from 'node:zlib';

/**
 * Compress assets in our build
 *
 * When we serve the frontend from a webserver these compressed versions of the asserts
 * are available and easy to send.
 *
 */

export default function compressAssets() {
  let logger;
  let compressed = new Set();

  return {
    name: 'ilios-compress-assets',
    enforce: 'post',

    apply(config, { command, mode }) {
      return command === 'build' && mode === 'production';
    },

    configResolved(config) {
      logger = config.logger;
    },

    writeBundle: {
      order: 'post',
      sequential: true,

      async handler(outputOptions) {
        if (!outputOptions.dir) {
          this.error('ilios-compress-assets requires an output directory.');
        }

        logger.info('[ilios-compress-assets] Compressing assets...');

        const start = performance.now();
        await compressDirectory(outputOptions.dir, compressed);
        const elapsed = ((performance.now() - start) / 1000).toFixed(2);

        logger.info(
          `[ilios-compress-assets] Compression completed ${compressed.size} files in ${elapsed}s.`,
        );
      },
    },
  };
}

const extensions = new Set([
  '.js',
  '.css',
  '.json',
  '.ico',
  '.map',
  '.xml',
  '.txt',
  '.svg',
  '.eot',
  '.ttf',
  '.webmanifest',
]);

async function compressDirectory(path, compressed) {
  const files = await readdir(path, { withFileTypes: true });

  for (const f of files) {
    const filePath = join(path, f.name);

    if (f.isDirectory()) {
      await compressDirectory(filePath, compressed);
    } else if (f.isFile() && extensions.has(extname(f.name))) {
      await pipeline(
        createReadStream(filePath),
        createBrotliCompress(),
        createWriteStream(`${filePath}.br`),
      );

      await pipeline(createReadStream(filePath), createGzip(), createWriteStream(`${filePath}.gz`));
      compressed.add(filePath);
    }
  }
}
