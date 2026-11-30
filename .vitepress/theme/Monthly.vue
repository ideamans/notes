<script setup lang="ts">
import { ArticleList, BlogColumns, SectionTitle } from '@ideamans/blog-theme'
import BlogSidebar from './BlogSidebar.vue'
import { blogArticles } from './site'

const props = defineProps<{ year: number; month: number }>()
const prefix = `${props.year}-${String(props.month).padStart(2, '0')}`
const articles = blogArticles.filter((a) => a.date?.startsWith(prefix))
</script>

<template>
  <BlogColumns :breadcrumbs="[{ text: '目次・索引', href: '/categories.html' }, { text: `${year}年${month}月` }]">
    <SectionTitle as="h1"><span class="text-sm font-medium opacity-50 mr-2">月別</span>{{ year }}年{{ month }}月</SectionTitle>
    <p class="idmb-lead">{{ year }}年{{ month }}月に書いた研究メモの一覧です。</p>
    <ArticleList :articles="articles" />
    <template #sidebar><BlogSidebar hide-featured-mobile hide-latest /></template>
  </BlogColumns>
</template>
