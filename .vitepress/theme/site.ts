// 共通テーマ（@ideamans/blog-theme）に渡すこのサイトの設定と、記事データの変換
import type { BlogArticle, BlogSite } from '@ideamans/blog-theme'
import { data as posts, type Post } from './posts.data.js'
import { categories, slugifyTag } from '../../categories.js'

export const toBlogArticle = (p: Post): BlogArticle => ({
  url: p.url,
  title: p.title,
  lead: p.excerpt,
  // date は posts.data.ts で日本時間の壁時計（'YYYY-MM-DD HH:mm:ss'）に直してある
  date: (p.date ?? '').slice(0, 10),
  category: p.categories?.[0],
  tags: p.tags,
  thumbnail: p.ogp,
})

export const blogArticles: BlogArticle[] = posts.map(toBlogArticle)

export const visibleCategories = categories
  .map((c) => ({ ...c, count: posts.filter((p) => p.categories?.includes(c.basename)).length }))
  .filter((c) => c.count > 0)

export const categoryHref = (basename: string) => `/categories/${basename}.html`

// ヘッダーは記事数の多いカテゴリ3つと目次。残りはメニューに入る
const headerCategories = [...visibleCategories].sort((a, b) => b.count - a.count).slice(0, 3)

export const site: BlogSite = {
  title: "ideaman's Notes",
  reading: 'アイデアマンズノート',
  footerStyle: 'band',
  tagline: 'アイデアマンズの研究ノート。Webパフォーマンス改善とAI開発の現場メモです',
  logo: '/notes.svg',
  origin: 'https://notes.ideamans.com',
  utmSource: 'notes.ideamans.com',
  nav: [
    ...headerCategories.map((c) => ({ text: c.name, href: categoryHref(c.basename) })),
    { text: '目次・索引', href: '/categories.html' },
    { text: 'タグ一覧', href: '/tags.html' },
  ],
  menu: visibleCategories
    .filter((c) => !headerCategories.some((h) => h.basename === c.basename))
    .map((c) => ({ text: c.name, href: categoryHref(c.basename) })),
  search: { set: 'notes', label: 'ノート内を検索' },
  rss: '/feed.rss',
  categories: categories.map((c, i) => ({
    id: c.basename,
    label: c.name,
    href: categoryHref(c.basename),
    badgeClass: ['badge-primary', 'badge-secondary', 'badge-accent'][i % 3],
  })),
  tagHref: (tag) => `/tags/${slugifyTag(tag)}.html`,
  footerColumns: [
    {
      title: 'カテゴリ',
      links: visibleCategories.slice(0, Math.ceil(visibleCategories.length / 2)).map((c) => ({ text: c.name, href: categoryHref(c.basename) })),
    },
    {
      title: ' ',
      links: visibleCategories.slice(Math.ceil(visibleCategories.length / 2)).map((c) => ({ text: c.name, href: categoryHref(c.basename) })),
    },
    {
      title: 'アーカイブ',
      links: [
        { text: '目次・索引', href: '/categories.html' },
        { text: 'タグ一覧', href: '/tags.html' },
        { text: 'RSS', href: '/feed.rss' },
      ],
    },
  ],
}
