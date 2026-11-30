<script setup lang="ts">
// 枠（ヘッダー・フッター）は共通テーマ @ideamans/blog-theme。ここではページの種類を振り分けるだけ。
// このサイトは MPA（mpa: true）でクライアントJSを一切配信しない
import { computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import { BlogLayout } from '@ideamans/blog-theme'
import Home from './Home.vue'
import Article from './Article.vue'
import Category from './Category.vue'
import Monthly from './Monthly.vue'
import CategoriesIndex from './CategoriesIndex.vue'
import TagsIndex from './TagsIndex.vue'
import Tag from './Tag.vue'
import OgpGallery from './OgpGallery.vue'
import NotFound from './NotFound.vue'
import { categories } from '../../categories.js'

const { page, frontmatter } = useData()
const { path } = useRoute()

const category = computed(() => {
  const paths = path.split('/')
  if (paths[1] !== 'categories') return null
  const basename = (paths[2] || '').replace('.html', '')
  if (!basename || basename === 'index') return null
  return categories.find((c) => c.basename === basename)
})

const yearMonth = computed(() => {
  const m = path.match(/^\/monthly\/(\d{4})-(\d{2})\.html$/)
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null
})
</script>

<template>
  <BlogLayout>
    <Home v-if="frontmatter.index" />
    <CategoriesIndex v-else-if="frontmatter.categoriesIndex" />
    <TagsIndex v-else-if="frontmatter.tagsIndex" />
    <Tag v-else-if="frontmatter.tagPage" />
    <Monthly v-else-if="yearMonth" :year="yearMonth.year" :month="yearMonth.month" />
    <Category v-else-if="category" :category="category" />
    <OgpGallery v-else-if="frontmatter.pageType === 'ogps'" />
    <NotFound v-else-if="page.isNotFound" />
    <Article v-else />
    <!-- OGP の図のアイコン（Streamline Ultimate Color）は CC BY 4.0 なので帰属表示を出す（@ideamans/blog-theme の README の「OGP」） -->
    <template #footer-legal>Icons by&nbsp;<a href="https://www.streamlinehq.com/" rel="noopener">Streamline</a></template>
  </BlogLayout>
</template>
