<script setup lang="ts">
import { computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import {
  ArticleBody,
  ArticleHeader,
  BlogColumns,
  PrevNext,
  RelatedArticles,
  ShareButtons,
} from '@ideamans/blog-theme'
import { jstWall } from '../jst-date'
import { getCategoryLabel } from '../../categories.js'
import BlogSidebar from './BlogSidebar.vue'
import { blogArticles } from './site'
import { data as posts } from './posts.data.js'

const { frontmatter } = useData()
const route = useRoute()

const index = computed(() => blogArticles.findIndex((a) => a.url === route.path))
// 配列は新しい順なので、index-1 が新しい記事、index+1 が古い記事
const newer = computed(() => (index.value > 0 ? blogArticles[index.value - 1] : null))
const older = computed(() =>
  index.value >= 0 && index.value < blogArticles.length - 1 ? blogArticles[index.value + 1] : null,
)

// frontmatter の date は日本時間の壁時計。YAML が UTC の Date にするので jstWall で戻す
const date = computed(() => jstWall(frontmatter.value.date).slice(0, 10))

const primaryCategory = computed<string>(() => {
  const cats = frontmatter.value.categories
  return Array.isArray(cats) && cats.length > 0 ? cats[0] : ''
})
const tags = computed(() => (Array.isArray(frontmatter.value.tags) ? frontmatter.value.tags : []))

// 関連記事（同じプライマリカテゴリの新しい順、最新3件）
const related = computed(() => {
  const cat = primaryCategory.value
  if (!cat) return []
  const urls = new Set(posts.filter((p) => p.url !== route.path && p.categories?.includes(cat)).map((p) => p.url))
  return blogArticles.filter((a) => urls.has(a.url)).slice(0, 3)
})

const author = {
  name: '宮永邦彦',
  role: '代表取締役',
  avatar: 'https://www.gravatar.com/avatar/53ea23014763c68cf72d3d3e65dc0dd6?s=72',
}

const breadcrumbs = computed(() =>
  primaryCategory.value
    ? [{ text: getCategoryLabel(primaryCategory.value), href: `/categories/${primaryCategory.value}.html` }, { text: frontmatter.value.title }]
    : [{ text: frontmatter.value.title }],
)
// 記事（posts/ の下）だけに著者・シェア・前後の記事を出す。目次や 404 のような固定ページには出さない
const isPost = computed(() => index.value >= 0)
</script>

<template>
  <BlogColumns :breadcrumbs="breadcrumbs">
    <article>
      <ArticleHeader
        :title="frontmatter.title"
        :lead="frontmatter.description"
        :category="primaryCategory || undefined"
        :date="isPost ? date : undefined"
        :author="isPost ? author : undefined"
        :tags="tags"
      />
      <ArticleBody />
      <template v-if="isPost">
        <ShareButtons :title="frontmatter.title" />
        <PrevNext :older="older" :newer="newer" />
      </template>
    </article>
    <template #sidebar><BlogSidebar /></template>
  </BlogColumns>
  <RelatedArticles :articles="related" />
</template>
