# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ideaman's Notes

アイデアマンズ株式会社の研究ノートブログ。VitePressをベースにした技術ブログサイト。

**サイトURL:** https://notes.ideamans.com

## デザインは共通テーマ（@ideamans/blog-theme）

**ヘッダー・フッター・記事の部品は npm の `@ideamans/blog-theme`**（リポジトリ `ideamans/ideamans-blog-theme`、2026-11-30〜）。
blog・vigilante・assist-words・notes で同じものを使う。ヘッダー・フッターは製品ページ（`@ideamans/products-branding-2026`）と同じ。

- **見た目を変えるときはテーマのリポジトリを直して出し直す**（このサイトの Vue に Tailwind の塊を書き足さない。ほかのブログに届かない）
- このサイトにあるのは `.vitepress/theme/site.ts`（サイト名・マーク・ナビ・カテゴリ・フッターの段＝`BlogSite`）と、ページを部品で組む `.vue` だけ
- **サイトの色は `style.css` の daisyUI のテーマ**（primary・secondary）。罫と面は idmpb の色で、全ブログで同じ
- `style.css` の `@import '@ideamans/blog-theme'` は `tailwindcss` の直後に置く。`config` の `head` の `...blogThemeHead()` はヘッダーの出し入れの素のスクリプト（MPA で動く）
- 部品の一覧と使い方は `node_modules/@ideamans/blog-theme/README.md`（エージェント向けは `llms.txt`）
- 会社のフッター（製品・メディアの一覧）の中身は products-branding の `vue/footer-links.js`。新しいメディアを作ったらそちらに足す
- **2026-11 までの「方眼ノート風」のデザイン（`fn-`・`nb-`・`art-` のクラス、手書きの書体 Caveat・Klee One）は捨てた。** 記事の本文に旧デザインのクラスは使われていなかった

## 開発コマンド

```bash
# 開発サーバーの起動（ブラウザも自動で開く）
yarn dev

# プロダクションビルド
yarn build

# 記事中の ```mermaid を SVG に焼く（図を足したり直したときだけ）
yarn mermaid

# ビルドのプレビュー
yarn serve

# 予約した下書きのうち、今日公開されるものを確かめる（書き換えない）
yarn publish-scheduled --dry-run

# Qiitaへの下書き投稿（ビルド後に実行）
QIITA_ACCESS_TOKEN=xxx npx tsx skills/qiita/post-to-qiita.ts posts/2025/example.md
```

## 技術スタック

- VitePress 2（2.0.0-alpha、vite 8。**`mpa: true`**。クライアントJSを配信しない）。2026-11 に 1.6 から移行
- Vue 3（Composition API、`<script setup>`構文）
- TypeScript
- Tailwind CSS 4 + daisyUI 5（設定は `.vitepress/theme/style.css` に書く。
  `postcss.config.js` には `@tailwindcss/postcss` を置くだけ）。
  **`style.css` の先頭は `@import 'tailwindcss/index.css'`。** vite 8 は `@import 'tailwindcss'` を解決できず
  ビルドが ENOENT で落ちる
- dayjs（日付処理、JSTタイムゾーン対応）
- mermaid（**ビルド前に SVG へ焼く**。クライアントでは描かない。後述）

**パッケージは yarn（`yarn.lock`）だけ。** CI は `yarn install`（**Node 26**。2026-11-07 に 20 から上げた）。
2026-11-06 に古い pnpm-lock.yaml を消した。
2026-11-07 に X への AI 自動投稿（`agents/x-ai-posting.ts`・`promotion.yml`、2026-02 から停止）を削除した。SNS は `plans/social` の月次計画で回している。依存を上げるときの注意:

- **markdown-it のプラグインを core のルールで書くときは `state.inlineMode` を弾く。** VitePress 2 は
  `::: info` などの見出しを env 付きの `renderInline` で描くので、core のルールがコンテナごとに走る
  （`ad-plugin.ts` がコンテナの数だけ広告を余分に差し込んでいた）
- **HTML からテキストを起こす処理は見出しアンカーのゼロ幅スペースを消す。** VitePress 1 は
  `&ZeroWidthSpace;`、2 は `&#8203;` で出す（`genLLMs.ts`・`posts.data.ts` の抜粋で両方を消している）
- **mermaid を上げたら焼き直しの結果が変わりうる。** ビルドはコミット済みの SVG しか見ないので
  サイトは変わらないが、次に `yarn mermaid --force` したときに既存の図の見た目が動くことがある

## mermaid の図は「焼いて」から使う

**このサイトは `mpa: true`（クライアントJSを配信しない）。** mermaid をブラウザで
描くことはできないので、**ビルドとは別に SVG へ焼いて、その SVG をコミットする。**

