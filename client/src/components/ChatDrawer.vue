<script setup>
import { ref, watch, onUnmounted, nextTick } from 'vue';
import { X, Send, MessageCircle } from 'lucide-vue-next';
import { apiRequest } from '../api.js';
import { useAuthStore } from '../stores/auth.js';

const props = defineProps({
  open: Boolean,
  partnerId: { type: Number, default: null },
  ownerId: { type: Number, default: null },
  title: { type: String, default: 'Chat Mitra' },
  subtitle: { type: String, default: 'Tanyakan jadwal, dokter, atau kebutuhan anabul' },
});

const emit = defineEmits(['close']);
const auth = useAuthStore();

const messages = ref([]);
const newMessage = ref('');
const loading = ref(false);
const sending = ref(false);
const scrollRef = ref(null);
let timer = null;

async function fetchMessages(silent = false) {
  if (!props.open) return;
  if (!silent) loading.value = true;
  try {
    const params = new URLSearchParams();
    if (props.partnerId) params.set('partnerId', String(props.partnerId));
    if (props.ownerId) params.set('ownerId', String(props.ownerId));
    const data = await apiRequest(`/chat/messages?${params.toString()}`);
    messages.value = data.messages;
    await nextTick();
    if (scrollRef.value) {
      scrollRef.value.scrollTop = scrollRef.value.scrollHeight;
    }
  } catch {
    // abaikan sementara
  } finally {
    if (!silent) loading.value = false;
  }
}

async function sendMessage() {
  if (!newMessage.value.trim() || sending.value) return;
  sending.value = true;
  try {
    await apiRequest('/chat/messages', {
      method: 'POST',
      body: {
        partnerId: props.partnerId,
        ownerId: props.ownerId,
        message: newMessage.value.trim(),
      },
    });
    newMessage.value = '';
    await fetchMessages(true);
  } finally {
    sending.value = false;
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (isOpen) {
      fetchMessages();
      timer = setInterval(() => fetchMessages(true), 5000);
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <Transition name="drawer-slide">
    <div v-if="open" class="fixed inset-0 z-50 flex justify-end bg-stone-950/45 backdrop-blur-xs">
      <div class="drawer-panel bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-stone-200">
      <!-- Header -->
      <div class="px-5 py-4 bg-teal-800 text-white flex items-center justify-between">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <MessageCircle class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h3 class="font-extrabold text-sm truncate">{{ title }}</h3>
            <p class="text-[11px] text-teal-200 truncate">{{ subtitle }}</p>
          </div>
        </div>
        <button @click="emit('close')" class="p-1.5 rounded-full hover:bg-white/15 cursor-pointer">
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Messages -->
      <div ref="scrollRef" v-auto-animate class="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF8F4]">
        <div v-if="loading" class="text-center text-xs text-stone-500 py-8">Memuat percakapan...</div>
        <div v-else-if="messages.length === 0" class="text-center py-10 px-4">
          <p class="text-sm font-bold text-stone-700">Mulai percakapan dengan {{ title }}</p>
          <p class="text-xs text-stone-500 mt-1">
            Tanyakan kondisi anabul, rekomendasi dokter hewan, atau detail paket layanan sebelum memesan.
          </p>
        </div>

        <div
          v-for="m in messages"
          :key="m.id"
          :class="['flex flex-col', m.sender_role === auth.role ? 'items-end' : 'items-start']"
        >
          <span class="text-[10px] font-semibold text-stone-400 mb-0.5 px-1">{{ m.sender_name }}</span>
          <div
            :class="[
              'max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-2xs',
              m.sender_role === auth.role
                ? 'bg-teal-700 text-white rounded-br-sm'
                : 'bg-white text-stone-800 border border-stone-200 rounded-bl-sm',
            ]"
          >
            {{ m.message }}
          </div>
        </div>
      </div>

      <!-- Input -->
      <form @submit.prevent="sendMessage" class="p-3.5 bg-white border-t border-stone-200 flex items-center gap-2">
        <input
          v-model="newMessage"
          type="text"
          placeholder="Tulis pesan..."
          class="flex-1 rounded-full border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <button
          type="submit"
          :disabled="sending || !newMessage.trim()"
          class="w-10 h-10 rounded-full bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
        >
          <Send class="w-4 h-4" />
        </button>
      </form>
      </div>
    </div>
  </Transition>
</template>
