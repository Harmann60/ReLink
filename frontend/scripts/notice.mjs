// Keep the third-party license notices inside the self-contained HTML.
import { readFileSync, appendFileSync } from 'node:fs'
const libs = [
  'react',
  'react-dom',
  'scheduler',
  'd3-array',
  'd3-geo',
  'd3-contour',
  'internmap',
  'lucide-react',
  '@fontsource-variable/inter',
]
const text = libs
  .map((l) => l + '\n' + readFileSync('node_modules/' + l + '/LICENSE', 'utf8'))
  .join('\n\n')
appendFileSync(
  'dist/index.html',
  '\n<!-- Third-party notices\n' + text.replaceAll('-->', '-- >') + '\n-->\n',
)
