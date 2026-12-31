import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
import { bundleScript, copyAssets } from './scripts/siteAssets.mjs'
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

// 先在同一文件系统完成构建，避免编译失败时清除上一版或混入过期资源。
mkdirSync('dist', { recursive: true })
const staging = mkdtempSync('dist/.tapling-')
try {
  copyAssets(staging)
  bundleScript(staging)
  rmSync('dist/tapling', { recursive: true, force: true })
  renameSync(staging, 'dist/tapling')
} finally {
  rmSync(staging, { recursive: true, force: true })
}
