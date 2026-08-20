import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/presentation/pages/HomePage.vue'),
    meta: { title: 'Таблица Шульте' },
  },
  {
    path: '/play',
    name: 'play',
    component: () => import('@/presentation/pages/GamePage.vue'),
    meta: { title: 'Тренировка' },
  },
  {
    path: '/stats',
    name: 'stats',
    component: () => import('@/presentation/pages/StatisticsPage.vue'),
    meta: { title: 'Статистика' },
  },
  { path: '/:pathMatch(.*)*', redirect: { name: 'home' } },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.afterEach((to) => {
  const title = to.meta.title as string | undefined;
  document.title = title ? `${title} · Шульте` : 'Шульте';
});
