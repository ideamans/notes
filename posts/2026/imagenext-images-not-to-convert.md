---
title: 詳説 image/next (3) 変換しないほうがよい画像
description: ideaman's Blog の 7,329 枚に image/next を入れたら、WebP にしたのは 3,104 枚だった。残りは 5KB 以下の小さな画像、軽くならなかった画像、正しく変換できる保証のない画像、壊れた画像だ。画質を比べる記事の画像は、名前の決まりと一覧で除外した。
id: miyanaga
date: 2026-12-25 08:00:00
draft: true
categories:
  - image-fitness
  - technology
ogp: /ogp/2026/imagenext-images-not-to-convert.jpg
---

私は ideaman's Blog（blog.ideamans.com）に image/next を入れたのだが、7,329 枚の画像のうち WebP にしたのは 3,104 枚だった。半分以上の画像は、わざと変換していない。

image/next は、サイトの画像を WebP・AVIF に変換して配信するツールセットだ。作っているうちに、変換しないと決める場面のほうが多いと分かってきた。この記事は、どんな画像を変換しないことにしたか、その理由と実際の数のメモである。

<LinkCard href="https://blog.ideamans.com/" title="ideaman's Blog" description="画像の軽量化とサイトスピードの実践ノート。image/next は監視サービスの形態で、WebP を配信している" image="https://thumbnail.ideamans.com/v1/shot?h=750&k=ideamans&sig=33jVKvct4PSBLIlWJgiKr6t4_E_OmVGUuL0JvgqhqAc&url=https%3A%2F%2Fblog.ideamans.com%2F&w=1200" />

<LinkCard href="https://imagenext.net/ja/" title="image/next" description="すべての小規模サイトを次世代画像に。サイトはそのままで、画像を WebP・AVIF に自動変換して配信するオープンソースのツールセット" />

<SeriesNav id="imagenext" />

[[toc]]

---

## blog の 7,329 枚の内訳

