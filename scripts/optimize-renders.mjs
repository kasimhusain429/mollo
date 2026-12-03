/**
 * Turn the Blender PNG renders in design/renders into web-ready WebP files in
 * public/renders: transparent margins trimmed, longest side capped, alpha kept.
 *
 *   node scripts/optimize-renders.mjs
 */
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'design', 'renders');
const out = path.join(root, 'public', 'renders');
const MAX = 1000;

await mkdir(out, { recursive: true });
const files = (await readdir(src)).filter((f) => f.endsWith('.png'));
if (!files.length) {
  console.error(`No PNG renders found in ${src}. Run design/blender/render_all.py first.`);
  process.exit(1);
}

const manifest = {};
for (const file of files) {
  const input = path.join(src, file);
  const target = path.join(out, file.replace(/\.png$/, '.webp'));
  const trimmed = await sharp(input).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const { width, height } = trimmed.info;
  const pad = Math.round(Math.max(width, height) * 0.03);
  await sharp(trimmed.data)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84, alphaQuality: 90, effort: 6 })
    .toFile(target);
  const { size } = await stat(target);
  const meta = await sharp(target).metadata();
  manifest[`/renders/${path.basename(target)}`] = { w: meta.width, h: meta.height };
  console.log(`${file} -> ${path.relative(root, target)} ${meta.width}x${meta.height} ${(size / 1024).toFixed(0)} KB`);
}

// intrinsic sizes for next/image, so renders reserve the right space before they load
const manifestPath = path.join(root, 'src', 'data', 'renders.json');
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}
`);
console.log(`wrote ${path.relative(root, manifestPath)}`);
