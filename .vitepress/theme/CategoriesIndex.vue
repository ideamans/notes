<script setup lang="ts">
import { computed } from 'vue'
import Dayjs from 'dayjs'
import { data as posts } from './posts.data.js'
import { categories } from '../../categories.js'
import { BlogColumns, SectionTitle } from '@ideamans/blog-theme'
import BlogSidebar from './BlogSidebar.vue'

const visibleCategories = computed(() =>
  categories
    .map((c) => ({
      ...c,
      count: posts.filter((p) => p.categories?.includes(c.basename)).length
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
)

// 月別アーカイブのエントリを生成
const monthlyArchive = computed(() => {
  const map = new Map<string, number>()
  posts.forEach((p) => {
    if (!p.date) return
    const key = Dayjs(p.date).format('YYYY-MM')
    map.set(key, (map.get(key) || 0) + 1)
  })
  return Array.from(map.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, count]) => {
      const [y, m] = key.split('-')
      return { year: y, month: m, count }
    })
})

const tagCount = computed(() => {
  const set = new Set<string>()
  posts.forEach((p) => p.tags?.forEach((t) => set.add(t)))
  return set.size
})
</script>

<template>
  <BlogColumns :breadcrumbs="[{ text: '目次・索引' }]">
    <SectionTitle as="h1">目次・索引</SectionTitle>
    <p class="idmb-lead">これまで書きためた研究メモ（{{ posts.length }}本）を、カテゴリと月別に整理しました。</p>

    <h2 class="idmb-section-title mt-8">カテゴリで探す</h2>
    <ul class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <li v-for="cat in visibleCategories" :key="cat.basename">
        <a
          :href="`/categories/${cat.basename}.html`"
          class="flex items-center justify-between gap-3 p-4 rounded-lg bg-idmpb-surface-cool hover:bg-base-300 transition-colors"
        >
          <span class="font-bold">{{ cat.name }}</span>
          <span class="badge badge-ghost shrink-0">{{ cat.count }}</span>
        </a>
      </li>
    </ul>

    <template v-if="monthlyArchive.length > 0">
      <h2 class="idmb-section-title mt-12">月別に振り返る</h2>
      <ul class="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-sm">
        <li v-for="m in monthlyArchive" :key="`${m.year}-${m.month}`">
          <a :href="`/monthly/${m.year}-${m.month}.html`" class="link link-hover">{{ m.year }}年{{ Number(m.month) }}月</a>
          <span class="text-xs opacity-50 ml-1">{{ m.count }}本</span>
        </li>
      </ul>
    </template>
    <template #sidebar><BlogSidebar hide-featured-mobile hide-latest /></template>
  </BlogColumns>
</template>
