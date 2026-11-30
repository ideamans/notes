<script setup lang="ts">
import { ArticleList, BlogColumns, SectionTitle } from '@ideamans/blog-theme'
import type { Category } from '../../categories.js'
import BlogSidebar from './BlogSidebar.vue'
import { blogArticles } from './site'
import { data as allPosts } from './posts.data.js'

const props = defineProps<{ category: Category }>()
const urls = new Set(allPosts.filter((p) => p.categories?.includes(props.category.basename)).map((p) => p.url))
const articles = blogArticles.filter((a) => urls.has(a.url))
</script>

<template>
  <BlogColumns :breadcrumbs="[{ text: '目次・索引', href: '/categories.html' }, { text: category.name }]">
    <SectionTitle as="h1"><span class="text-sm font-medium opacity-50 mr-2">カテゴリ</span>{{ category.name }}</SectionTitle>
    <p class="idmb-lead">「{{ category.name }}」カテゴリの研究メモ一覧です（{{ articles.length }}本）。</p>
    <ArticleList :articles="articles" empty="このカテゴリにはまだ記事がありません。" />
    <template #sidebar><BlogSidebar hide-featured-mobile hide-latest /></template>
  </BlogColumns>
</template>
