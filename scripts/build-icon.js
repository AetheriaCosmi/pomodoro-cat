// Generates:
//   build/icon.ico        — Windows (multi-resolution)
//   build/icon.png        — generic 512x512 (used by electron-builder for mac/linux)
//   src/icons/*.png       — PWA icons (192, 512, 180 apple-touch, 32 favicon)
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico');

const ROOT = path.join(__dirname, '..');
const SVG_PATH = path.join(ROOT, 'build', 'icon.svg');
const ICO_PATH = path.join(ROOT, 'build', 'icon.ico');
const PNG_512_PATH = path.join(ROOT, 'build', 'icon.png');
const PWA_DIR = path.join(ROOT, 'src', 'icons');

const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const PWA_OUTPUTS = [
  { size: 32,  name: 'icon-32.png' },
  { size: 180, name: 'icon-180.png' },   // apple-touch-icon
  { size: 192, name: 'icon-192.png' },   // Android home screen
  { size: 512, name: 'icon-512.png' },   // PWA splash / install
];

async function main() {
  const svg = fs.readFileSync(SVG_PATH);

  // Windows ICO (multi-resolution)
  const icoBuffers = await Promise.all(
    ICO_SIZES.map((s) =>
      sharp(svg, { density: 384 }).resize(s, s).png().toBuffer()
    )
  );
  fs.writeFileSync(ICO_PATH, await pngToIco(icoBuffers));
  console.log(`Wrote ${ICO_PATH} (${ICO_SIZES.join(', ')})`);

  // Generic 512 PNG for mac/linux electron-builder
  await sharp(svg, { density: 384 }).resize(512, 512).png().toFile(PNG_512_PATH);
  console.log(`Wrote ${PNG_512_PATH} (512x512)`);

  // PWA icons
  fs.mkdirSync(PWA_DIR, { recursive: true });
  for (const { size, name } of PWA_OUTPUTS) {
    const out = path.join(PWA_DIR, name);
    await sharp(svg, { density: 384 }).resize(size, size).png().toFile(out);
    console.log(`Wrote ${out} (${size}x${size})`);
  }

  // Maskable 512 — Android adaptive icons need ~10% safe-area padding
  const inner = Math.round(512 * 0.8);
  const padded = await sharp(svg, { density: 384 }).resize(inner, inner).png().toBuffer();
  await sharp({
    create: {
      width: 512, height: 512, channels: 4,
      background: { r: 255, g: 214, b: 224, alpha: 1 },
    },
  })
    .composite([{ input: padded, gravity: 'center' }])
    .png()
    .toFile(path.join(PWA_DIR, 'icon-512-maskable.png'));
  console.log(`Wrote ${path.join(PWA_DIR, 'icon-512-maskable.png')} (512x512 maskable)`);
}

main().catch((err) => { console.error(err); process.exit(1); });
