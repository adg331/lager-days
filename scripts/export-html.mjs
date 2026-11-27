import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
import fs from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const out = path.resolve(root, 'standalone-build');
await build({
  configFile: false,
  root: path.join(root, 'standalone'),
  base: './',
  plugins: [react()],
  css: { postcss: { plugins: [tailwindcss()] } },
  resolve: { alias: { '@': root } },
  build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 0 },
});
let html = await fs.readFile(path.join(out, 'index.html'), 'utf8');
const photo =
  'data:image/jpeg;base64,' +
  (await fs.readFile(path.join(root, 'public/lager-three-way.jpg'))).toString(
    'base64',
  );
const icon =
  'data:image/png;base64,' +
  (
    await fs.readFile(path.join(root, 'public/apple-touch-icon-ios.png'))
  ).toString('base64');
for (const match of [
  ...html.matchAll(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g),
]) {
  let js = await fs.readFile(path.resolve(out, match[1]), 'utf8');
  js = js
    .replaceAll('/lager-three-way.jpg', photo)
    .replaceAll('/apple-touch-icon-ios.png', icon)
    .replaceAll('</script', '<\\/script');
  html = html.replace(
    match[0],
    () => '<script type="module">' + js + '</script>',
  );
}
for (const match of [
  ...html.matchAll(/<link[^>]*href="([^"]+\.css)"[^>]*>/g),
]) {
  const css = await fs.readFile(path.resolve(out, match[1]), 'utf8');
  html = html.replace(match[0], () => '<style>' + css + '</style>');
}
html = html.replace(
  '</head>',
  `<link rel="icon" href="${icon}"/><link rel="apple-touch-icon" href="${icon}"/></head>`,
);
// index.html at the repo root is what GitHub Pages serves; public/lager-diary.html
// is the single-file copy the README points at. Writing both here keeps the
// published page from drifting behind the source.
const targets = [
  path.join(out, '喝了么.html'),
  path.join(root, 'index.html'),
  path.join(root, 'public/lager-diary.html'),
];
for (const target of targets) await fs.writeFile(target, html);
console.log(
  'Standalone HTML created (' +
    Math.round(Buffer.byteLength(html) / 1024) +
    ' KB): ' +
    targets.map((target) => path.relative(root, target)).join(', '),
);
