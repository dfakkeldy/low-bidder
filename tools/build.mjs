// Bundles the whole game, fonts and licences into one page that needs nothing else.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url), read = p => readFile(new URL(p, root), 'utf8');
const font = async p => 'data:font/woff2;base64,' + (await readFile(new URL('fonts/' + p, root))).toString('base64');
const js = await build({ entryPoints: [fileURLToPath(new URL('src/main.ts', root))], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' });
const css = (await read('src/engine/style.css')).replace('FONT_HEAD', await font('national-park-normal-200-800.woff2')).replace('FONT_BODY', await font('atkinson-hyperlegible-next-normal-200-800.woff2'));
const notices = await Promise.all([['three.js (MIT)', 'docs/THREE-LICENSE'], ['Just Drive (MIT)', 'docs/JUST-DRIVE-LICENSE'], ['National Park (OFL 1.1)', 'docs/national-park-OFL.txt'], ['Atkinson Hyperlegible Next (OFL 1.1)', 'docs/atkinson-hyperlegible-next-OFL.txt']].map(async ([n, p]) => `== ${n} ==\n${await read(p)}`));
const html = (await read('src/index.html')).replace('<!--LICENCES-->', () => `<!--\n${notices.join('\n').replaceAll('--', '- -')}\n-->`).replace('/*CSS*/', () => css).replace('/*JS*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'));
await mkdir(new URL('dist/', root), { recursive: true }); await writeFile(new URL('dist/index.html', root), html);
console.log(`dist/index.html  ${(html.length / 1e6).toFixed(2)} MB`);