![ideaman's Blog（blog.ideamans.com）のトップページ。記事のアイキャッチや図版の画像が7,329枚ある](https://thumbnail.ideamans.com/v1/shot?h=750&k=ideamans&sig=33jVKvct4PSBLIlWJgiKr6t4_E_OmVGUuL0JvgqhqAc&url=https%3A%2F%2Fblog.ideamans.com%2F&w=1200)

blog は監視サービスの形態（`imagenext-watch`）で、WebP だけを作っている。起動した直後の棚卸しで全部の画像を確かめた結果がこれだ。

| 結果 | 枚数 | 配信するもの |
| --- | ---: | --- |
| 採用（adopted） | 3,104 | 受け取れるブラウザには WebP |
| 不採用（rejected） | 55 | オリジナル（WebP が十分に小さくならなかった） |
| 対象外（unsupported） | 4,158 | オリジナル（ほとんどが 5KB 以下の小さな画像） |
| 失敗（failed） | 12 | オリジナル（読めなかった） |
| 合計 | 7,329 | |

画像の合計は 426.8 MB から 228.0 MB になった（-46.6%）。変換しなかった 4,225 枚には WebP を返さないのだが、オリジナルはそのまま配信されるので、ページの見た目は何も変わらない。

どの結果も、次世代版か中身が空の印（`photo.jpg.webp.none`）としてディスクに残す。オリジナルが変わるまで、同じ画像の変換は試し直さない。

## 5KB 以下は変換しない

いちばん多かったのは、5KB 以下の画像だ。2017 年からの記事を載せているブログには、小さな画像が思ったより多かった。

設定の `min_size`（既定 `"5KB"`）より小さい画像は、変換を試さずに「対象外」にしている。5KB の画像が半分になっても、減るのは 2.5KB だ。そのために変換プログラムを動かし、次世代版のファイルを1つ増やし、リクエストのたびにどちらを返すか判断するのは割に合わない。大きさは、オリジナルを読む前にファイルの情報だけで判断できるので、対象外にするのに中身を読む必要もない。

逆に `max_size`（既定 `"10MB"`）より大きい画像も変換しない。画素数も `max_pixels`（既定 5,000 万画素）までにしている。こちらはサーバーを守るためで、マニュアルに載せた測定では、4,900 万画素の写真1枚の変換に AVIF で約 1 GB、WebP で約 240 MB のメモリを使った。小さな VPS やレンタルサーバーでは、1枚でメモリを使い切ってしまう。

## 軽くならなければ使わない

変換してみて、オリジナルより 5% 以上小さくならなかった次世代版は使わない（`min_saving`、既定 `0.05`）。blog では 55 枚がこれにあたった。すでによく圧縮された JPEG や、色数の少ない小さな PNG では、WebP にしてもほとんど変わらないことがある。

わずかに軽くなる程度なら、オリジナルを返したほうがよい。次世代版を返す画像は、間のキャッシュが `Accept` ごとに分けて持つ必要がある（`Vary: Accept`）。相手を問わず同じオリジナルを返すと決まった画像は、`Vary` を付けずに返せる（[前の記事](/posts/2026/imagenext-accept-vary.html)）。

## 迷ったら変換しない

変換の結果は、ブラウザでオリジナルと同じに見えなければならない。それを保証できない入力は、変換せずに「対象外」にしてオリジナルを返す。迷ったら変換しない、というのが image/next の決まりだ。

マニュアルの「[入力のばらつき](https://imagenext.net/ja/conversion/variations)」に、入力の種類ごとの扱いを全部載せている。変換しないと決めたものを抜き出すと、次のようになる。

| 入力 | 理由 |
| --- | --- |
| 間引きの係数が 4 の JPEG（4:1:1、4:1:0） | Rust のデコーダがエラーにせず誤った色を出す |
| 算術符号・12bit・ロスレスの JPEG | デコーダが対応していない |
| HDR の PNG（`cICP` が PQ / HLG） | 同じに見えることを確かめられない |
| アニメーション PNG | 変換の対象にしていない |
| GIF から AVIF | AVIF にはしない（WebP にはする） |
| 4MB を超える ICC プロファイル | 展開すると数百 MB になることがある |

いちばん気を使ったのは1行目だ。image/next は、信頼できない画像のバイト列を C のコードで扱わないよう、デコードを Rust のライブラリで行っている。そのうち JPEG のデコーダは、間引きの係数が 4 の画像をエラーにせず、色のずれた画素を返す。エラーになれば失敗として扱えるのだが、エラーにならないので、デコーダへ渡す前に JPEG のヘッダーを自分で読んで弾いている。デコーダを新しい版に上げるときは、この確認を外してよいか試し直すことにしている。

色についても同じで、CMYK やグレーの ICC プロファイルは、そのまま WebP に埋め込むと不正になるので、画素を sRGB に変換してから符号化する。プロファイルが画素に合わないときは、ブラウザも無視するので削除する。どれもブラウザと比べて同じに見えることを自動テストで確かめていて、確かめられないものは変換しない。

## 壊れた画像

<LinkCard href="https://vigilante.sitespeed.info/" title="表示速度ボトルネックの実例研究" description="実際のWebページで表示速度のボトルネックを研究するブログ。image/next はバッチ処理の形態で、WebP と AVIF を配信している" image="https://thumbnail.ideamans.com/v1/shot?h=750&k=ideamans&sig=BoztbBJMd2eX9-RSRIU-hwI5JtmwSXwEYUZX9VKdf-0&url=https%3A%2F%2Fvigilante.sitespeed.info%2F&w=1200" />

表示速度ボトルネックの実例研究（vigilante.sitespeed.info）では、3 枚の PNG が変換に失敗した。WebP と AVIF の両方を作っているので、失敗の数は 6 になる。

```text
convert.failed 2026/toranote1/toranote1-css-merge-before.png avif=failed "decode failed: PNG: unexpected end of file"
convert.failed 2026/toranote1/toranote1-google-fonts-before.png avif=failed "decode failed: PNG: unexpected end of file"
convert.failed 2026/toranote1/toranote1-lazy-loading-before.png avif=failed "decode failed: PNG: unexpected end of file"
```

調べると、3 枚ともファイルが途中で切れていて、PNG の終わりを示す `IEND` が無かった。サイトの側の不具合で、image/next を入れるまで誰も気づいていなかった。

image/next は、壊れた画像を直さない。失敗として印を残し、オリジナルをそのまま返す。ブラウザがどこまで表示するかは、image/next を入れる前と変わらない。画像を直してファイルが変われば、次の変換で試し直す。`imagenext-batch status` の `failed` の数を見れば、壊れた画像があることには気づける。

blog でも 12 枚が失敗していたのだが、こちらはまだ中身を見ていない。

## 比べるための画像は変換させない

blog には、JPEG と WebP の画質やファイルサイズを比べる記事がある。その記事の JPEG を image/next が WebP にして返すと、読者の見ている「JPEG」の中身が WebP になる。記事に書いたファイルサイズとも合わなくなり、記事の主張が崩れる。

こういう画像は、設定の `exclude` に入れて、常にオリジナルを返すようにした。やり方は2つ組み合わせている。

- **これから載せる画像は名前で決める。** `exclude = ["*.raw.*"]` とすると、どのディレクトリにあっても `jpeg-q80.raw.jpg` のような名前の画像は変換しない。書き手が設定を触らずに、ファイル名で選べる。blog の執筆の決まりにも、比べるための画像には `.raw.` を入れるよう書いた
- **公開済みの画像は一覧にする。** 名前を変えると URL が変わってしまうので、該当する記事の画像 437 枚を、ドキュメントルートからの相対パスで `exclude` に並べた

除外を足して監視サービスを起動し直すと、最初の棚卸しで、除外した画像についてすでに作ってあった次世代版を 322 個消した。それまでの間は、次世代版の有無だけで配信する nginx の規則が、まだその次世代版を返すことがある。除外は変換を始める前に入れておくほうがよい。

一覧を作っているときに、パターンを書き間違えたら黙って無視されるのではないかと心配になったのだが、確かめると、解釈できないパターンは設定のエラーとして `check` が終了コード 2 で止まった。名前に `[` や `*` を含む画像は、角かっこで囲んでエスケープする（`a[1].jpg` なら `"a[[]1].jpg"`）。

除外した画像は、`Accept` に `image/webp` を付けて取っても元の形式で返る。

```bash
curl -sI -H 'Accept: image/webp' https://blog.ideamans.com/<画像のパス> | grep -i content-type
```

## まとめ

blog の 7,329 枚のうち、image/next が WebP にしたのは 3,104 枚だった。4,158 枚は 5KB 以下などで変換を試さず、55 枚は軽くならず、12 枚は読めなかった。ほかに、正しく変換できる保証のない画像は対象外にし、画質を比べる記事の画像は `.raw.` の名前と 437 枚の一覧で除外している。変換しなかった画像はどれも、オリジナルのまま配信される。

自社のサイトに入れた手順は、ideaman's Blog の連載「image/next 導入記」に書いている。

- [image/next 導入記 (1) 自社のサーバーの6つのサイトを、6つの形態で次世代画像にした](https://blog.ideamans.com/2026/12/imagenext-web-g6-overview.html)
