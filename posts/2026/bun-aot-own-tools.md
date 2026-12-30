---
title: gridgramとchartjs2imgをBunのAOTで高速化する
description: 'Bun で作った CLI を AOT に切り替えた効果と、つまずいた点をまとめた。グラフ1枚の描画は 503ms から 116ms、図1枚は 90ms から 13ms に縮んだ。全例の出力を1バイト単位で比べて確かめた手順も書く。'
id: miyanaga
date: 2026-12-31 08:00:00
draft: true
categories:
  - development
  - technology
ogp: /ogp/2026/bun-aot-own-tools.jpg
---

Bun で書いた CLI を、シングルバイナリ（1つの実行ファイル）で配布している。図を描く gridgram と、Chart.js のグラフを画像にする chartjs2img である。使う人は、ランタイムを入れなくてもファイルを1つ置くだけで動かせる。

この2つを、Bun 1.5 の AOT コンパイラでビルドするように切り替えた。グラフ1枚の描画は 503 ms から 116 ms に縮み、出力は1バイトも変わらなかった。

<LinkCard href="https://github.com/ideamans/gridgram" title="ideamans/gridgram" description="グリッドベースの図を SVG・PNG に描画するライブラリと CLI" />

<LinkCard href="https://github.com/ideamans/chartjs2img" title="ideamans/chartjs2img" description="Chart.js のグラフをサーバー側で画像にする HTTP API・CLI・ライブラリ" />

[[toc]]

---

## なぜ AOT に挑戦したか

Bun のシングルバイナリは、これまでランタイムとソースコードを1つにまとめたものだった。動かすたびにソースを読み、解析してから実行する。この準備の時間は、コードが多いほど長くなる。

2026年12月に出た Bun 1.5 には、AOT（Ahead-of-Time、事前）コンパイラが入った。JavaScript や TypeScript を、ビルドのときに機械語まで変換しておく機能だ。起動時の解析が要らなくなる。

gridgram と chartjs2img は、AI エージェントに何度も呼び出されることを想定している。1回の起動が軽いほどありがたいので、AOT とは相性がよさそうだった。

