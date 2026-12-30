// 連載（シリーズ）の定義。記事間の相互リンクは .vitepress/theme/SeriesNav.vue が
// ここを読んで描く。記事側に一覧を持たせない。
//
// date は日本時間。公開前の記事は「（M月D日公開予定）」としてリンクにならない。
// 予約公開は毎朝8:00の GitHub Actions が行うので、date の時刻は8:00以前にしておく
// （そうしないと、公開された当日のビルドでまだ未公開と判定される）。

export interface SeriesPost {
  /** 公開URL。cleanUrls: false なので .html まで含める */
  url: string
  title: string
  /** 'YYYY-MM-DD HH:mm'（日本時間）。記事の frontmatter の date とそろえる */
  date: string
}

export interface Series {
  id: string
  /** 連載名。ブロックの見出しに出る */
  title: string
  /** 連載の説明。見出しの下に1段落 */
  description: string
  posts: SeriesPost[]
}

export const series: Series[] = [
  {
    // 連載ではなく、相互にリンクするだけの2本。<SeriesNav> は置かず、
    // 2本目が公開されるまで <SeriesRef> をリンクにしないためだけに登録している。
    id: 'bun-aot',
    title: 'Bun の AOT',
    description: '',
    posts: [
      { url: '/posts/2026/bun-aot-single-binary.html', title: 'Bun 1.5のAOTコンパイラでシングルバイナリはどう変わるか', date: '2026-12-30 15:30' },
      { url: '/posts/2026/bun-aot-own-tools.html', title: 'gridgramとchartjs2imgをBunのAOTで高速化する', date: '2026-12-31 08:00' }
    ]
  },
  {
    id: 'imagenext',
    title: '連載「詳説 image/next」',
    description: '小規模サイトの画像を、サイトはそのままでWebP・AVIFに変換して配信するオープンソース「image/next」を、作った側から解説する連載。自社のサーバーで動かして分かったことを数字つきで書く。導入の手順は、ideaman\'s Blogの連載「image/next 導入記」で書いている。',
    posts: [
      { url: '/posts/2026/imagenext-deploy-restamp.html', title: 'デプロイのたびに全画像を変換し直していた問題', date: '2026-12-23 08:00' },
      { url: '/posts/2026/imagenext-accept-vary.html', title: '同じURLで画像の形式を変えるためのAcceptとVary', date: '2026-12-24 08:00' },
      { url: '/posts/2026/imagenext-images-not-to-convert.html', title: '変換しないほうがよい画像', date: '2026-12-25 08:00' },
      { url: '/posts/2026/imagenext-php-safe-spawn.html', title: 'PHPから変換プログラムを安全に起動する', date: '2026-12-26 08:00' }
    ]
  },
  {
    id: 'mtb',
    title: '連載「詳説 mtb」',
    description: 'Movable TypeをAIエージェントに操作させるCLI「mtb」を、作った側から解説する連載。なぜData APIか、コンテキストをどう節約するか、1.0で何を約束するか。実際に動かしてみる話は、ideaman\'s Blogの連載「mtbを試す」で書いている。',
    posts: [
      { url: '/posts/2026/mtb-data-api-for-ai-agents.html', title: 'AIエージェントにMovable Typeを操作させるなら、Data APIを使う', date: '2026-12-17 08:00' },
      { url: '/posts/2026/data-api-response-context-size.html', title: 'Data APIの応答は、そのままではAIエージェントのコンテキストを使い切る', date: '2026-12-19 08:00' },
      { url: '/posts/2026/mtb-cli-context-saving.html', title: 'AIエージェントのコンテキストを節約するCLIの作り方', date: '2026-12-21 08:00' },
      { url: '/posts/2026/mt-templates-pull-push-git.html', title: 'MTのテンプレートをpullとpushで扱い、Gitで管理する', date: '2026-12-23 08:00' },
      { url: '/posts/2026/ai-cli-design-decisions-mtb-1-0.html', title: 'AIに使わせるCLIを1.0にするまでに決めたこと', date: '2026-12-24 08:00' },
      { url: '/posts/2026/mtb-connect-auth-design.html', title: 'Webサービスパスワードを使わずにMTへサインインさせる', date: '2026-12-30 08:00' }
    ]
  },
  {
    id: 'lightfile-proxy',
    title: '連載「詳説 LightFile Proxy」',
    description: 'AWS CloudFrontの後ろに置いて、既存のサイトを変えずに画像をWebPで配信する仕組みを説明する連載。',
    posts: [
      {
        url: '/posts/2026/lightfile-proxy-overview.html',
        title: 'サイトに手を加えず画像をWebPで配信する仕組み',
        date: '2026-09-25 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-extension-vs-content-type.html',
        title: '拡張子は.jpgのまま中身をWebPにしてよいのか',
        date: '2026-09-26 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-conversion-timing.html',
        title: '画像変換のタイミングとその最適解',
        date: '2026-09-27 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-measure-before.html',
        title: '次世代画像フォーマットの採用でどのくらい画像が軽くなるか',
        date: '2026-09-28 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-image-quality.html',
        title: 'WebP化によるデータ削減で見た目は劣化するか',
        date: '2026-09-29 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-failover.html',
        title: '画像のリンク切れを起こさない二重の障害対応',
        date: '2026-09-30 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-cache.html',
        title: '無駄な変換を避け高速に画像を配信するためのキャッシュ戦略',
        date: '2026-10-01 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-multisite.html',
        title: 'その他の細かな特徴',
        date: '2026-10-02 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-vs-dit.html',
        title: 'AWS純正のDITで代替できるか',
        date: '2026-10-03 08:00'
      },
      {
        url: '/posts/2026/lightfile-proxy-pricing.html',
        title: '料金体系',
        date: '2026-10-04 08:00'
      }
    ]
  }
]
