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

**型と地の色を記事ごとに変える。** 一覧やSNSで同じ見た目が並ばないよう、新しく作るときは直近の数本と型・地が続かないものを選ぶ。

| 型 | class | 向く記事 | 例 |
|---|---|---|---|
| 図 | `ogp-diagram` | 仕組み・経路。記事の図をアイコンで描き直す | `lightfile-proxy-failover` |
| 数字 | `ogp-number` | 実測の数字が主役。大きな数字＋縦棒（`.chart`）か横棒（`.hbars`） | `lightfile-proxy-measure-before`・`wacoal-third-party`・`third-party-tags-truth` |
| 画面 | `ogp-shot` | 画面・ツールの紹介。スクリーンショットを窓に入れて右へはみ出させる | `lightfile-proxy-cache` |
| 対比 | `ogp-versus` | 2つの製品・方式を比べる | `lightfile-proxy-vs-dit` |
| ヒーロー | `ogp-hero` | 1つのものが主役（製品・道具）。大きなアイコン1つと札（`.hero-chip`）2つまで | `lightfile-proxy-overview`・`clone-my-voice-qwen3-tts` |
| 分割 | `ogp-split` | 左に色の面と題、右に図（多対一 `.fan`・積み上げ `.stack`）。面は `.panel`（サイトの色）か `.panel.is-navy` | `lightfile-proxy-multisite`・`lightfile-proxy-pricing` |
| 3案 | `ogp-steps` | 選択肢を並べて1つを推す。推すものに `.is-main` と `.badge` | `lightfile-proxy-conversion-timing` |
| 写真 | `ogp-compare` | 写真2枚の見比べ（画質・前後） | `lightfile-proxy-image-quality` |
| 写真 全面 | `ogp-photo` | 記事に実物の写真がある（電子工作・現場）。写真を全面に敷き、左を暗くして題を載せる | `esp32-updown-desk` |
| 文字 | `ogp-word` | 1つの語・ファイル名・コードが問いそのもの | `lightfile-proxy-extension-vs-content-type` |

地の色は `.ogp` に重ねる: なし（明るい灰）・`is-paper`（方眼）・`is-dark`（濃紺）・`is-accent`（サイトの色）。`ogp-split` は地の代わりに面の色を選ぶ。

型が合わなければ増やしてよい（`kit/ogp.css` に足し、この表にも書く）。並びは `/ogps.html`（OGP の一覧）で確かめる。

## アイコンとロゴ

- `<i data-icon="概念"></i>` … `kit/icons.json` の概念（server・browser・cdn・cache など）か、Streamline の名前をそのまま。
  `kit/icons.json` は instructions の `labs/icon-variants/icons.json` の写し。**向こうを直したら写し直す**
- `<i data-logo="lightfile-proxy"></i>` … 製品のロゴ（`@ideamans/products-branding-2026` の `assets/logos/`）
- Streamline は CC BY 4.0。帰属表示はサイトのフッター側で持つ（画像には入れない）
