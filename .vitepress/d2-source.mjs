/**
 * ```d2 の在処と、図から SVG のファイル名を決める規則。
 *
 * 描く側（scripts/render-d2.mjs）と貼る側（d2-static.ts）で同じ規則を使う必要があるので、
 * 1ファイルに寄せてある（mermaid-source.mjs と同じ作り）。
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

/** 描いた SVG の置き場（srcDir からの相対）。public の下なので /d2/<digest>.svg で配信される */
export const OUT_DIR = 'public/d2'
export const URL_PREFIX = '/d2/'

/**
 * 描くときの d2 の引数。ここを変えたら名前も変わるので、全部が描き直しの対象になる。
 * 図の中に vars.d2-config を書けば、図ごとに上書きできる（d2 の仕様）
 */
export const D2_ARGS = ['--layout=tala', '--theme=0', '--pad=24']

export function digestOf(code) {
  return createHash('sha256')
    .update(D2_ARGS.join(' ') + '\n' + normalizeCode(code), 'utf8')
    .digest('hex')
    .slice(0, 16)
}

export function normalizeCode(code) {
  return code.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim()
}

/** ```d2 alt="説明" の alt を取り出す。無ければ空 */
export function altOf(info) {
  const m = info.match(/alt=(?:"([^"]*)"|'([^']*)')/)
  return m ? (m[1] ?? m[2]) : ''
}

const FENCE = /^[ \t]*```+[ \t]*d2(?![\w-])[^\n]*\n([\s\S]*?)^[ \t]*```+[ \t]*$/gm

/** srcDir 以下の .md を走査して ```d2 を全部拾う（下書きの記事も拾う） */
export function collectDiagrams(srcDir) {
  const found = []
  walk(srcDir, (file) => {
    if (!file.endsWith('.md')) return
    const text = fs.readFileSync(file, 'utf8')
    if (!text.includes('```d2')) return
    const rel = path.relative(srcDir, file).split(path.sep).join('/')
    let m
    let n = 0
    FENCE.lastIndex = 0
    while ((m = FENCE.exec(text)) !== null) {
      n++
      const code = normalizeCode(m[1])
      found.push({ code, digest: digestOf(code), where: `${rel} の ${n} 個目` })
    }
  })
  return found
}

const SKIP = new Set(['node_modules', '.git', '.vitepress', 'dist', 'knowledge', 'public'])

function walk(dir, fn) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, fn)
    else fn(full)
  }
}
