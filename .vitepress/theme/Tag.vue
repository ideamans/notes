<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { ArticleList, BlogColumns, SectionTitle } from '@ideamans/blog-theme'
import { slugifyTag } from '../../categories.js'
import BlogSidebar from './BlogSidebar.vue'
import { blogArticles } from './site'

const { params } = useData()
const tagSlug = computed(() => (params.value?.tag as string) ?? '')
const tagLabel = computed(() => (params.value?.tagLabel as string) ?? tagSlug.value)
const articles = computed(() => blogArticles.filter((a) => (a.tags ?? []).some((t) => slugifyTag(t) === tagSlug.value)))
</script>

<template>
  <BlogColumns :breadcrumbs="[{ text: 'タグ一覧', href: '/tags.html' }, { text: `#${tagLabel}` }]">
    <SectionTitle as="h1"><span class="text-sm font-medium opacity-50 mr-2">タグ</span>#{{ tagLabel }}</SectionTitle>
    <p class="idmb-lead">「{{ tagLabel }}」タグの研究メモ一覧です。</p>
    <ArticleList :articles="articles" />
    <template #sidebar><BlogSidebar hide-featured-mobile hide-latest /></template>
  </BlogColumns>
</template>
