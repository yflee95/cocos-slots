import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const read = (file, encoding = 'utf8') => readFileSync('dist/' + file, encoding)
const files = {}
for (const file of readdirSync('dist/art'))
  files['art/' + file] =
    'data:image/webp;base64,' + read('art/' + file, 'base64')
const html = read('index.html')
const js = read(html.match(/src="\.\/(assets\/.+?\.js)"/)[1])
const css = read(html.match(/href="\.\/(assets\/.+?\.css)"/)[1]).replace(
  /url\((?:["']?)\.\/([^.]+\.(woff2?))["']?\)/g,
  (_, file, type) =>
    'url(data:font/' +
    type +
    ';base64,' +
    read('assets/' + file, 'base64') +
    ')',
)
const notices = [
  'engine/LICENSE.md',
  ...readdirSync('dist/licenses').map((file) => 'licenses/' + file),
]
  .map((file) => read(file))
  .join('\n')
const boot =
  'window.arcadeFiles=' +
  JSON.stringify(files) +
  ';window.arcadeFiles["engine/cc.js"]=URL.createObjectURL(new Blob([Uint8Array.from(atob("' +
  read('engine/cc.js', 'base64') +
  '"),c=>c.charCodeAt(0))],{type:"text/javascript"}));'
const out = html
  .replace(/<script id="local-launch">[\s\S]*?<\/script>/, '')
  .replace(/<script type="module".+?<\/script>/, '')
  .replace(/<link rel="stylesheet".+?>/, () => '<style>' + css + '</style>')
  .replace('./art/s4.webp', files['art/s4.webp'])
  .replace(
    '</body>',
    () =>
      '<script>' +
      boot +
      '</script><script type="module">' +
      js.replaceAll('</script', '<\\/script') +
      '</script></body>',
  )
  .replace(
    '</html>',
    () => '<!--\n' + notices.replaceAll('-->', '-- >') + '\n--></html>',
  )
writeFileSync('dist/Lantern-Arcade.html', out)
writeFileSync('Lantern-Arcade.html', out)
