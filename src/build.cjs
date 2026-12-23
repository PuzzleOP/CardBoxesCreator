// Both language entry points work independently offline. The switch keeps
// the complete draft in memory, including undo, even without IndexedDB.
const fs = require('node:fs')
const path = require('node:path')
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8')
const editor = ['options.js','ui.js','renderer.js','folds.js','assembly.js','constructions.js','storage.js','layers.js','editor.js','studio.js','band.js','pricing.js','guide.js','exports.js','dielines.js','basket.js','request.js'].map(read).join('\n')
const js = read('language.js')
  .replace('/*EDITOR*/', () => editor)
  .replace('/*ENGLISH*/', () => read('en.json').trim())
  .replace('/*PDFJS*/', () => JSON.stringify(['pdf.min.mjs','pdf.worker.min.mjs'].map(name=>
    require('node:zlib').gzipSync(read('vendor/pdfjs/'+name),{level:9}).toString('base64'))))
  .replace('__SONNE__', fs.readFileSync(path.join(__dirname,'sonne.png')).toString('base64'))
const html = read('shell.html')
  .replace('/*STYLE*/', () => read('editor.css')+'\n'+read('studio.css'))
  .replace('/*SCRIPT*/', () => js)
  .replace('</body>', () => '<!-- PDF.js (Mozilla Foundation)\n'+read('vendor/pdfjs/LICENSE')+'\n-->\n</body>')
fs.writeFileSync(path.join(__dirname, '../index.html'), html)
fs.writeFileSync(path.join(__dirname, '../index.en.html'), html.replace('<html lang="mk">','<html lang="en">'))
