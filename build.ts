import { mkdirSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import config from './src-tauri/tauri.conf.json'
mkdirSync('src-tauri/bin', { recursive: true })
const target = execFileSync('rustc', ['-vV'], { encoding: 'utf8' }).match(/^host: (.*)$/m)![1]
const output = 'src-tauri/bin/tapling-input-' + target
if (process.platform === 'darwin') {
  // Swift 默认面向构建机的系统版本，需与应用包声明的最低版本一致。
  const arch = process.arch === 'arm64' ? 'arm64' : 'x86_64'
  const platform = arch + '-apple-macos' + config.bundle.macOS.minimumSystemVersion
  execFileSync('swiftc', ['-O', '-target', platform, 'native/InputTap.swift', '-o', output])
} else if (process.platform === 'win32')
  execFileSync(process.env.SystemRoot + '/Microsoft.NET/Framework64/v4.0.30319/csc.exe', [
    '/nologo',
    '/optimize',
    '/out:' + output.replaceAll('/', '\\') + '.exe',
    'native\\InputTap.cs',
  ])
else throw Error('macOS or Windows required')
if (process.argv.includes('--native-only')) process.exit(0)

mkdirSync('dist/tapling', { recursive: true })
copyFileSync('index.html', 'dist/tapling/index.html')
copyFileSync('src/settings/tapling.css', 'dist/tapling/tapling.css')
copyFileSync('src/settings/meadow.svg', 'dist/tapling/meadow.svg')
const result = await Bun.build({
  entrypoints: ['src/runtime/deskRuntime.ts'],
  outdir: 'dist/tapling',
  naming: 'tapling.js',
  minify: true,
})
if (!result.success) throw new AggregateError(result.logs)
