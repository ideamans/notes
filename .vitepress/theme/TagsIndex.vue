<script setup lang="ts">
import { computed } from 'vue'
import { data as posts } from './posts.data.js'
import { slugifyTag } from '../../categories.js'
import { BlogColumns, SectionTitle } from '@ideamans/blog-theme'
import BlogSidebar from './BlogSidebar.vue'

const tagsByCount = computed(() => {
  const map = new Map<string, number>()
  posts.forEach((p) => p.tags?.forEach((t) => map.set(t, (map.get(t) || 0) + 1)))
  return Array.from(map.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
})

const maxCount = computed(() => tagsByCount.value[0]?.count ?? 1)

function tagSize(count: number): string {
  const ratio = count / maxCount.value
  const px = 13 + Math.round(ratio * 12)
  return `${px}px`
}
</script>

<template>
  <BlogColumns :breadcrumbs="[{ text: 'タグ一覧' }]">
    <SectionTitle as="h1">タグ一覧</SectionTitle>
    <p class="idmb-lead">よく使われているタグを大きく表示しています（{{ tagsByCount.length }}個）。</p>
    <div class="flex flex-wrap gap-2 items-baseline">
      <a
        v-for="t in tagsByCount"
        :key="t.tag"
        :href="`/tags/${slugifyTag(t.tag)}.html`"
        class="badge badge-outline idmb-tag h-auto py-1"
        :style="{ fontSize: tagSize(t.count) }"
      >
        #{{ t.tag }}<span class="opacity-50 ml-1 text-xs">({{ t.count }})</span>
      </a>
    </div>
    <p v-if="tagsByCount.length === 0" class="idmb-empty">まだタグはありません。</p>
    <template #sidebar><BlogSidebar hide-featured-mobile hide-latest /></template>
  </BlogColumns>
</template>