```bash
yarn mermaid          # 足りない図だけ焼く
yarn mermaid --force  # 全部焼き直す
```

記事の書き方は今までどおり ` ```mermaid ` のままでよい。焼く側と貼る側が
中身のハッシュで対応するので、図を直せば自動的に焼き直しの対象になる。

| ファイル | 役割 |
|---|---|
| `scripts/render-mermaid.mjs` | playwright で焼く。**手元でだけ動かす** |
| `.vitepress/mermaid-source.mjs` | 図の在処とハッシュの規則（焼く側と貼る側で共有） |
| `.vitepress/mermaid-static.ts` | ` ```mermaid ` を焼いた SVG に差し替える markdown-it プラグイン |
| `.vitepress/mermaid/*.svg` `*.css` | 焼いた結果（**コミットする**） |
| `.vitepress/theme/mermaid.css` | 各図のCSSを1枚にまとめたもの（**生成物・手で編集しない**） |

- **CI（`publish.yml`）はブラウザを持たない。** `yarn install && yarn build` しか
  しないので、焼いた SVG がコミットされていないとビルドが落ちる。
  落ちるときは「どの記事のどの図が足りないか」を名指しする
- **SVG の中の `<style>` は抜いて `theme/mermaid.css` に集めている。** インラインの
  `<style>` は Vue のテンプレートコンパイラが「Tags with side effect」として
  捨ててしまうため。数式（MathJax）でも同じことをしている（`scripts/gen-math-css.mjs`）
- **貼り付けは `v-pre` で包む。** 図の中に `{{ }}` があってもVueの式として
  評価させないため
- 図は `theme: 'default'`・ライト固定で焼く（サイトが `appearance: false` なので）

## d2 の図（TALA で描いて `<img>` で貼る）

**構成図・流れ図は mermaid より d2 を勧める。** mermaid は横に長くなりがちで、記事の幅では文字が小さくなる。
d2 v0.9 は TALA（d2 の自前のレイアウトエンジン）を同梱していて、枠でまとめた図が正方形に近くまとまる。

記事には ` ```d2 alt="図の説明" ` と書く（`alt` は画像の代替テキスト。省くと「図」になる）。mermaid と同じく、
**ビルドとは別に SVG へ描いてコミットする。**

```bash
yarn d2          # 足りない図だけ描く（要 d2 v0.9 以上。brew install d2）
yarn d2 --force  # 全部描き直す
```

| ファイル | 役割 |
|---|---|
| `.vitepress/d2-source.mjs` | 図の在処・ハッシュの規則・d2 の引数（`--layout=tala --theme=0 --pad=24`） |
| `scripts/render-d2.mjs` | d2 を呼んで `public/d2/<hash>.svg` を描く。記事から消えた図は消す |
| `.vitepress/d2-static.ts` | ` ```d2 ` を `<figure class="d2-figure"><img src="/d2/<hash>.svg">` に差し替える |

- **本文に SVG を直に埋めない。** d2 の SVG は埋め込みフォントと、図の外に漏れるセレクタ（`.shape`・`.md` など）を持つ。
  `<img>` なら図の中で閉じる。`data-zoomable` を付けてあるので、押すと拡大する
- ハッシュには d2 の引数も含めている。引数を変えると全部が描き直しの対象になる
- レイアウトを図ごとに変えたいときは、図の中に `vars: { d2-config: { layout-engine: elk } }` と書く。
  **d2 はコマンドラインの `--layout` を図の設定より優先する**ので、`render-d2.mjs` は `layout-engine` が書かれた図には `--layout` を渡さない
- 描いたら `public/d2/` の SVG も一緒にコミットする。無ければビルドが「どの記事の図か」を名指しして落ちる

## 記事ファイルとURLのマッピング

```
/posts/{year}/{slug}.md  →  https://notes.ideamans.com/posts/{year}/{slug}.html
```

> ⚠️ **URLは必ず `/posts/` プレフィックス付き・`.html` 拡張子付き**。本サイトは `cleanUrls: false`（`.vitepress/config.ts`）のため、ソースのパスがそのまま公開URLになる。`https://notes.ideamans.com/{year}/{slug}/`（`/posts/` なし・末尾スラッシュ）は **404**。記事間の相互リンクやSNS原稿でこの形式を使わないこと。

**例:**
- `/posts/2026/sitespeed-and-tv-ratings.md` → `https://notes.ideamans.com/posts/2026/sitespeed-and-tv-ratings.html`
- `/posts/2025/blog-renewal.md` → `https://notes.ideamans.com/posts/2025/blog-renewal.html`

