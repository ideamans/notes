---
title: Bun 1.5のAOTコンパイラでシングルバイナリはどう変わるか
description: 'Bun 1.5 の AOT コンパイラで何がどれだけ変わるのかを実測した。13万行の tsc の起動は 48.5ms から 11.5ms に縮んだ。Claude Code も採用したこの実験的な機能を、従来方式や Deno・Node.js と比べる。'
id: miyanaga
date: 2026-12-30 15:30:00
categories:
  - development
  - technology
ogp: /ogp/2026/bun-aot-single-binary.jpg
---

Claude Code を愛用している関係で、JavaScript のランタイムも Node.js から Bun に移行しつつある。

Bun には、プログラムをシングルバイナリ（1つの実行ファイル）にまとめる機能がある。Go や Rust のようなコンパイル型の言語でなくても、受け取った人はランタイムを入れずに、ファイルを1つ置くだけで使える。この機能には以前から関心があり、実際に Bun で書いた CLI をシングルバイナリで配布している。公開しているものでは、図を描く gridgram と、Chart.js のグラフを画像にする chartjs2img がそうだ。

<LinkCard href="https://github.com/ideamans/gridgram" title="ideamans/gridgram" description="グリッドベースの図を SVG・PNG に描画するライブラリと CLI" />

<LinkCard href="https://github.com/ideamans/chartjs2img" title="ideamans/chartjs2img" description="Chart.js のグラフをサーバー側で画像にする HTTP API・CLI・ライブラリ" />

2026年12月に出た Bun 1.5 には、AOT（Ahead-of-Time、事前）コンパイラが入った。JavaScript や TypeScript を、ビルドのときに機械語まで変換してしまう機能である。

