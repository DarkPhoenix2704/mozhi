import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(__dirname, '..', 'assets', 'images');

const svgIcon = readFileSync(join(assetsDir, 'icon.svg'));

// Main icon (1024x1024)
await sharp(svgIcon, { density: 300 })
  .resize(1024, 1024)
  .png()
  .toFile(join(assetsDir, 'icon.png'));
console.log('Created icon.png');

// Android foreground (1024x1024) - same as icon but with padding for safe zone
const androidFg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="textGlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FFFFFF"/>
      <stop offset="100%" style="stop-color:#E0E7FF"/>
    </linearGradient>
  </defs>
  <text x="512" y="560" font-family="Malayalam Sangam MN, Noto Sans Malayalam, Manjari, sans-serif" font-size="420" font-weight="bold" font-style="italic" fill="url(#textGlow)" text-anchor="middle" dominant-baseline="central" opacity="0.95">\u0D2E\u0D4A</text>
</svg>`;

await sharp(Buffer.from(androidFg), { density: 300 })
  .resize(1024, 1024)
  .png()
  .toFile(join(assetsDir, 'android-icon-foreground.png'));
console.log('Created android-icon-foreground.png');

// Android background (1024x1024) - gradient only
const androidBg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4F46E5"/>
      <stop offset="50%" style="stop-color:#6366F1"/>
      <stop offset="100%" style="stop-color:#818CF8"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
</svg>`;

await sharp(Buffer.from(androidBg), { density: 300 })
  .resize(1024, 1024)
  .png()
  .toFile(join(assetsDir, 'android-icon-background.png'));
console.log('Created android-icon-background.png');

// Android monochrome (1024x1024) - white text on transparent
const monoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <text x="512" y="560" font-family="Malayalam Sangam MN, Noto Sans Malayalam, Manjari, sans-serif" font-size="420" font-weight="bold" font-style="italic" fill="white" text-anchor="middle" dominant-baseline="central">\u0D2E\u0D4A</text>
</svg>`;

await sharp(Buffer.from(monoSvg), { density: 300 })
  .resize(1024, 1024)
  .png()
  .toFile(join(assetsDir, 'android-icon-monochrome.png'));
console.log('Created android-icon-monochrome.png');

// Favicon (48x48)
await sharp(svgIcon, { density: 300 })
  .resize(48, 48)
  .png()
  .toFile(join(assetsDir, 'favicon.png'));
console.log('Created favicon.png');

// Splash icon (512x512)
const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="splashText" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4F46E5"/>
      <stop offset="100%" style="stop-color:#818CF8"/>
    </linearGradient>
  </defs>
  <text x="256" y="230" font-family="Malayalam Sangam MN, Noto Sans Malayalam, Manjari, sans-serif" font-size="200" font-weight="bold" font-style="italic" fill="url(#splashText)" text-anchor="middle" dominant-baseline="central">\u0D2E\u0D4A</text>
  <text x="256" y="400" font-family="Malayalam Sangam MN, Noto Sans Malayalam, Manjari, sans-serif" font-size="60" font-weight="bold" fill="#6366F1" text-anchor="middle" dominant-baseline="central">\u0D2E\u0D4A\u0D34\u0D3F</text>
</svg>`;

await sharp(Buffer.from(splashSvg), { density: 300 })
  .resize(512, 512)
  .png()
  .toFile(join(assetsDir, 'splash-icon.png'));
console.log('Created splash-icon.png');

console.log('\nAll icons generated successfully!');