**特殊ルート:**
- `/index.md`（`index: true`をfrontmatterに指定）→ `/`（ホームページ）
- カテゴリページ: `/categories/{basename}.html`（Layout.vueでパス検出し動的ルーティング）
- RSSフィード: `/feed.rss`（ビルド時にgenFeed.tsが生成）
- LLM向けテキスト: `/llms-full.txt`（ビルド時にgenLLMs.tsが生成）

## 記事のfrontmatter

```yaml
---
title: 記事タイトル（10〜30文字程度）
id: miyanaga
date: 2025-05-27 13:56:00
categories: [sitespeed, ai]
ogp: /ogp/2025/slug.jpg
---
```

- `date`は`date`コマンドで現在日時を確認して設定する
- 日付はJST（日本標準時）として解釈される
- `ogp`はOGP画像のパス（`/ogp/{year}/{slug}.jpg`形式）。`ogp/` の版下から `yarn ogp` で書き出す（スキル `blog-ogp`）

### 下書きと予約公開

`draft: true` を付けた記事は、本番ビルドから外れる（一覧・カテゴリ・RSS・`llms-full.txt` にも出ない）。
`yarn dev` では除外されないので、本番と同じURLでプレビューできる。

**`draft: true` の記事は、`date` の日付が来たら自動で公開される。** 毎朝8:00（日本時間）に
`.github/workflows/publish-scheduled.yml` が `scripts/publish-scheduled.mjs` を動かし、
日付が今日以前の記事から `draft: true` の行を外してコミットし、ビルドしてデプロイする。

- 予約公開したいときは、公開したい日を `date` に入れて `draft: true` を付けておくだけでよい
- **日付を過ぎたまま寝かせておく下書きは作れない。** 次の朝に公開される。公開しない記事は、下書きにせず削除する
- 公開の判定は `.vitepress/config.ts` の下書き除外と同じ正規表現。片方だけ変えないこと
- 手動でも GitHub の Actions 画面から `Publish scheduled drafts` を実行できる

### 連載（シリーズ）の相互リンク

複数回にわたる連載の記事一覧は、**記事本文に手で並べない**。`/series.ts` に定義して
`<SeriesNav id="..." />` を1行置く。

```markdown
<SeriesNav id="lightfile-proxy" />
```

- **`/series.ts`** — 連載の定義。`id` / `title` / `description` と、各記事の
  `url`（`.html` まで）・`title`・`date`（日本時間）
- **`.vitepress/theme/SeriesLinks.vue`** — 表示だけを受け持つ。どの連載かは知らない。
  公開済みはリンク、これからは「（M月D日公開予定）」を添えたテキストにする
- **`.vitepress/theme/SeriesNav.vue`** — `id` から `series.ts` を引いて `SeriesLinks` に渡す。
  いま読んでいる記事は `useRoute()` のパスで見分けるので、記事側で指定しなくてよい
- **`.vitepress/theme/SeriesRef.vue`** — 本文中から連載の別記事を指すときに使う。
  `<SeriesRef url="/posts/2026/xxx.html">見出し</SeriesRef>`。未公開ならリンクにしない
- **`.vitepress/theme/seriesState.ts`** — 公開済みかどうかの判定。両方が共有する

**判定はビルド時刻で固定している**（`.vitepress/config.ts` の `define: { __SERIES_NOW__ }`）。
`new Date()` をそのまま使うと、SSRで描いたHTMLとブラウザでの再評価がずれて、
**まだ配信していない記事へのリンクが出て404になる**。あわせて、下書きは
`posts.data.ts` に出てこないことも条件にしている。

**`series.ts` の `date` は、予約公開の8:00以前の時刻にする。** 8:00より後に
すると、その日のビルドの時点ではまだ未公開と判定され、公開されたのに
リンクにならない。各記事の frontmatter の `date` ともそろえること。

### リンクカード

本文中のリンクが埋もれるとき（記事の主役になるリポジトリ・製品など）は、カードにして目立たせる。

```markdown
<LinkCard href="https://github.com/owner/repo" title="owner/repo" description="一行の説明" />
```

- **`.vitepress/theme/LinkCard.vue`**。SSR で描いた HTML と CSS だけで出す（MPA でも動く）
- **外部の OGP は取りに行かない。** タイトルと説明は記事側で書く。github.com なら GitHub のマーク、
  それ以外は汎用のリンクのアイコンを出す
- 置く場所は導入の直後が多い（記事末尾のリンクは読まれにくい）

**カテゴリ一覧**（`/categories.ts`で定義）:

