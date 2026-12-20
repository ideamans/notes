---
title: 詳説 image/next (4) PHPから変換プログラムを安全に起動する
description: image/next の PHP 版は、応答を返したあとで同梱の変換プログラムを起動する。画像のパスはリクエストから来るので、コマンドラインには載せず、乱数の名前のファイルに書いて標準入力で渡すことにした。同時に動かす数の枠と、管理画面のトークンをハッシュだけで持つ理由も書いた。
id: miyanaga
date: 2027-01-08 08:00:00
draft: true
categories:
  - image-fitness
  - development
  - technology
ogp: /ogp/2027/imagenext-php-safe-spawn.jpg
---

私は以前、PHP だけで画像を WebP に変換して配信する「PHPWebP」という製品を作っていた。そのときに決めたことの1つに、リクエストから来た文字列をコマンドラインに渡さない、というものがある。image/next の PHP 版でも、この決まりをそのまま守ることにした。

image/next の PHP 版は、`.htaccess` と PHP が使えるレンタルサーバー向けの形態だ。自社のサイト（B2Bトップページ研究）では、レンタルサーバーに見立てた Apache 2.4 と PHP 8.3 の環境に、ファイルを置いてブラウザの設定のページを開くだけで導入した。431 枚の画像は 70.2 MB から 21.8 MB になった（-68.9%）。この記事は、そのとき PHP の中で何をしているか、なぜそうしたかのメモである。

<LinkCard href="https://b2b-top.whitepapers.ideamans.com/" title="B2Bトップページ研究" description="B2B SaaS 62サイトのトップページ構成の調査。image/next は PHP の形態で、WebP を配信している" image="https://thumbnail.ideamans.com/v1/shot?h=750&k=ideamans&sig=jx_COGI4zErSmoCKNiGvrfayVdJOWnt273QwACuOA6U&url=https%3A%2F%2Fb2b-top.whitepapers.ideamans.com%2F&w=1200" />

<LinkCard href="https://imagenext.net/ja/php/" title="image/next の PHP 版（imagenext-php）" description="Apache の .htaccess と PHP が使えるレンタルサーバーで、画像を WebP・AVIF で配信する形態" />

<SeriesNav id="imagenext" />

[[toc]]

---

## PHP 版の動き

