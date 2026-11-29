/* Builds Tidepool.html: one file with the styles, fonts and code inside. Run: npm run bundle */
const fs = require('fs');
const read = (f) => fs.readFileSync(f, 'utf8');

let css = read('styles.css').replace(/url\("fonts\/([^"]+)"\)/g, (_, f) =>
  'url("data:font/woff2;base64,' + fs.readFileSync('fonts/' + f).toString('base64') + '")');
let html = read('index.html').replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
html = html.replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>');
for (const f of ['logic.js', 'doodles.js', 'app.js']) {
  html = html.replace('<script src="' + f + '"></script>', () => '<script>\n' + read(f) + '\n</script>');
}
fs.writeFileSync('Tidepool.html', html);
console.log('Wrote Tidepool.html (' + Math.round(html.length / 1024) + ' KB)');
