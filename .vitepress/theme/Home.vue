<script setup lang="ts">
import { ArticleList, BlogColumns, BlogHero, SectionTitle } from '@ideamans/blog-theme'
import BlogSidebar from './BlogSidebar.vue'
import { blogArticles } from './site'
</script>

<template>
  <!-- 背景は ideamans-media の materials（AI の自画像・CC0） -->
  <BlogHero
    layout="fade"
    :title="'数字で確かめる\n表示速度と AI'"
    em="表示速度と AI"
    subtitle="「速いほど売れる」は本当か。AI にどこまで任せられるのか。実測と試作で確かめた研究メモです。"
    image="/hero/ai-embedding.webp"
    image-blend="mono"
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