| basename | 表示名 |
|----------|--------|
| sitespeed | サイトスピード改善 |
| image-fitness | 画像軽量化 |
| development | 開発 |
| ai | AI |
| automation | 自動化 |
| infrastructure | インフラ |
| content-management | コンテンツ管理 |
| business | ビジネス |
| ideas | アイデア |
| technology | 技術解説 |
| research | 研究 |

## 記事の途中の誘導バナー（2027-01-02〜）

本文の中間にいちばん近い h2 の上に、「表示速度ボトルネックの実例研究」（vigilante）の記事バナーを `[PR]` 付きで自動で差し込む。
`.vitepress/vigilante-banner.ts`（**blog と notes に同じ内容を置いた配布物**。直すときは両方に入れる）を `transformHtml` から呼ぶ。

- **出したくない記事は frontmatter に `banner: false`**
- ファーストビューに入れないため、手前の本文が600字未満の見出しや、本文の25〜80%の外にある見出しには置かない。合う h2 が無い記事には出ない
- 開発サーバーには出ない。`yarn build` して確かめる
- 記事の選択・文言・見た目は `ideamans/sitespeed-vigilante-blog` の `.vitepress/banner/`。こちらの `min-height` はずれ防止の確保分
- UTM は `utm_campaign=article_banner&utm_content=<vigilante の記事のスラッグ>`

## 文体・執筆スタイル

### トーンと読者層
- **読者**: Web技術、AI、パフォーマンス最適化に関心のある技術者・ビジネス担当者
- **トーン**: プロフェッショナルだが会話的。厳密な分析と分かりやすい説明のバランス
- **視点**: 一人称（「私は〜」）で実践的な経験と洞察を共有

### 記事構成パターン

1. **導入フック**: 個人的なエピソードや問題提起（カジュアルなトーン）
2. **文脈説明**: なぜこのトピックが重要か（リサーチや外部ソースへのリンク）
3. **目次**: `[[toc]]`ディレクティブ
4. **区切り線**: `---`で導入と本文を分離
5. **本文セクション**: 詳細な解説
   - 見出し（h2/h3）で構造化
   - コードブロックと例示
   - 画像の埋め込み
   - 引用文（外部引用に`>`を使用）
   - ソース資料へのリンク
6. **結論**: 重要なポイントのまとめ

### マークダウン記法

```markdown
## 見出し2、### 見出し3 で構造化

**太字**で強調、*イタリック*で用語

[[toc]] で目次を自動生成

---（水平線）で視覚的な区切り

:::info 補足タイトル
追加情報やアップデート
:::

画像: ![説明](/posts/{year}/{slug}/image.png)
または: <img src="..." alt="" width="1600" height="XXX" />
```

## 画像の配置ルール

記事で使用する画像は `/public/posts/{year}/{slug}/` に配置する。

- **配置先**: `/public/posts/{year}/{slug}/*.png`
- **マークダウンでの参照**: `/posts/{year}/{slug}/image.png`（`/public`プレフィックス不要）
- VitePressの`public`ディレクトリはビルド時にルートとして配信される

## VitePressカスタム構成

### アーキテクチャ概要

```
/.vitepress/
├── config.ts          # VitePress設定、OGP生成、buildEndフック
├── genFeed.ts         # RSSフィード生成（buildEnd時実行）
├── genLLMs.ts         # LLM向けテキスト生成（buildEnd時実行）
└── theme/
    ├── index.ts       # テーマエントリポイント
    ├── site.ts        # 共通テーマ（@ideamans/blog-theme）に渡すサイトの設定
    ├── Layout.vue     # マスターレイアウト（ルーティング制御。枠は共通テーマの BlogLayout）
    ├── Home.vue       # ホームページ
    ├── Article.vue    # 記事詳細ページ
    ├── Category.vue   # カテゴリアーカイブページ
    ├── posts.data.ts  # 記事データローダー
    ├── categories.data.ts  # カテゴリデータローダー
    └── [その他コンポーネント]
```

### データローダー（`*.data.ts`）

VitePressの`createContentLoader`を使用して記事データを読み込む。

```typescript
// posts.data.ts の構造
export interface Post {
  url: string
  title: string
  excerpt: string
  id: string
  date: string
  categories?: string[]
}

// コンポーネントでの使用
import { data as posts } from './posts.data.js'
```

### ビルドフック（`buildEnd`）

`config.ts`の`buildEnd`で実行されるカスタム処理:

1. **genFeed.ts**: RSSフィード生成（最新10件、`/feed.rss`に出力）
2. **genLLMs.ts**: 全記事を結合したテキストファイル（`/llms-full.txt`に出力）

### OGP画像の生成

