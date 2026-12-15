#!/usr/bin/env node
/**
 * 記事中の ```d2 を SVG に描いて public/d2/ に置く。
 *
 * ビルドでは回さない（CI に d2 が無い）。描いた SVG をコミットし、ビルドは
 * .vitepress/d2-static.ts が <img> で貼るだけにしてある。
 *
 *   yarn d2          # 足りないものだけ描く
 *   yarn d2 --force  # 全部描き直す
 *
 * 要るもの: d2 v0.9 以上（`brew install d2`）。レイアウトは同梱の TALA。
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { D2_ARGS, OUT_DIR, collectDiagrams } from '../.vitepress/d2-source.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FORCE = process.argv.includes('--force')

const ver = spawnSync('d2', ['--version'], { encoding: 'utf8' })
if (ver.error) {
  console.error('d2 が無い。`brew install d2` を実行すること（v0.9 以上。TALA が同梱されている）')
  process.exit(1)
}

const diagrams = collectDiagrams(ROOT)
const outDir = path.join(ROOT, OUT_DIR)
fs.mkdirSync(outDir, { recursive: true })

const wanted = new Map()
for (const d of diagrams) wanted.set(d.digest, d)

const todo = [...wanted.values()].filter((d) => FORCE || !fs.existsSync(path.join(outDir, `${d.digest}.svg`)))
console.log(`d2 ${ver.stdout.trim()}: 図 ${wanted.size} 個（${diagrams.length} 箇所）のうち ${todo.length} 個を描く`)

let failed = 0
for (const d of todo) {
  process.stdout.write(`  ${d.digest.slice(0, 8)} ${d.where} ... `)
  const out = path.join(outDir, `${d.digest}.svg`)
  // 図の中で layout-engine を指定していれば、そちらを使う（コマンドラインの --layout は図の設定より強い）
  const args = /layout-engine\s*:/.test(d.code) ? D2_ARGS.filter((a) => !a.startsWith('--layout')) : D2_ARGS
  const r = spawnSync('d2', [...args, '-', out], { input: d.code, encoding: 'utf8' })
  if (r.status !== 0) {
    console.log('失敗')
    console.error(r.stderr)
    failed++
    continue
  }
  console.log('OK')
}

// 記事から消えた図は残さない
let pruned = 0
for (const name of fs.readdirSync(outDir)) {
  const m = name.match(/^([0-9a-f]{16})\.svg$/)
  if (!m || wanted.has(m[1])) continue
  fs.unlinkSync(path.join(outDir, name))
  pruned++
}
if (pruned > 0) console.log(`使われなくなった図を ${pruned} 個消した`)

if (failed > 0) process.exit(1)
console.log(`完了。${OUT_DIR}/ の SVG を git に足すのを忘れないこと`)