気がかりは、AOT がまだ実験的な機能であることだ。背中を押してくれたのは、日頃お世話になっている Claude Code だった。Bun の [1.5 の発表記事](https://bun.com/1.5)によると、Claude Code は v2.1.339 で AOT に切り替え、メモリと CPU の使用量が 40% 減ったという。手元の 2.1.358 の実行ファイルを調べても、AOT でビルドしたときにだけできる機械語の領域が入っていた。毎日使っている道具がもう本番で使っているのなら、自社の OSS でも挑戦してみる価値がある。

小さなプログラムと約13万行の `tsc` でも、先に試している。`tsc --version` の時間は、同じ Bun 1.5 の従来方式の 48.5 ms から 11.5 ms に縮んだ。仕組みの違いや Deno・Node.js との比較は、[Bun 1.5のAOTコンパイラでシングルバイナリはどう変わるか](/posts/2026/bun-aot-single-binary.html)に書いた。

## 結果

それまでの配布版は、Bun 1.3.0 の従来方式で作っていた。Apple M4 Pro の macOS で、起動から終了までの中央値を比べた。

| 処理 | 1.3.0 従来方式 | 1.5.0 AOT | メモリ |
| --- | ---: | ---: | ---: |
| gridgram で図を1つ SVG に | 89.8 ms | **13.0 ms** | 86 → 32 MB |
| gridgram で図を1つ PNG に | 178.2 ms | **92.5 ms** | 140 → 85 MB |
| chartjs2img でグラフを1つ PNG に | 502.7 ms | **115.5 ms** | 173 → 108 MB |

![1回の描画にかかる時間。gridgramのSVGは89.8msから13.0ms、PNGは178.2msから92.5ms、chartjs2imgのPNGは502.7msから115.5msに縮んだ](/posts/2026/bun-aot-own-tools/time.png)

この記事のグラフは、AOT でビルドした chartjs2img で描いている。

chartjs2img の差が大きいのは、Chart.js と10種類のプラグインを毎回読み込むからだと見ている。AOT では、その解析がビルドのときに済んでいる。

chartjs2img まで動いたのには驚いた。中で動いているのは、ブラウザ向けに書かれた Chart.js とプラグインである。`window` などブラウザの機能の一部を代用品で補い、Chrome と同じ描画エンジンの Skia で絵にしている。AOT に向けて書かれたわけではないコードの集まりが、まとめて機械語になり、1つの実行ファイルで同じグラフを描く。

ただし、軽くなったのは時間とメモリで、ファイルの大きさは別だ。

| バイナリ | 1.3.0 従来方式 | 1.5.0 AOT |
| --- | ---: | ---: |
| gridgram（macOS arm64） | 63.9 MB | 72.1 MB |
| gridgram（Linux amd64） | 108.5 MB | 89.5 MB |
| chartjs2img（macOS arm64） | 85.8 MB | 99.1 MB |
| chartjs2img（Linux amd64） | 140.3 MB | 123.4 MB |

![バイナリのファイルサイズ。macOSではAOTのほうが大きく、LinuxではAOTのほうが小さい](/posts/2026/bun-aot-own-tools/size.png)

macOS では1割あまり増え、Linux では1〜2割減った。Bun 本体が 1.3 から 1.5 で大きくなったためだ。同じ20行ほどのプログラムを macOS の従来方式でビルドすると、1.3.14 では 63.4 MB、1.5.0 では 139.5 MB になる。AOT はそこから大きく削ってくれるが、古い版から移るときは差し引きで増えることもある。

## 実験的な機能をどう確かめたか

Claude Code で動いていても、自分のツールで動くとは限らない。起動したというだけでは採用できない。そこで、リポジトリにある例を全部描かせ、出力を比べた。

- **gridgram**: 53例を、SVG と PNG の両方で
- **chartjs2img**: 35例を、PNG と JPEG の両方で。ブラウザ（Chromium）で描くエンジンと HTTP サーバーも、1件ずつ試した

結果は、すべて一致した。PNG と SVG のどちらも、従来方式の出力と同じバイト列だった。

AOT はクロスコンパイルができないので、OS ごとの確認も要る。この比較をスクリプトにして、Linux の amd64・arm64、macOS、Windows の4つの環境の CI で回すようにした。Bun の版を上げるときも、この比較が通るかどうかで決められる。

## つまずいたところ

### ディスクから読み込むコードはそのままでは動かない

gridgram は PNG を描くときに、画像処理ライブラリの sharp をダウンロードして読み込む。バイナリに含めると大きくなるので、初回だけ取りに行く作りだ。

AOT のバイナリは、ビルドのときに見つからなかったコードを実行しない。SVG は描けるのに、PNG だけがエラーになった。

```bash
bun build --compile --aot --aot-allow-code-from-disk \
  --external sharp --external '@img/*' src/cli/gg.ts --outfile gg
```

`--aot-allow-code-from-disk` を付けると動いた。設定ファイル `gridgram.config.ts` を読む処理も、これで動く。

実はこの部分は、以前から悩みの種だった。Bun 1.3.1 以降の従来方式では sharp の依存パッケージを見つけられず、ずっと 1.3.0 に固定していた。AOT に切り替えたことで、Bun の版を上げられるようになった。

### `bun compile` が別のものを実行する

`bun compile` は AOT でビルドするコマンドだが、`package.json` に `compile` というスクリプトがあると、そちらが動く。gridgram がまさにそうだった。`bun build --compile --aot` と書けば確実だ。

## ついでに解消したこと

切り替えの過程で、いくつかの不具合や制限も解消した。たとえば chartjs2img では、従来方式でだけ起きるエラーを避けるために venn 図を少し粗く描いていたが、AOT では起きないので制限を外せた。

## AOT を試すときの順番

同じように Bun のツールを配布している人には、次の順番を勧める。

1. `bun build --compile --aot` でビルドし、警告を読む。ディスクから読み込むコードがあれば、ここで分かることが多い
2. 手持ちの例やテストの入力を全部流し、従来方式の出力と比べる
3. 配布する OS ごとの環境で、2 を自動で回す
4. OS ごとの環境を用意できないなら、起動時の解析だけを省く `--bytecode` にする

手間がかかるのは 2 と 3 だが、実験的な機能を安心して使うには欠かせない。
