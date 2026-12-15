/**
 * ```d2 を、描いておいた SVG の <img> に置き換える markdown-it プラグイン。
 *
 * SVG を描くのは `yarn d2`（scripts/render-d2.mjs）。ここは在るかを確かめて貼るだけなので、
 * CI に d2 は要らない。
 *
 * mermaid と違って本文に SVG を直に埋めず <img> で貼る。d2 の SVG は埋め込みフォントと、
 * 図の外に漏れるセレクタ（.shape・.md など）を持っているため。<img> なら図の中で閉じる。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type MarkdownIt from 'markdown-it'

// @ts-ignore 描く側と規則を共有している
import { OUT_DIR, URL_PREFIX, altOf, digestOf, normalizeCode } from './d2-source.mjs'

const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function d2StaticPlugin(md: MarkdownIt) {
  const fence = md.renderer.rules.fence!

  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    if (token.info.trim().split(/\s+/)[0] !== 'd2') {
      return fence(tokens, idx, options, env, self)
    }

    const digest = digestOf(normalizeCode(token.content))
    const file = path.join(SRC_DIR, OUT_DIR, `${digest}.svg`)

    if (!fs.existsSync(file)) {
      const where = env?.relativePath ?? '（ファイル不明）'
      throw new Error(
        `${where} の d2 の図が描かれていない（${digest}）。\n` +
          `\`yarn d2\` を実行して、生成された ${OUT_DIR}/${digest}.svg も一緒にコミットすること。`
      )
    }

    // 縦横比を先に決めておき、読み込み中にレイアウトがずれないようにする
    const head = fs.readFileSync(file, 'utf8').slice(0, 600)
    const vb = head.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/)
    const size = vb ? ` width="${Math.round(+vb[1])}" height="${Math.round(+vb[2])}"` : ''
    const alt = escapeAttr(altOf(token.info) || '図')

    return (
      `<figure class="d2-figure"><img src="${URL_PREFIX}${digest}.svg" alt="${alt}"${size} ` +
      `loading="lazy" data-zoomable></figure>\n`
    )
  }
}
