<script setup lang="ts">
import { ArticleList, BlogColumns, BlogHero, SectionTitle } from '@ideamans/blog-theme'
import BlogSidebar from './BlogSidebar.vue'
import { blogArticles } from './site'
</script>

<template>
  <!-- 素材は ideamans-media の materials（AI の自画像は CC0・DevTools の画面は自社製。題材は dummy-ec-site） -->
  <BlogHero
    layout="split"
    tone="dark"
    kicker="ideaman's Notes ／ 研究メモ"
    logo="/notes.svg"
    :title="'数字で確かめる\n表示速度と AI'"
    subtitle="「速いほど売れる」は本当か。AI にどこまで任せられるのか。アイデアマンズが実測と試作で確かめた研究メモです。"
    :tags="['サイトスピード', '画像軽量化', 'AI エージェント', 'OSS']"
    image="/hero/ai-embedding.webp"
    :shots="[
      { src: '/hero/devtools-waterfall.webp', width: 1000, height: 625 },
      { src: '/hero/devtools-performance.webp', width: 800, height: 500 },
    ]"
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