![B2Bトップページ研究（b2b-top.whitepapers.ideamans.com）のトップページ。調査したサイトのトップページのスクリーンショットを多く載せていて、画像は431枚ある](https://thumbnail.ideamans.com/v1/shot?h=750&k=ideamans&sig=jx_COGI4zErSmoCKNiGvrfayVdJOWnt273QwACuOA6U&url=https%3A%2F%2Fb2b-top.whitepapers.ideamans.com%2F&w=1200)

画像のリクエストは、`.htaccess` の規則ですべて `imagenext.php` に渡る。`imagenext.php` はオリジナルと次世代版の更新時刻を比べる。ブラウザの受け取れる次世代版があればそれを、なければオリジナルを返す。

次世代版がまだ無い画像なら、オリジナルを返したあとで、その画像を変換するために同梱の `imagenext-batch` を起動する。PHP が画像をデコードしたり符号化したりすることはない。変換は zip に入っているプラットフォームごとのバイナリが行う。

設定のページは、このサーバーで PHP 版が動くかどうかを最初に確かめる。プログラムを起動できるか（`proc_open`）、応答のあとで変換を始められるか、といった項目だ。

<img src="/posts/2027/imagenext-php-safe-spawn/setup-checks.webp" alt="image/next の PHP 版の設定のページ。config.php、imagenext/.htaccess、.state と cache への書き込み、PHP からプログラムを起動（proc_open）、同梱の変換プログラム、open_basedir、応答のあとの変換、配信、空き容量の10項目すべてにチェックが付いている" width="1200" height="1136" />

## 変換する画像のパスはリクエストから来る

変換プログラムに渡すのは「どの画像を変換するか」で、それはリクエストの URL から決まる。つまり、外から誰でも好きな文字列を送り込める。

これをコマンドラインの引数にすると、シェルの記号を含むパスでコマンドを差し込まれるおそれがある。引用符で囲めば防げる、というのが普通の考え方で、最初の版も自前の関数で引用符を付けて `--` のあとに渡していた。

それでもやめたのは、引用符の付け方が環境に左右されることを、実際に踏んでいたからだ。PHP の `escapeshellarg()` は、ロケールが C のまま起動された php-fpm（RHEL 系でよくある）では、文字として正しくないバイトを捨ててしまう。`日本語.jpg` というファイル名が、変換プログラムには `.jpg` として届いた。これは安全の問題というより正しさの問題なのだが、引用の処理に頼る限り、こういう環境の差をすべて把握していないといけない。

そこで、公開の前に、リクエストから来た文字列はたとえ引用符で囲んでもコマンドラインに載せない、と決め直した。PHPWebP と同じ決まりである。

## パスはファイルに書いて標準入力で渡す

変換する画像のパスは、状態のディレクトリ（`imagenext/.state`）の下に乱数の名前のファイルを作って書く。

```php
$file = $dir . '/' . bin2hex(random_bytes(16)) . '.req';
$fh = @fopen($file, 'x');
if ($fh === false) {
    return null;
}
$ok = fwrite($fh, $rel . "\n") === strlen($rel) + 1;
```

名前は 16 バイトの乱数で、`fopen` の `'x'` で「無ければ作る、あれば失敗する」として開く。中身はパスが1行だけだ。

起動するコマンドはこうなる。

```php
$cmd = '{ rm -f ' . inx_sh_quote($stdinFile) . '; exec nohup ' . $prog . '; } <' . inx_sh_quote($stdinFile)
    . ' >/dev/null 2>>' . inx_sh_quote($errFile) . ' &';
```

`$prog` は `imagenext-batch convert --config <.state>/effective.toml --stdin` で、変換プログラムの場所も設定ファイルの場所も、`imagenext.php` が自分の置き場所から作ったパスだ。コマンドラインに並ぶのは、決まった語と、スクリプトが作ったパスだけになる。

シェルは、まずこのファイルを標準入力として開き、開いた直後にファイルを消してから、変換プログラムに置き換わる。変換プログラムは標準入力からパスを読む。起動に失敗して消えずに残ったファイルは、1時間たったら次の起動のときに片付ける。

```d2 alt="ブラウザのリクエストから決まった画像のパスは、imagenext.php が .state/requests の乱数の名前のファイルに書く。シェルはそのファイルを標準入力として開いて消し、imagenext-batch convert --stdin が標準入力からパスを読む。コマンドラインには決まった語とスクリプトが作ったパスだけが並ぶ"
browser: ブラウザ
php: imagenext.php
req: ".state/requests/\n<乱数>.req" {shape: page}
sh: シェル
batch: "imagenext-batch convert\n--config … --stdin"

browser -> php: "GET /img/a.jpg"
php -> req: パスを1行書く
php -> sh: "決まった語と\n作ったパスだけ"
req -> sh: 標準入力として開いて消す
sh -> batch: 標準入力
```

変換プログラムの側も、標準入力を信用していない。読むのは 1 MiB までで、UTF-8 でなければエラーにし、1行を1つのパスとして扱う。テストには、こういう行を混ぜている。

```rust
let got = read_paths(&b"img/a.jpg\r\n\nimg/b c.png\n'; rm -rf /\n"[..]).unwrap();
assert_eq!(got, ["img/a.jpg", "img/b c.png", "'; rm -rf /"]);
```

`'; rm -rf /` は、ただの変なファイル名として読まれる。そのあと、ドキュメントルートの中にある画像かどうかを確かめる段階で、そんなファイルは無いので変換されずに終わる。

## 応答を返してから変換する

変換を始めるのは、ブラウザへの応答を送り終えてからだ。

```php
function inx_finish_response()
{
    ignore_user_abort(true);
    if (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request();
        return;
    }
    if (function_exists('litespeed_finish_request')) {
        litespeed_finish_request();
        return;
    }
    while (ob_get_level() > 0 && @ob_end_flush()) {
    }
    flush();
}
```

PHP-FPM なら `fastcgi_finish_request()`、LiteSpeed なら `litespeed_finish_request()` で接続を閉じ、どちらも無ければ出力を流し切る。そのあとで変換プログラムを `nohup` とバックグラウンドで起動するので、ブラウザは変換を待たない。最初のリクエストにはオリジナルが返り、次のリクエストから次世代版が返る。

レンタルサーバーによっては、プログラムを起動する関数が禁止されている。`proc_open`・`exec`・`shell_exec`・`popen` の順に使えるものを探し、どれも使えなければ、応答のあとの変換はあきらめる。その場合は cron か、CGI と Web cron で変換してもらう（`'background' => 'off'`）。設定のページは、どれが使えるかと、cron に書く1行を表示する。

## 同時に動かすのは jobs 個まで

画像の多いページを開くと、数十の画像のリクエストがほぼ同時に届く。そのたびに変換プログラムを起動すると、レンタルサーバーのプロセスの制限やメモリをすぐに使い切る。

そこで、同時に動かす変換を `jobs` 個（既定 1）に絞っている。状態のディレクトリに `slots/0.lock` のような枠のファイルがあり、変換プログラムは空いている枠を取ってから変換する。`imagenext.php` は起動する前に枠を見て、

- 同じ画像を変換中なら、何もしない
- 枠がすべて埋まっていれば、何もしない
- 空きがあれば起動する

という判断をする。順番待ちの列（キュー）は持たない。持つには、列を処理する常駐プログラムが要るからだ。埋まっていて起動しなかった画像は、次にその画像へのリクエストが来たときに改めて変換を試みる。枠のファイルは変換中に時刻を更新していて、5分更新されなければ、止まったものとみなして次の変換が引き継ぐ。

起動する前には、ディスクの空き（`min_free`、既定 1GB）も確かめる。

既存の画像を一度に変換するには、設定のページの「今すぐ変換」を使う。PHP の実行時間の制限に引っかからないよう、`imagenext-batch run` を 20 秒ずつに区切って呼ぶ。B2Bトップページ研究の 431 枚は、20 秒を3回と 10 秒で終わった。

## 管理画面のトークンはハッシュだけを置く

設定のページと状況のページには、トークンでログインする。

最初に `imagenext.php?setup` を開くと、32 バイトの乱数からトークンを作り、そのトークンと、`config.php` に書く1行を表示する。

```php
'admin_token_sha256' => '<トークンの SHA-256>',
```

サーバーに置くのは、このハッシュだけだ。トークンそのものは利用者が控えておく。ログインでは、入力されたトークンの SHA-256 を `hash_equals()` で比べる。トークンは 32 バイトの乱数なので、ハッシュからトークンを割り出されることは考えなくてよい。

ログインしたあとのクッキーは、有効期限と、そのハッシュを鍵にした HMAC で作る。期限は 12 時間で、`HttpOnly` と `SameSite=Strict` を付けている。ハッシュはこの署名の鍵にもなっているので、PHP 版が状態のディレクトリに書き出す設定（`effective.toml`）には含めない。そこに写しを置くと、トークンを持っているのと同じことになる。

`config.php` そのものへのリクエストは、`imagenext/.htaccess` で拒否している。この `.htaccess` は、`imagenext.php` と次世代版の `.webp`・`.avif` だけを通し、残りはすべて拒否する。`.htaccess` が読まれないサーバーでも、`config.php` は PHP として実行されるだけで、何も出力しない。

トークンの誤りは、接続元ごとに 10 分で 10 回までにしている。接続元はアドレスのハッシュで数え、IPv6 は /64 ごとにまとめる。推測を試みる訪問者がいても、管理者まで締め出されることはない。

自社のサイトで試して1つ分かったことがある。管理画面を閉じようとして `admin_token_sha256` を空にすると、設定の誤りとして扱われ、画像の変換と配信まで止まって、オリジナルだけを返すようになる。管理画面を閉じたいときは、空にせず新しいハッシュで置き換えて、そのトークンを捨てる。B2Bトップページ研究は今、捨てたトークンのハッシュで動いている。このことはマニュアルにも書き足した。

## まとめ

image/next の PHP 版は、画像のリクエストに応答したあとで、同梱の変換プログラムを起動する。変換する画像のパスはリクエストから来るので、引用符で囲んでもコマンドラインには載せず、乱数の名前のファイルに書いて標準入力として渡している。同時に動かす変換は枠で `jobs` 個に絞り、空きが無ければキューを持たずに次のリクエストを待つ。管理画面のトークンは、サーバーにはハッシュだけを置いている。

PHP 版の仕様は、マニュアルの [PHP 版](https://imagenext.net/ja/php/)と[セキュリティ](https://imagenext.net/ja/operations/security)にある。自社のサイトに入れた手順は、ideaman's Blog の連載「image/next 導入記」に書いている。

- [image/next 導入記 (1) 自社のサーバーの6つのサイトを、6つの形態で次世代画像にした](https://blog.ideamans.com/2026/12/imagenext-web-g6-overview.html)
