import fs from 'fs';
import path from 'path';
import {optimize} from 'svgo';

// const file = files.find(() => true) ?? null;
// console.log(file?.path);

function getFilesFromDir(directory) {
  const filePaths = fs.readdirSync(directory)
      .filter(f => f.endsWith('.svg') && !(f === 'sprite.svg'))
      .map(file => path.join(directory, file));

  if (filePaths.length === 0) {
    // throw new Error('No matching files found at \'' + directory + '\'!');
    console.warn('No matching files found at \'' + directory + '\'!');
    return [];
  }

  return filePaths;
}

function buildSprite(files, {prefix, size}) {
  let symbols = '';
  let width = size || 24;
  let height = size || 24;

  prefix = prefix ? prefix + '-' : '';

  for (const file of files) {

    const name = path.basename(file, '.svg').replace('_', '-');
    let content = fs.readFileSync(file, 'utf-8');
    let viewBox= `0 0 ${width} ${height}`;
    const viewBoxMatch = content.match(/viewBox=(["'])(.*?)\1/);

    if (viewBoxMatch) {
      viewBox = viewBoxMatch[2];
    }

    // Убираем лишние <svg> теги
    content = content
        .replace(/<\?xml.*\?>/g, '')
        .replace(/<!DOCTYPE.*>/g, '')
        .replace(/<svg[^>]*>/, '')
        .replaceAll('fill="black"', 'fill="currentColor"')
        .replaceAll('stroke="black"', 'fill="currentColor"')
        .replace(/<\/svg>\n/, '');

    content = optimize(content, {
      multipass: true,
      plugins: [
        {
          name: 'preset-default',
          params: {
            overrides: {
              cleanupIds: false,
              collapseGroups: false,
              convertTransform: false
            },
          },
        },
      ],
    }).data;

    symbols += `  <symbol id="${prefix}${name}" viewBox="${viewBox}">${content}</symbol>\n`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${symbols}</svg>`;
}

export function generateSprite(input, output, name, options = {}) {
  const inputDirPath = path.resolve(input);
  const outputSvgPath = path.resolve(output);

  const filePaths = getFilesFromDir(inputDirPath);
  const spriteSvg = buildSprite(filePaths, options);

  fs.writeFileSync(outputSvgPath, spriteSvg);
  console.log(name + ' sprite generated:', output);
}