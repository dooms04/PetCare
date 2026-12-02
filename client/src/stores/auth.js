import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { apiRequest } from '../api.js';

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('petcare_token') || '');
  const user = ref(JSON.parse(localStorage.getItem('petcare_user') || 'null'));
  const partner = ref(JSON.parse(localStorage.getItem('petcare_partner') || 'null'));

  const isLoggedIn = computed(() => Boolean(token.value && user.value));
  const role = computed(() => user.value?.role || null);

  function setSession(newToken, newUser, newPartner = null) {
    token.value = newToken;
    user.value = newUser;
    partner.value = newPartner;
    localStorage.setItem('petcare_token', newToken);
    localStorage.setItem('petcare_user', JSON.stringify(newUser));
    if (newPartner) {
      localStorage.setItem('petcare_partner', JSON.stringify(newPartner));
    } else {
      localStorage.removeItem('petcare_partner');
    }
  }

  function logout() {
    token.value = '';
    user.value = null;
    partner.value = null;
    localStorage.removeItem('petcare_token');
    localStorage.removeItem('petcare_user');
    localStorage.removeItem('petcare_partner');
  }

  async function refreshProfile() {
    if (!token.value) return;
    try {
      const data = await apiRequest('/auth/me');
      user.value = data.user;
      partner.value = data.partner;
      localStorage.setItem('petcare_user', JSON.stringify(data.user));
      if (data.partner) {
        localStorage.setItem('petcare_partner', JSON.stringify(data.partner));
      }
    } catch {
      logout();
    }
  }

  return { token, user, partner, isLoggedIn, role, setSession, logout, refreshProfile };
});
