// Keep the third-party license notices inside the self-contained HTML.
import { readFileSync, appendFileSync, readdirSync } from 'node:fs'
const libs = [
  'react',
  'react-dom',
  'scheduler',
  'lenis',
  'leaflet',
  '@bklit/ui',
  '@base-ui/react',
  '@base-ui/utils',
  '@floating-ui/core',
  '@floating-ui/dom',
  '@floating-ui/react-dom',
  '@floating-ui/utils',
  '@babel/runtime',
  '@number-flow/react',
  'number-flow',
  'esm-env',
  'motion',
  'motion-dom',
  'motion-utils',
  'framer-motion',
  'use-sync-external-store',
  'reselect',
  'clsx',
  'tailwind-merge',
  'd3-shape',
  'd3-scale',
  'd3-format',
  'd3-interpolate',
  'd3-color',
  'd3-path',
  'd3-time',
  'd3-time-format',
  'd3-array',
  'd3-geo',
  'd3-contour',
  'internmap',
  'lucide-react',
  '@fontsource-variable/inter',
  '@fontsource/mukta',
]
const notices = names => names
  .map((name) => {
    const dir = 'node_modules/' + name
    const file = readdirSync(dir).find(entry => /^license(\.md)?$/i.test(entry))
    if (!file) throw new Error('Missing third-party notice for ' + name)
    return name + '\n' + readFileSync(dir + '/' + file, 'utf8')
  })
  .join('\n\n')
appendFileSync(
  'dist/index.html',
  '\n<!-- Third-party notices\nGSAP © GreenSock · https://gsap.com/standard-license/\n' +
    notices(libs).replaceAll('-->', '-- >') +
    '\n-->\n',
)

appendFileSync(
  'dist/guide.html',
  '\n<!-- Font licences\n' +
    notices(['@fontsource-variable/inter', '@fontsource/mukta']).replaceAll('-->', '-- >') +
    '\n-->\n',
)

// qrcode-generator declares MIT and ships its copyright in the source header.
const mit = readFileSync('node_modules/react/LICENSE', 'utf8')
const qr = mit.slice(mit.indexOf('Permission is hereby granted'))
if (!qr.startsWith('Permission')) throw new Error('Missing MIT text')
appendFileSync('dist/index.html', '\n<!-- qrcode-generator · Copyright (c) 2009 Kazuhiko Arase · MIT\n'+qr+'\n-->\n')
appendFileSync('dist/vote.html','\n<!-- Third-party notices\n'+
  notices(['react','react-dom','scheduler','@fontsource-variable/inter','@fontsource/mukta']).replaceAll('-->', '-- >')+'\n-->\n')
