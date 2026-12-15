import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { load } from 'cheerio';

/**
 * Convert the contents of index.html into index.json
 *
 * We download and read this file on the API server to serve the frontend.
 *
 * Thanks to https://github.com/ember-cli-deploy/ember-cli-deploy-json-config for the concept
 * and struture we've used for years and emulate here.
 */
export default function createJsonIndex() {
  return {
    name: 'ilios-json-index',
    enforce: 'post',

    apply(config, { command, mode }) {
      return command === 'build' && mode === 'production';
    },

    writeBundle: {
      order: 'post',
      sequential: true,

      async handler(outputOptions) {
        if (!outputOptions.dir) {
          this.error('ilios-json-index requires an output directory.');
        }

        const inputPath = join(outputOptions.dir, 'index.html');
        const outputPath = join(outputOptions.dir, 'index.json');
        const html = await readFile(inputPath);
        const obj = getJsonFromHtml(html);

        await writeFile(outputPath, JSON.stringify(obj));
      },
    },
  };
}

const jsonBlueprint = {
  base: {
    selector: 'base',
    attributes: ['href'],
  },
  meta: {
    selector: 'meta',
    attributes: ['charset', 'name', 'content', 'http-equiv'],
  },
  link: {
    selector: 'link',
    attributes: ['rel', 'href', 'sizes', 'type', 'as', 'crossorigin'],
  },
  script: {
    selector: 'script',
    attributes: ['src', 'type'],
    contentKey: 'content',
  },
  style: {
    selector: 'style',
    attributes: ['type'],
    contentKey: 'content',
  },
  noScript: {
    selector: 'noscript',
    contentKey: 'htmlContent',
  },
  div: {
    selector: 'div[data-deploy]',
    attributes: ['id'],
    contentKey: 'htmlContent',
  },
};

/**
 * Walk through our desired output structure and extract those elements from the HTML
 */
function getJsonFromHtml(html) {
  const $ = load(html);
  const rhett = {};

  for (const [key, obj] of Object.entries(jsonBlueprint)) {
    rhett[key] = $(obj.selector)
      .toArray()
      .map((element) => {
        const $element = $(element);
        const entry = {};

        if (obj.attributes) {
          for (const attribute of obj.attributes) {
            const value = $element.attr(attribute);
            entry[attribute] = value;
          }
        }

        const content = $element.html().trim();

        if (content !== '' || obj.contentKey === 'htmlContent') {
          entry[obj.contentKey] = content;
        }

        return entry;
      });
  }

  return rhett;
}
