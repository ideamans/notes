<script setup lang="ts">
import { ArticleList, BlogColumns, BlogHero, SectionTitle } from '@ideamans/blog-theme'
import BlogSidebar from './BlogSidebar.vue'
import { blogArticles } from './site'
</script>

<template>
  <BlogHero
    title="ideaman's Notes"
    subtitle="アイデアマンズの研究ノート。Webパフォーマンス改善とAI開発の現場メモです"
    image="/ogp-background.jpg"
  />
  <BlogColumns>
    <SectionTitle>最近書いたメモ</SectionTitle>
    <ArticleList :articles="blogArticles.slice(0, 12)" variant="card" />
    <div class="idmb-more">
      <a href="/categories.html" class="btn btn-outline btn-primary">目次・索引から探す</a>
    </div>
    <template #sidebar><BlogSidebar hide-featured-mobile hide-latest /></template>
  </BlogColumns>
</template>
