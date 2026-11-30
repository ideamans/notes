// 記事ごとの OGP の版下（ogp/<年>/<slug>.html）を 1200×630 の JPEG（public/ogp/<年>/<slug>.jpg）に書き出す。
//   node scripts/ogp.mjs                     … ogp/ の版下をすべて
//   node scripts/ogp.mjs ogp/2026/foo.html   … 指定したものだけ
//   node scripts/ogp.mjs --check             … 書き出さずに点検だけ
// 版下の作り方と決まりは ogp/README.md。
// 書き出す前に: <i data-icon="概念"> を Streamline Ultimate Color の SVG に、<i data-logo="製品"> を製品のロゴに差し替え、
// 右下のマークを足し、文字の大きさ（24px 以上）・枠からのはみ出し・マークとの重なりを測る。1つでも違反があれば書き出さない。
import { chromium } from 'playwright'
import { readFileSync, readdirSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, basename } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kit = join(root, 'ogp/kit')
const site = JSON.parse(readFileSync(join(kit, 'site.json'), 'utf8'))
const conceptMap = JSON.parse(readFileSync(join(kit, 'icons.json'), 'utf8'))
const iconSet = JSON.parse(readFileSync(join(root, 'node_modules/@iconify-json/streamline-ultimate-color/icons.json'), 'utf8'))
const logoDir = join(root, 'node_modules/@ideamans/products-branding-2026/assets/logos')

const MIN_FONT = 24

function iconSvg(name) {
  const id = conceptMap[name] ?? name
  const icon = iconSet.icons[id] ?? iconSet.icons[iconSet.aliases?.[id]?.parent]
  if (!icon) throw new Error(`アイコンが無い: ${name}（ogp/kit/icons.json の概念か、Streamline の名前を書く）`)
  const w = icon.width ?? iconSet.width ?? 24
  const h = icon.height ?? iconSet.height ?? 24
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${icon.body}</svg>`
}
function logoSvg(name) {
  const p = join(logoDir, `${name}.svg`)
  if (!existsSync(p)) throw new Error(`製品のロゴが無い: ${name}（${relative(root, logoDir)}）`)
  return readFileSync(p, 'utf8')
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return f === 'kit' ? [] : walk(p)
    return f.endsWith('.html') ? [p] : []
  })
}

const args = process.argv.slice(2)
const checkOnly = args.includes('--check')
const files = args.filter((a) => !a.startsWith('--')).map((a) => resolve(a))
const targets = files.length ? files : walk(join(root, 'ogp'))

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
let failed = 0

for (const file of targets) {
  const rel = relative(join(root, 'ogp'), file) // 2026/foo.html
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' })

  // アイコン・ロゴ・マークを差し込む
  const icons = await page.$$eval('[data-icon]', (els) => els.map((e) => e.dataset.icon))
  const logos = await page.$$eval('[data-logo]', (els) => els.map((e) => e.dataset.logo))
  const svgs = { icon: Object.fromEntries(icons.map((n) => [n, iconSvg(n)])), logo: Object.fromEntries(logos.map((n) => [n, logoSvg(n)])) }
  const markSrc = pathToFileURL(join(root, 'public', site.mark)).href
  await page.evaluate(
    ({ svgs, site, markSrc }) => {
      document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = svgs.icon[e.dataset.icon]))
      document.querySelectorAll('[data-logo]').forEach((e) => (e.innerHTML = svgs.logo[e.dataset.logo]))
      const ogp = document.querySelector('.ogp')
      if (!ogp.querySelector('.ogp-mark')) {
        const m = document.createElement('div')
        m.className = 'ogp-mark'
        m.innerHTML = `<img src="${markSrc}" alt=""><span>${site.name}</span>`
        ogp.appendChild(m)
      }
    },
    { svgs, site, markSrc }
  )
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }).catch(() => {})

  // 点検
  const problems = await page.evaluate((MIN_FONT) => {
    const out = []
    const frame = document.querySelector('.ogp').getBoundingClientRect()
    const mark = document.querySelector('.ogp-mark').getBoundingClientRect()
    const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
    for (const img of document.images) if (!img.complete || !img.naturalWidth) out.push(`画像が読めない: ${img.getAttribute('src')}`)
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.trim()
      if (!t) continue
      const el = n.parentElement
      if (el.closest('[data-texture]')) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      const size = parseFloat(cs.fontSize)
      if (size < MIN_FONT) out.push(`文字が小さい（${size}px）: ${t.slice(0, 20)}`)
      const r = document.createRange()
      r.selectNodeContents(n)
      for (const b of r.getClientRects()) {
        if (b.width === 0) continue
        if (b.left < frame.left || b.right > frame.right || b.top < frame.top || b.bottom > frame.bottom)
          out.push(`文字が枠からはみ出す: ${t.slice(0, 20)}`)
        if (!el.closest('.ogp-mark') && hit(b, mark)) out.push(`文字が右下のマークに重なる: ${t.slice(0, 20)}`)
      }
    }
    // 文字以外の要素もマークに重ねない（data-bleed を付けた背景的なものは除く）
    for (const el of document.querySelectorAll('.ogp *')) {
      if (el.closest('.ogp-mark') || el.closest('[data-bleed]') || el.contains(document.querySelector('.ogp-mark'))) continue
      if (!el.children.length && hit(el.getBoundingClientRect(), mark) && el.getBoundingClientRect().width > 0)
        out.push(`要素が右下のマークに重なる: <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}">`)
    }
    return [...new Set(out)]
  }, MIN_FONT)

  if (problems.length) {
    failed++
    console.log(`✗ ${rel}`)
    for (const p of problems) console.log(`    ${p}`)
    continue
  }
  if (checkOnly) {
    console.log(`✓ ${rel}`)
    continue
  }
  const out = join(root, 'public/ogp', rel.replace(/\.html$/, '.jpg'))
  mkdirSync(dirname(out), { recursive: true })
  await page.locator('.ogp').screenshot({ path: out, type: 'jpeg', quality: 90 })
  console.log(`✓ ${rel} → ${relative(root, out)}`)
}

await browser.close()
if (failed) {
  console.log(`\n${failed} 件に違反があったので書き出していません`)
  process.exit(1)
}
