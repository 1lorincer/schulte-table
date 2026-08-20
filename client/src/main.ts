import { createApp } from 'vue';
import App from './app/App.vue';
import { installContainer } from './app/providers/container';
import { router } from './app/router';
import './app/styles/main.css';

async function bootstrap() {
  const app = createApp(App);

  app.use(router);
  const container = installContainer(app);

  // Бэкенд может быть не поднят — тогда порты переключаются на локальный адаптер
  await container.detect();

  app.mount('#app');
}

void bootstrap();
