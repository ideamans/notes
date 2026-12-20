---
title: 詳説 image/next (2) 同じURLで画像の形式を変えるためのAcceptとVary
description: image/next は URL を変えずに、ブラウザが受け取れる形式で画像を返す。Accept は名前で書かれた image/avif と image/webp だけを数え、q=0 は拒否とする。AVIF と WebP は小さい方を残し、自社サイトでは AVIF のほうが大きい画像が 11 枚あった。
id: miyanaga
date: 2026-12-30 08:00:00
draft: true
categories:
  - image-fitness
  - technology
  - infrastructure
ogp: /ogp/2026/imagenext-accept-vary.jpg
---

image/next は、画像の URL を変えずに中身の形式だけを変えて返す。`photo.jpg` へのリクエストに、AVIF を表示できるブラウザには AVIF を、WebP までのブラウザには WebP を、どちらも受け取れない相手には JPEG を返す。このため、HTML とテンプレートは直さなくてよい。

拡張子が `.jpg` のまま中身を WebP にしてよいのか、ブラウザが `Accept` で何を送ってくるのか、という基本は、以前に「[拡張子は.jpgのまま中身をWebPにしてよいのか](/posts/2026/lightfile-proxy-extension-vs-content-type.html)」で書いた。この記事は、image/next を作るときにその先で決めたことのメモである。数字は、自社のサーバー（web-g6）のサイトに入れたときの実測だ。

<LinkCard href="https://vigilante.sitespeed.info/" title="表示速度ボトルネックの実例研究" description="実際のWebページで表示速度のボトルネックを研究するブログ。image/next はバッチ処理の形態で、WebP と AVIF を配信している" image="https://thumbnail.ideamans.com/v1/shot?h=750&k=ideamans&sig=BoztbBJMd2eX9-RSRIU-hwI5JtmwSXwEYUZX9VKdf-0&url=https%3A%2F%2Fvigilante.sitespeed.info%2F&w=1200" />

<LinkCard href="https://imagenext.net/ja/" title="image/next" description="すべての小規模サイトを次世代画像に。サイトはそのままで、画像を WebP・AVIF に自動変換して配信するオープンソースのツールセット" />

<SeriesNav id="imagenext" />

[[toc]]

---

## 1つの URL に3つの答え

