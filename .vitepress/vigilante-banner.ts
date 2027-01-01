/**
 * 記事の途中に「表示速度ボトルネックの実例研究」（vigilante.ideamans.com）の記事バナーを差し込む。
 *
 * **blog と notes に同じ内容を置いた配布物。** 直すときは両方に入れる。
 * バナーの中身（記事の選択・文言・見た目）は vigilante 側の JS が持つ
 * （ideamans/sitespeed-vigilante-blog の .vitepress/banner/）。ここは場所を決めるだけ。
 *
 * Markdown ではなく書き出した HTML に差し込むので、HTML で書かれた古い記事にも効く。
 * 開発サーバーには出ない（ビルドして確かめる）。
 */

const SCRIPT_URL = 'https://vigilante.ideamans.com/banner/bottleneck-banner.js'

// 本文のこの割合より前・後ろの見出しには置かない
const MIN_RATIO = 0.25
const MAX_RATIO = 0.8
// 手前の本文がこの文字数より短ければ、ファーストビューに入りかねないので置かない
const MIN_CHARS_BEFORE = 600

// 高さを先に取り、JS が届いたときに下の本文がずれないようにする。JS を読めなければ場所ごと消す
const HEAD =
  '<style>vigilante-banner{display:block;min-height:510px;margin:2.5rem 0}' +
  '@media(min-width:768px){vigilante-banner{min-height:270px}}@media print{vigilante-banner{display:none}}</style>' +
  `<script async src="${SCRIPT_URL}" onerror="document.querySelectorAll('vigilante-banner').forEach(function(e){e.remove()})"></script>`

const BANNER = '<vigilante-banner label="PR" campaign="article_banner" lazy></vigilante-banner>'

const textLength = (html: string) =>
  html
    .replace(/<(style|script|svg)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, '').length

/** 本文の中間にいちばん近い h2 の位置。置ける場所が無ければ -1 */
export function findInsertPosition(html: string): number {
  const open = html.match(/<div class="[^"]*\bidmb-prose\b[^"]*"[^>]*>/)
  if (!open) return -1
  const start = open.index! + open[0].length

  // 本文の終わりまで div などの入れ子を数え、囲みの中の h2（::: details など）は候補から外す
  const headings: { at: number; depth: number }[] = []
  let depth = 1
  let end = html.length
  const tags = /<(\/?)(div|details|blockquote|table|section|aside|ul|ol|h2)\b[^>]*>/g
  tags.lastIndex = start
  for (let m = tags.exec(html); m; m = tags.exec(html)) {
    if (m[2] === 'h2') {
      if (!m[1]) headings.push({ at: m.index, depth })
      continue
    }
    depth += m[1] ? -1 : 1
    if (depth === 0) {
      end = m.index
      break
    }
  }
  if (headings.length === 0) return -1

  const top = Math.min(...headings.map((h) => h.depth))
  const total = textLength(html.slice(start, end))
  const best = headings
    .filter((h) => h.depth === top)
    .map((h) => {
      const before = textLength(html.slice(start, h.at))
      return { at: h.at, before, ratio: before / total }
    })
    .filter((h) => h.before >= MIN_CHARS_BEFORE && h.ratio >= MIN_RATIO && h.ratio <= MAX_RATIO)
    .sort((a, b) => Math.abs(a.ratio - 0.5) - Math.abs(b.ratio - 0.5))[0]
  return best ? best.at : -1
}

/** VitePress の transformHtml から呼ぶ。frontmatter に `banner: false` がある記事には出さない */
export function insertVigilanteBanner(
  html: string,
  page: { relativePath: string; frontmatter: Record<string, any> },
  isArticle: (relativePath: string) => boolean,
): string {
  if (!isArticle(page.relativePath) || page.frontmatter.banner === false) return html
  const at = findInsertPosition(html)
  if (at < 0) return html
  return (html.slice(0, at) + BANNER + html.slice(at)).replace('</head>', () => HEAD + '</head>')
}
