import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { autoAnimatePlugin } from '@formkit/auto-animate/vue';
import App from './App.vue';
import router from './router/index.js';
import './style.css';

const app = createApp(App);

// Custom directive v-reveal untuk scroll-reveal halus saat elemen masuk layar
app.directive('reveal', {
  mounted(el, binding) {
    el.classList.add('reveal-init');
    if (binding.value && typeof binding.value === 'number') {
      el.style.transitionDelay = `${binding.value}ms`;
    }
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('reveal-visible');
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.add('reveal-visible');
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
  },
});

app.use(createPinia());
app.use(router);
app.use(autoAnimatePlugin);
app.mount('#app');
