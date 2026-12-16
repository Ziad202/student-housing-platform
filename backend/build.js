const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync, readdirSync, statSync } = require('node:fs');
const { resolve } = require('node:path');
const { listings } = require('./data');

const frontend = resolve(__dirname, '../frontend');
const paths = new Set();
const uniqueCovers = new Set();

function asset(url) {
  const file = resolve(frontend, `.${url}`);
  assert.ok(file.startsWith(`${frontend}/assets/`), `Invalid asset path: ${url}`);
  assert.ok(statSync(file).size > 0, `Empty asset: ${url}`);
  paths.add(file);
}

for (const property of listings) {
  assert.equal(property.images?.length, 2, `Missing gallery for ${property.slug}`);
  for (const image of property.images) {
    assert.ok(!uniqueCovers.has(image.src), `Photo reused across properties: ${image.src}`);
    uniqueCovers.add(image.src);
    assert.ok(image.width > 0 && image.height > 0 && image.alt, `Missing photo metadata: ${image.src}`);
    asset(image.src);
    for (const set of [image.srcSet, image.avifSrcSet].filter(Boolean)) {
      for (const candidate of set.split(',')) asset(candidate.trim().split(/\s+/)[0]);
    }
  }
}

for (const name of readdirSync(frontend).filter((name) => name.endsWith('.html'))) {
  const page = readFileSync(resolve(frontend, name), 'utf8');
  for (const match of page.matchAll(/\/assets\/[\w/.-]+\.(?:avif|webp|jpe?g|png)\b/g)) asset(match[0]);
}

for (const directory of [__dirname, resolve(__dirname, 'models'), resolve(frontend, 'js')]) {
  for (const name of readdirSync(directory).filter((name) => name.endsWith('.js'))) {
    execFileSync(process.execPath, ['--check', resolve(directory, name)], { stdio: 'inherit' });
  }
}

console.log(`Production source verified. ${listings.length} property galleries and ${paths.size} local image files checked.`);