![表示速度ボトルネックの実例研究（vigilante.sitespeed.info）のトップページ。記事のサムネイルはPNGで、image/next がAVIFかWebPで返している](https://thumbnail.ideamans.com/v1/shot?h=750&k=ideamans&sig=BoztbBJMd2eX9-RSRIU-hwI5JtmwSXwEYUZX9VKdf-0&url=https%3A%2F%2Fvigilante.sitespeed.info%2F&w=1200)

表示速度ボトルネックの実例研究（vigilante.sitespeed.info）には、バッチ処理の形態で WebP と AVIF の両方を作っている。同じ画像を `Accept` だけ変えて取ると、こうなる。

| リクエストの `Accept` | `Content-Type` | `Content-Length` | `Vary` |
| --- | --- | ---: | --- |
| `image/avif,image/webp,*/*` | `image/avif` | 95,282 | `Accept` |
| `image/webp,*/*` | `image/webp` | 120,618 | `Accept` |
| `*/*` | `image/jpeg` | 863,470 | `Accept` |

URL は3つとも同じ `ideamans-cover.jpeg` で、オリジナルの JPEG は 863,470 バイトある。ブラウザで見ると、`.png` の URL に `image/avif` が返っている。

<img src="/posts/2026/imagenext-accept-vary/devtools-avif.webp" alt="Chrome DevTools のネットワークパネル。vigilante.sitespeed.info の sycomcojp1-thumbnail.png へのリクエストに、Content-Type: image/avif、Content-Length: 21312、Vary: Accept の応答が返っている" width="1600" height="497" />

## Accept で数えるもの

image/next が数えるのは、`Accept` に `image/avif` と `image/webp` が**名前で書かれている**場合だけだ。`image/*` や `*/*` は数えない。AVIF をデコードできないブラウザや、WebP を知らないツールも `*/*` を送ってくるからだ。上の DevTools の Chrome は `image/jxl,image/avif,image/webp,…` を送っていて、名前で書かれた2つの形式を受け取れると判断している。

もう1つ、`q=0` の扱いがある。HTTP の仕様（RFC 9110）では、`q=0` は「受け取れない」という意味だ。`image/webp;q=0` と書いてくる相手に WebP を返すのは、名前が書いてあっても間違いになる。どのくらいのクライアントがこう送ってくるのかは分からないのだが、仕様で拒否と決まっている以上は従うことにした。

モジュールや Web サーバーの形態はプログラムの中で `Accept` を読むのだが、バッチ処理と監視サービスは、Web サーバーの設定で配信する。`imagenext-batch gen nginx` が出力する nginx の規則では、`q=0` の判定を正規表現で書いている。

```nginx
set $imagenext_webp "";
if ($http_accept ~* "image/webp(?![^,]*;\s*q=0(?:\.0*)?\s*(?:,|$))") {
    set $imagenext_webp ".webp";
}
```

`image/webp` のあと、次のカンマまでに `;q=0`（`q=0.0` や `q=0.000` を含む）が続く場合を除く、という意味だ。最初に公開した 0.1.0 のパッケージでは、この規則がマニュアルの例と食い違っていて、`q=0` を見ていなかった。自社のサーバーで試して見つけ、0.1.1 で規則を作り直した。

## AVIF と WebP の小さいほうを残す

方針（`policy`）は3つある。`webp`（既定）、`avif`、そして両方を作る `smallest` だ。

`smallest` では、WebP は常に残し、AVIF は WebP より小さいときだけ残す。AVIF を受け取れるブラウザは WebP も受け取れるので、AVIF が WebP より大きいなら、AVIF を返す理由がない。

一般に AVIF のほうが小さくなると言われるのだが、そうとも限らない。vigilante の 1,138 枚を `smallest` で変換すると、AVIF が WebP より大きくて採用しなかったものが 11 枚あった。ログから3枚を引く。

```text
convert.done  apple-touch-icon.png avif=rejected 54510→3375 (-93.8%) 200ms "larger than the webp" notes=DepthReduced
convert.done  apple-touch-icon.png webp=adopted 54510→3236 (-94.1%) 16ms notes=DepthReduced
convert.done  2026/1101com1/1101com1-thumbnail.png avif=rejected 105283→8376 (-92.0%) 193ms "larger than the webp"
convert.done  2026/1101com1/1101com1-thumbnail.png webp=adopted 105283→8206 (-92.2%) 34ms
convert.done  2026/asics1/asics1-thumbnail.jpg avif=rejected 33937→18804 (-44.6%) 193ms "larger than the webp" notes=ExifDropped
convert.done  2026/asics1/asics1-thumbnail.jpg webp=adopted 33937→17256 (-49.2%) 37ms notes=ExifDropped
```

11 枚は、記事の一覧に使う小さなサムネイルが 10 枚と、ホーム画面のアイコン（`apple-touch-icon.png`）が1枚だった。差は 139 バイトから 1,548 バイトで、大きくはない。それでも返すなら小さい方を返したい。

写真では逆になる。上の表の `ideamans-cover.jpeg` は AVIF が 95,282 バイト、WebP が 120,618 バイトで、AVIF を残した。

サイト全体では、同じ vigilante で比べた数字がある。

| 方針 | 次世代版を含めた合計 | 削減 | 最初の変換にかかった時間 |
| --- | ---: | ---: | ---: |
| `webp` | 141.6 MB → 27.4 MB | -80.7% | 1 分 22 秒 |
| `smallest` | 141.6 MB → 21.3 MB | -84.9% | 11 分 14 秒 |

AVIF を足すと 6 MB ほど軽くなる代わりに、変換の時間は8倍あまりになった。AVIF の符号化は CPU とメモリを多く使うので、既定は `webp` のままにしている。

### 大きさを比べられない設定だけの規則

困ったのは、設定だけで配信する規則だった。nginx の `try_files` はファイルがあるかどうかしか見られず、2つのファイルの大きさを比べることはできない。

```nginx
try_files /imagenext$uri$imagenext_avif /imagenext$uri$imagenext_webp $uri =404;
```

そこで、変換する側で AVIF を WebP より小さいときにしか置かないことにした。採用しなかった AVIF の代わりには、中身が空の印（`photo.jpg.avif.none`）を残す。規則は AVIF から順に試すので、「AVIF があれば AVIF」がそのまま「AVIF の方が小さければ AVIF」になる。モジュールや PHP 版も同じファイルを見て選ぶので、どの形態でも同じ画像が返る。

## Vary を付ける応答と付けない応答

同じ URL が相手によって違う中身を返すので、間にあるキャッシュには `Vary: Accept` で知らせる必要がある。付けないと、最初にキャッシュされた AVIF が、AVIF を表示できないブラウザにも返ってしまう。

image/next は、次世代版と、これから次世代版に変わりうるオリジナルには `Vary: Accept` を付ける。付けないのは、方針の求める形式がすべて「不採用」か「対象外」に決まったオリジナルだ。たとえば小さすぎて変換しなかった PNG は、相手を問わず同じ PNG を返す。キャッシュの側で `Accept` ごとに分けて持つ必要がない。

ただしこれはリクエストのたびに判断する形態（モジュール・PHP 版・Web サーバー）の話で、設定だけの規則はファイルの有無しか分からないので、対象の拡張子の応答すべてに `Vary: Accept` を付ける。上の表の JPEG にも付いているのはこのためだ。

:::warning nginx の add_header は location で上書きされる
`gen nginx` の規則は、画像の `location` の中で `add_header Vary Accept;` を書いている。nginx では、`location` に `add_header` が1つでもあると、`server` や `http` に書いた `add_header` はその `location` に引き継がれない。web-g6 では、共通の設定でハッシュ付きのファイルに `Cache-Control` を付けていて、画像の `location` ではそれが外れることになった。いまは対象のサイトにハッシュ付きの画像が無いので実害はないが、`server` で付けているヘッダーがある場合は、画像の `location` にも書き足す必要がある。
:::

## 既定で Cache-Control を付けない理由

image/next は、既定では `Cache-Control` を付けない。ファイルを配信する普通の Web サーバーと同じ振る舞いだ。キャッシュの期間を勝手に決めると、画像を差し替えたのにブラウザが古いものを使い続ける、といった形でサイトの振る舞いを変えてしまう。CDN を置いていない小さなサーバーなら、リクエストはどのみち毎回届く。

CDN やキャッシュ付きのリバースプロキシを前に置くときは事情が変わる。image/next はまだ変換していない画像へのリクエストに、まずオリジナルを返し、応答のあとで変換する。このオリジナルを CDN が自分の既定の期間（数時間のこともある）で持ってしまうと、変換が終わっても次世代版は届かない。

そこで、前にキャッシュがあるときは `short_cache` と `long_cache` の2つを設定してもらう。

| 応答 | 期間 | 目安 |
| --- | --- | --- |
| 変換を待っている間に返すオリジナル | `short_cache` | `"5s"` |
| 次世代版 | `long_cache` | `"1d"` |
| 別の形式を作っている間、設定の変更で作り直している間に返す次世代版 | `short_cache` | `"5s"` |
| これから変わらないオリジナル（次世代版を受け取れない相手、変換しない画像） | `long_cache` | `"1d"` |

変換を待っているオリジナルは数秒で捨てられ、次のリクエストで次世代版に置き換わる。片方だけ設定すると、もう片方が CDN の既定の期間になってしまうので、2つともそろえて設定する。

## CDN の前で気をつけること

CDN を使う場合は、CDN が `Vary: Accept` に従うか、`Accept` をキャッシュのキーに入れられる必要がある。マニュアルの「[CDN と Vary](https://imagenext.net/ja/guide/cdn)」から要点を引く。

- Cloudflare は、Pro 以上なら *Vary for Images* を有効にする。無料プランでは、画像のパスについて `Accept` をキャッシュキーに含める Cache Rule を作る
- Amazon CloudFront は、`Accept` の値がブラウザごとに細かく違うので、そのままキーにするとキャッシュが細かく分かれる。CloudFront Function で `image/avif,image/webp`・`image/webp`・空の3つに書き換えてから、キャッシュポリシーに加える
- どちらもできない CDN は、image/next では対象外にしている

もう1つ、動作を確かめるための `debug_header` は本番で有効にしない。`X-Imagenext: variant=webp` のようなヘッダーを付けるのだが、このヘッダーは `Vary` の対象にしていない。共有のキャッシュの前で付けると、別のリクエストへの判断が別の相手に届く。

自分のブラウザで振り分けを確かめるときは、以前に作った「[WebPやAVIFに対応していない旧ブラウザのふりをするChrome拡張機能](/posts/2025/next-gen-image-accept-controller.html)」で `Accept` を書き換えられる。

## まとめ

同じ URL で形式を変えるために、image/next は `Accept` に名前で書かれた `image/avif` と `image/webp` だけを数え、`q=0` は拒否として扱う。`smallest` では AVIF を WebP より小さいときだけ残すので、ファイルの有無しか見られない nginx の規則でも小さい方が返る。`Vary: Accept` は変わりうる応答にだけ付け、`Cache-Control` は既定で付けず、CDN を前に置くときにだけ短い期間と長い期間を設定してもらう。

自社のサイトに入れた手順は、ideaman's Blog の連載「image/next 導入記」に書いている。

- [image/next 導入記 (1) 自社のサーバーの6つのサイトを、6つの形態で次世代画像にした](https://blog.ideamans.com/2026/12/imagenext-web-g6-overview.html)
