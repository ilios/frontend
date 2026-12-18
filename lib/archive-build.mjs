import { mkdir } from 'node:fs/promises';
import { relative, resolve } from 'node:path';

import { create } from 'tar';

/**
 * Tar and Gzip our build into an archive
 *
 * We store these single archive files in S3 and download them on the API
 * server to serve the frontend.
 *
 * Thanks to https://github.com/elidupuis/ember-cli-deploy-archive for the concept
 * and struture we've used for years and emulate here.
 */

export default function compressAssets() {
  let logger;

  return {
    name: 'ilios-archive-build',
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
        const { dir } = outputOptions;
        if (!dir) {
          this.error('ilios-archive-build requires an output directory.');
        }
        const tmpDir = resolve(import.meta.dirname, '../tmp');
        await mkdir(tmpDir, { recursive: true });

        const file = `${tmpDir}/frontend.tar.gz`;

        logger.info('[ilios-archive-build] Creating build archive');

        const start = performance.now();

        await create(
          {
            file,
            gzip: true,
            cwd: dir,
            prefix: 'deploy-dist',
          },
          ['.'],
        );

        const elapsed = ((performance.now() - start) / 1000).toFixed(2);

        logger.info(
          `[ilios-archive-build] Compressed the contents of /${relative(process.cwd(), dir)} to /${relative(process.cwd(), file)} in ${elapsed}s.`,
        );
      },
    },
  };
}