**主役は記事の題ではなく「誰に・何が得られるか」（2026-12-26〜。宮永さんの指示）。** SNS で初めて見る人には、連載名やサブタイトルでは
誰のための何の話か伝わらない。型は `ogp-benefit` を使い、対象の読者 → 得られること（大きく）→ 証拠（記事の実測・画面）→ 記事の題（小さく）の順に置く。
**description も同じ観点**で「誰が・何をできるようになるか・何が解消するか」から書く。「〜を紹介」「〜を解説」で終わる記事の説明にしない（60〜160字）。
2025年以降の公開済みの記事は 2026-12-26 に作り直した（ファイル名の末尾が `-2`）。

**2026-11-30 から、OGP は HTML の版下を書いて画像にする**（`ogp/<年>/<slug>.html` → `yarn ogp` → `public/ogp/<年>/<slug>.jpg`）。
仕組み（型11・地4・CSS・書き出しの `blog-theme-ogp`）は `@ideamans/blog-theme` の `ogp/` にあり、notes は色とマークだけを `ogp.config.json` で決める。
手順は private マーケットプレイスのスキル **`blog-ogp`**（`/plugin install blog-ogp@ideamans-private`）、型と決まりはテーマの README の「OGP」。
数字は記事にある実測だけ。地と証拠の種類は直近の記事と続けない。書き出した JPEG もコミットし、frontmatter の `ogp:` でそのパスを指定する。

それより前の記事の OGP は `/ogp-image` スキル（Gemini API によるマルチモーダル生成）で作ったもの。

## 機能拡張方法

### 新しいVueコンポーネントを追加

1. `.vitepress/theme/`に`.vue`ファイルを作成
2. Vue 3の`<script setup lang="ts">`構文を使用
3. 親コンポーネントまたは`Layout.vue`からインポート

### 新しいデータローダーを追加

1. `.vitepress/theme/`に`{name}.data.ts`ファイルを作成
2. `createContentLoader`またはカスタム`load()`関数をエクスポート
3. コンポーネントで`import { data } from './{name}.data.js'`として使用

```typescript
// 例: .vitepress/theme/example.data.ts
import { createContentLoader } from 'vitepress'

export default createContentLoader('path/**/*.md', {
  transform(raw) {
    return raw.map(/* 変換処理 */)
  }
})
```

### 新しいビルド時生成処理を追加

1. `.vitepress/gen{Name}.ts`にasync関数を作成
2. `config.ts`の`buildEnd`フックに追加
3. 出力は`config.outDir`に書き込む

```typescript
// config.ts
buildEnd: async (config) => {
  await genFeed(config)
  await genLLMs(config)
  await genNewFeature(config)  // 新しい処理を追加
}
```

### 新しいカテゴリを追加

1. `/categories.ts`の配列にエントリを追加
2. 記事のfrontmatterで`basename`を使用
3. カテゴリページは`/categories/{basename}.html`で自動生成

## デプロイ

- PR では `build.yml` がビルドだけを確かめる（デプロイしない）
- mainブランチへのpushでGitHub Actionsが発火（`publish.yml`）
- 予約した下書きの公開は毎朝8:00の `publish-scheduled.yml`。Actions のトークンで push したコミットでは
  `publish.yml` が起動しないので、こちらのワークフローの中でデプロイまで行う
- **Actions からは、サイトの `html/` にしか書けない専用鍵で送る**（secret `WEB_G6_DEPLOY_KEY`、2026-10-27〜）。
  鍵は web-g6 の `authorized_keys` で `rrsync -wo /root/web/vhosts/notes.ideamans.com/html` に縛ってあり、
  宛先は `root@66.42.39.68:`（その `html/` からの相対）。ホスト鍵はワークフローに固定で書いてある。
  2つのワークフローは同じ手順（ビルド → `--delete` 付きで rsync）なので、変えるときは両方直す
- **ナレッジの zip（`knowledge/notes.zip`）も同じ鍵で送る。** 鍵の forced command は web-g6 の
  `/root/web/bin/deploy-gate`（門番）で、rsync なら `html/` へ、`ssh ... knowledge-zip < knowledge/notes.zip` なら
  knowledge の `incoming/notes.zip` の置き換えだけを許す。他のサイトにも他のセットの zip にも書けない
- 手元の `./deploy.sh`（`~/.ssh/config` の `web-g6`）も、ビルド・サイトの rsync・zip の送信を同じようにまとめて行う

## 環境変数

```bash
# 画像生成のスキル（.claude/skills/nanobanana・ogp-image）用
GEMINI_API_KEY=...

# Qiita投稿用
QIITA_ACCESS_TOKEN=...
```
