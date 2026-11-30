<script setup lang="ts">
import { PromoCard, RssButton, SidebarBox, SidebarLinks, TagCloud, LatestArticles, countTags } from '@ideamans/blog-theme'
import { blogArticles, visibleCategories, categoryHref } from './site'

defineProps<{ hideFeaturedMobile?: boolean; hideLatest?: boolean }>()

const categoryItems = visibleCategories.map((c) => ({ label: c.name, href: categoryHref(c.basename), count: c.count }))
const tags = countTags(blogArticles).slice(0, 30)
</script>

<template>
  <div :class="{ 'hidden lg:block': hideFeaturedMobile }">
    <PromoCard
      href="https://www.ideamans.com/"
      eyebrow="アイデアマンズの研究ノート"
      title="Webパフォーマンス改善とAI開発の現場メモ"
      text="読みかけ、走り書き、思いつきも、そのまま残しておく場所です"
    />
  </div>
  <RssButton />
  <!-- 7日間の人気ランキング（Ranklet4。ウィジェットのスクリプトは config.ts の head） -->
  <SidebarBox title="7日間の人気ランキング">
    <aside id="ranklet4-JEfB8ZpuktdYw2GQ2auB"></aside>
  </SidebarBox>
  <SidebarLinks title="カテゴリ" more="/categories.html" :items="categoryItems" />
  <TagCloud v-if="tags.length" title="タグ" more="/tags.html" :tags="tags" />
  <LatestArticles v-if="!hideLatest" :articles="blogArticles.slice(0, 3)" />
</template>
