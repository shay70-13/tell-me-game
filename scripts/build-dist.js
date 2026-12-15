const fs = require('fs');
const path = require('path');
const { minify } = require('terser');

const root = path.resolve(__dirname, '..');
const pubDir = path.join(root, 'public');
const distDir = path.join(root, 'dist');

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/\s+/g, ' ')
    .trim();
}

function minifyHtml(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function run() {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  const terserOpts = {
    compress: {
      passes: 2,
      dead_code: true,
      drop_debugger: true
    },
    mangle: {
      toplevel: false
    },
    format: {
      comments: false
    }
  };

  for (const jsFile of ['assets.js', 'app.js', 'vip-admin.js', 'sw.js']) {
    const srcPath = path.join(pubDir, jsFile);
    const code = fs.readFileSync(srcPath, 'utf8');
    const result = await minify(code, terserOpts);
    if (!result || !result.code) {
      throw new Error(`Terser failed on ${jsFile}`);
    }
    const outPath = path.join(distDir, jsFile);
    fs.writeFileSync(outPath, result.code, 'utf8');
    console.log(
      `[build-dist] ${jsFile}: ${code.length} B -> ${result.code.length} B (${Math.round((result.code.length / code.length) * 100)}%)`
    );
  }

  const cssRaw = fs.readFileSync(path.join(pubDir, 'style.css'), 'utf8');
  const cssMin = minifyCss(cssRaw);
  fs.writeFileSync(path.join(distDir, 'style.css'), cssMin, 'utf8');
  console.log(`[build-dist] style.css: ${cssRaw.length} B -> ${cssMin.length} B`);

  for (const htmlFile of ['index.html', 'vip-admin.html']) {
    const htmlRaw = fs.readFileSync(path.join(pubDir, htmlFile), 'utf8');
    const htmlMin = minifyHtml(htmlRaw);
    fs.writeFileSync(path.join(distDir, htmlFile), htmlMin, 'utf8');
    console.log(`[build-dist] ${htmlFile}: ${htmlRaw.length} B -> ${htmlMin.length} B`);
  }

  for (const asset of ['gabao-vision.jpg', 'icon.svg', 'manifest.json']) {
    const src = path.join(pubDir, asset);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(distDir, asset));
    }
  }

  console.log('✓ Production dist/ ready.');
}

run().catch((err) => {
  console.error('[build-dist] Error:', err);
  process.exit(1);
});
