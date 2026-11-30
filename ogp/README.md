# OGP の版下

記事ごとの OGP 画像（1200×630）を **HTML で書いて画像にする**。図は `ideamans-instructions` の図解と同じ作り方
（2D フラット・Streamline Ultimate Color のアイコン・同じ配色）に合わせる。メディア全体で同じ形にする試作で、まず notes で始めた（2026-11-30）。

```bash
yarn ogp                                  # ogp/ の版下をすべて public/ogp/<年>/<slug>.jpg に書き出す
node scripts/ogp.mjs ogp/2026/foo.html    # 1つだけ
node scripts/ogp.mjs --check              # 点検だけ
```

書き出したら記事の frontmatter に `ogp: /ogp/<年>/<slug>.jpg` を書く。**JPEG もコミットする**（CI はブラウザを持たない）。

## 共通の決まり

- **右下にサイトのマーク**（`kit/site.json` のマークと名前）。版下に書かなくてもスクリプトが足す。そこに物を置かない
- **文字は 24px 以上**。SNS のカードでは幅 500px 前後に縮むので、題は 46〜54px
- **数字は記事にある実測だけ**。図の値も記事の図・本文から写し、版下のコメントに出典を書く
- 短い句に読点を入れない（instructions と同じ）。題は記事の題を縮めてよいが、意味を変えない
- スクリプトが文字の大きさ・枠からのはみ出し・マークとの重なりを測り、違反があれば書き出さない。
  画面の写真のように枠の外へわざとはみ出させる要素には `data-bleed` を付ける

## 型（`kit/ogp.css`）

| 型 | class | 使う記事 | 例 |
|---|---|---|---|
| 図 | `ogp ogp-diagram` | 仕組み・構成・経路。記事の図をアイコンで描き直す | `2026/lightfile-proxy-failover.html` |
| 数字 | `ogp ogp-number` | 実測の数字が主役。大きな数字＋縦棒（`.chart`）か横棒（`.hbars`） | `2026/lightfile-proxy-measure-before.html`・`clone-my-voice-qwen3-tts.html` |
| 画面 | `ogp ogp-shot` | 画面・ツールの紹介。記事のスクリーンショットを窓に入れて右へはみ出させる | `2026/lightfile-proxy-cache.html` |
| 対比 | `ogp ogp-versus` | 2つを比べる記事 | `2026/lightfile-proxy-vs-dit.html` |

型が合わなければ増やしてよい（`kit/ogp.css` に足し、この表にも書く）。

## アイコンとロゴ

- `<i data-icon="概念"></i>` … `kit/icons.json` の概念（server・browser・cdn・cache など）か、Streamline の名前をそのまま。
  `kit/icons.json` は instructions の `labs/icon-variants/icons.json` の写し。**向こうを直したら写し直す**
- `<i data-logo="lightfile-proxy"></i>` … 製品のロゴ（`@ideamans/products-branding-2026` の `assets/logos/`）
- Streamline は CC BY 4.0。帰属表示はサイトのフッター側で持つ（画像には入れない）
