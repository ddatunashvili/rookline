const fs = require('node:fs')
const { Resvg } = require('@resvg/resvg-js')
fs.writeFileSync(
  'assets/icon.png',
  new Resvg(fs.readFileSync('assets/mark.svg'), { fitTo: { mode: 'width', value: 256 } })
    .render()
    .asPng(),
)
require('esbuild').buildSync({
  entryPoints: ['src/app.tsx'],
  bundle: true,
  minify: true,
  outfile: 'dist/app.js',
  target: 'chrome136',
  loader: { '.svg': 'file', '.woff2': 'file', '.wav': 'binary' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