まだ実験的な機能だが、日頃お世話になっている Claude Code は、もう AOT でビルドして配布されている。Bun の [1.5 の発表記事](https://bun.com/1.5)によると、v2.1.339 で切り替えたそうだ。手元の 2.1.358 の実行ファイルを調べても、AOT でビルドしたときにだけできる機械語の領域が入っていた。

毎日使っている道具がそうなら、自社の OSS でも挑戦してみる価値がある。その前に、AOT で何がどれだけ変わるのかを測ってみた。Deno や Node.js の似た機能とも比べている。

[[toc]]

---

## 結論

- **小さなプログラムでは、AOT で縮むのはサイズだけだった。** 起動の速さは Bun 1.5 の従来方式と変わらない
- **コードが多いと起動が速くなる。** ただし、その大半は AOT でなく `--bytecode` でも得られる
- **Deno と Node.js にもシングルバイナリの機能はある。** 公式の文書を見た範囲では、どちらも機械語までは事前コンパイルしない
- AOT はまだ実験的な機能で、クロスコンパイルもできない

## Bun の3つの方式

Bun のシングルバイナリには3つの作り方がある。違いは、どこまでをビルドのときに済ませるかだ。

```bash
bun build --compile app.ts              # 従来方式
bun build --compile --bytecode app.ts   # バイトコードも埋め込む
bun compile app.ts                      # AOT（bun build --compile --aot の短縮形）
```

| 方式 | ビルド時に済ませること | 実行時にすること |
| --- | --- | --- |
| 従来方式 | ファイルを1つにまとめる | 構文解析、バイトコードの生成、解釈実行、よく動く関数の JIT コンパイル |
| `--bytecode` | バイトコードの生成まで | 解釈実行、よく動く関数の JIT コンパイル |
| AOT | 機械語の生成まで | 機械語をそのまま実行 |

バイトコードは、JavaScript エンジンの内部で使う中間命令である。`--bytecode` は起動時の準備を省くだけで、動き出した後の仕組みは従来方式と同じだ。AOT は JIT コンパイラを使わず、ビルド時に作った機械語だけで動く。

[AOT の公式ドキュメント](https://bun.com/docs/compiler/aot)によると、コンパイラは TypeScript の型を手がかりに機械語を作る。型が付いていればプロパティの位置が決まるので、Go や Rust の構造体のように固定の位置から読める。反対に、型の無い JavaScript は JIT より遅くなることもあるという。

## 測り方

Apple M4 Pro の macOS で、次の2つを測った。

| 題材 | 内容 | 見たいこと |
| --- | --- | --- |
| HTTP | JSON を GET し、集計して POST する20行ほどのプログラム | 小さいプログラムでの差 |
| tsc | TypeScript 5.9.3 の `tsc --version`。約13万行 | コードが多いときの起動 |

時間は、プロセスを起動してから終了するまでの中央値である。HTTP の相手は同じ Mac で動かしたサーバーなので、回線の影響は入っていない。方式の順番を毎回入れ替えながら、1つずつ実行した。回数は HTTP が50回、tsc が25回だ。

使った版は Bun 1.3.14 と 1.5.0、Deno 2.9.10、Node.js 26.13.0、pkg 6.27.0（中身は Node.js 24）、Go 1.27.3 である。

## Bun の従来方式と AOT

### 小さいプログラムではサイズが縮む

HTTP のプログラムの結果はこうなった。

| 方式 | サイズ | gzip 後 | 時間 | メモリ |
| --- | ---: | ---: | ---: | ---: |
| 1.3.14 従来方式 | 63.4 MB | 23.9 MB | 14.5 ms | 26.9 MB |
| 1.5.0 従来方式 | 139.5 MB | 68.7 MB | 9.4 ms | 10.8 MB |
| 1.5.0 従来方式 + `--trim` | 71.5 MB | 31.6 MB | 10.9 ms | 10.8 MB |
| 1.5.0 `--bytecode` | 139.5 MB | 68.7 MB | 9.4 ms | 10.4 MB |
| 1.5.0 AOT | 53.8 MB | 24.5 MB | 9.6 ms | 13.3 MB |
| 1.5.0 AOT + `--trim` | **28.3 MB** | **12.1 MB** | 10.1 ms | 13.1 MB |

![HTTPのプログラムのファイルサイズ。1.5.0の従来方式は139.5MB、AOTは53.8MB、AOTと--trimの組み合わせは28.3MB](/posts/2026/bun-aot-single-binary/http-size.png)

1.5.0 どうしで比べると、時間はどれもほぼ同じだ。20行のプログラムは構文解析が一瞬で終わるので、事前に済ませても縮む余地が無い。

一方、サイズは大きく違う。`--trim` は、使っていない Bun や Node.js の API を取り除くオプションで、AOT と組み合わせると従来方式の約5分の1になった。

### 従来方式が2倍に膨らんだ理由

気になったのは、従来方式が 1.3.14 の 63.4 MB から 1.5.0 で 139.5 MB へ膨らんだことだ。

従来方式は、`bun` コマンドの実行ファイルを丸ごとコピーして、そこに自分のコードを付け足す。その `bun` コマンドに、ESLint に当たる `bun lint`、Prettier に当たる `bun fmt`、型検査の `bun check`、そして AOT コンパイラが加わった。[サイズの公式ドキュメント](https://bun.com/docs/compiler/size)によると、macOS の arm64 版では `bun lint` だけで約 12 MB、AOT コンパイラで約 9 MB ある。配布するプログラムには要らない開発ツールまで、一緒に入ってしまうわけだ。

従来方式のままでも、`--trim` を付ければ 71.5 MB まで戻る。

### コードが多いと起動が縮む

tsc では、時間にもはっきり差が出た。

| 方式 | サイズ | 時間 | メモリ |
| --- | ---: | ---: | ---: |
| 1.3.14 従来方式 | 69.2 MB | 63.0 ms | 57.0 MB |
| 1.5.0 従来方式 | 145.3 MB | 48.5 ms | 33.8 MB |
| 1.5.0 `--bytecode` | 153.8 MB | 13.8 ms | 25.5 MB |
| 1.5.0 AOT | 81.3 MB | **11.5 ms** | 22.2 MB |

![tsc --versionの時間。1.5.0の従来方式は48.5ms、--bytecodeは13.8ms、AOTは11.5ms](/posts/2026/bun-aot-single-binary/tsc-time.png)

13万行を起動のたびに解析する手間が消えた分だ。ただ、`--bytecode` でも同じ手間が省けるので、AOT との差は 2 ms ほどしかない。起動を速くしたいだけなら、`--bytecode` で足りる。

## Deno と Node.js のシングルバイナリ

### Deno は専用の小さなランタイムを使う

Deno には [`deno compile`](https://docs.deno.com/runtime/reference/cli/compile/) がある。

```bash
deno compile --allow-net client.ts
```

プログラムは、`denort` という同梱専用のランタイムに埋め込まれる。開発用のコマンドを除いた小さな Deno なので、Bun の従来方式のように開発ツールを抱え込まない。クロスコンパイルもできる。

最近の版では、JavaScript エンジンを V8 から QuickJS に替える `--engine quickjs` も選べる。QuickJS は JIT を持たない小さなエンジンで、サイズが縮む代わりに実行は遅くなる。こちらは実験的な機能だ。

### Node.js は純正の SEA と npm の pkg

Node.js の純正の機能は [Single executable applications](https://nodejs.org/api/single-executable-applications.html)、略して SEA である。以前はファイルの埋め込みに別のツールが要ったが、25.5.0 で入った `--build-sea` を使えば1回のコマンドで作れる。

```bash
echo '{ "main": "client.mjs", "mainFormat": "module", "output": "client" }' > sea.json
node --build-sea sea.json
codesign --sign - client   # macOS では署名が要る
```

埋め込めるスクリプトは基本的に1つなので、TypeScript や複数のファイルは、先に esbuild などでまとめておく。`useCodeCache` を有効にすると、V8 のコンパイル結果も一緒に埋め込める。Bun の `--bytecode` に近い機能だ。

npm では `pkg` が長く使われてきた。元の [vercel/pkg](https://github.com/vercel/pkg) は開発を終えていて、いまはフォークの [yao-pkg/pkg](https://github.com/yao-pkg/pkg) が活発に更新されている。

### 同じプログラムで比べる

HTTP のプログラムを、それぞれでビルドした。目安として Go でも同じ処理を書いている。

| 方式 | サイズ | gzip 後 | 時間 | メモリ |
| --- | ---: | ---: | ---: | ---: |
| Bun 1.5 AOT + `--trim` | 28.3 MB | 12.1 MB | 10.1 ms | 13.1 MB |
| Bun 1.5 AOT | 53.8 MB | 24.5 MB | 9.6 ms | 13.3 MB |
| Deno（V8） | 70.8 MB | 30.0 MB | 18.6 ms | 34.4 MB |
| Deno（QuickJS） | 37.4 MB | 17.0 MB | 66.8 ms | 37.2 MB |
| Node.js SEA | 145.7 MB | 43.9 MB | 48.9 ms | 67.2 MB |
| pkg | 67.7 MB | 23.7 MB | 50.9 ms | 54.8 MB |
| Go | 6.3 MB | 2.6 MB | 5.6 ms | 11.4 MB |

![HTTPのプログラムのサイズと時間の散布図。左下にあるのはGoとBunのAOTで、Node.js SEA・pkg・DenoのQuickJSは時間が長い](/posts/2026/bun-aot-single-binary/http-compare.png)

tsc も並べる。

| 方式 | サイズ | 時間 | メモリ |
| --- | ---: | ---: | ---: |
| Bun 1.5 AOT | 81.3 MB | 11.5 ms | 22.2 MB |
| Bun 1.5 `--bytecode` | 153.8 MB | 13.8 ms | 25.5 MB |
| Node.js SEA + `useCodeCache` | 153.3 MB | 38.9 ms | 74.3 MB |
| pkg | 73.8 MB | 46.8 ms | 63.9 MB |
| Node.js SEA | 151.9 MB | 70.6 ms | 85.7 MB |
| Deno（V8） | 77.0 MB | 79.8 ms | 78.4 MB |
| Deno（QuickJS） | 43.6 MB | 353.5 ms | 142.5 MB |

![tsc --versionの時間の比較。BunのAOTが11.5msで最も短く、DenoのQuickJSが353.5msで最も長い](/posts/2026/bun-aot-single-binary/tsc-compare.png)

Deno や Node.js と比べると、Bun の AOT は時間とメモリの両方が小さかった。Node.js は小さいプログラムでも 50 ms 近くかかるが、`useCodeCache` はコードが多いときによく効いている。

それでも、Go にはサイズで大きな差がある。JavaScript のシングルバイナリが Go に並んだとは言えないが、起動とメモリはかなり近づいた。

## Rust や Go のライブラリも埋め込める

AOT のバイナリからも、`bun:ffi` で C の呼び出し規約に従うライブラリを呼べる。Rust と Go で作った共有ライブラリを埋め込んでみた。

```ts
import { dlopen } from 'bun:ffi'
import rustLib from './libadd_rs.dylib' with { type: 'file' }
import goLib from './libmul_go.dylib' with { type: 'file' }

const rust = dlopen(rustLib, { rust_add: { args: ['i32', 'i32'], returns: 'i32' } })
const go = dlopen(goLib, { go_mul: { args: ['i32', 'i32'], returns: 'i32' } })
console.log(rust.symbols.rust_add(2, 3), go.symbols.go_mul(6, 7)) // 5 42
```

`with { type: 'file' }` と書いたファイルは、実行ファイルの中に入る。元のライブラリを別の場所へ移しても、1つのファイルだけで動いた。

ただし `bun:ffi` は、[公式ドキュメント](https://bun.com/docs/runtime/ffi)が本番で頼らないよう注意している実験的な機能だ。安定した方法としては Node-API のモジュールが勧められている。

## 使う前に知っておきたいこと

- **クロスコンパイルできない。** AOT は、ビルドした OS と CPU のバイナリしか作れない。複数の OS に配布するなら、OS ごとにビルド環境が要る。`--bytecode` と `--trim` の組み合わせなら、Mac から Linux 向けにもビルドできた
- **ビルドのときに見つからなかったコードは、実行時に読み込めない。** ディスク上の設定ファイルやプラグインを読み込むプログラムでは、`--aot-allow-code-from-disk` を付ける
- **型エラーがあるとビルドが止まる。** `bun run` は型を無視するが、AOT は型を使うので見逃さない
- **`package.json` に `compile` というスクリプトがあると、`bun compile` はそちらを実行する。** `bun build --compile --aot` と書けば避けられる
- **`--bytecode` でトップレベルの `await` を使うなら、`--format=esm` が要る**

## どれを選ぶか

| 状況 | 選ぶもの |
| --- | --- |
| いろいろな OS 向けに、1台でまとめてビルドしたい | Bun の `--bytecode` + `--trim`、または Deno |
| すぐ終わる CLI を小さく速くしたい | Bun の AOT |
| Node.js から離れられない | SEA。コードが多いなら `useCodeCache` を付ける |
| サイズが何より大事 | Go や Rust |

今回測ったのは、起動してすぐ終わる処理だけである。長く動くサーバーや重い計算では、実行中の値を見て最適化する JIT のほうが有利になる場面もあるだろう。

長く動くプログラムの例としては、Claude Code がある。発表記事によると、AOT に切り替えてメモリと CPU の使用量が 40% 減ったという。これは公式の数字で、手元では確かめていない。それでも、これだけ広く使われている道具が本番で使っている事実は心強い。

AOT は、JavaScript のシングルバイナリの弱点だった起動の重さをかなり軽くしてくれる。実験的な機能ではあるが、gridgram や chartjs2img のように AI エージェントが何度も呼び出す CLI には、試す価値が十分にある。この2つを AOT に切り替えた結果は、<SeriesRef url="/posts/2026/bun-aot-own-tools.html">gridgramとchartjs2imgをBunのAOTで高速化する</SeriesRef>に書く。
