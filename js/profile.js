/* ============================================================
   ZHENIN - Profile Manager (v2.3.0)
   Handle profile screen, edit, save, dan auto-fill
   ============================================================ */

import { CONFIG } from './config.js';
import { Data } from './storage.js';
import StorageWidget from './storage-monitor.js';
import Username from './username.js';

/* ============================================================
   PROFILE MANAGER
   ============================================================ */
export const Profile = {
  _saveTimer: null,
  _lastSaved: null,
  
  /**
   * Initialize profile screen
   */
  init() {
    this.renderStats();
    this.renderFields();
    StorageWidget.render('storageWidget');
    this.bindEvents();
    this.updateHeaderUI();
  },
  
  /**
   * Render profile fields berdasarkan CONFIG.PROFILE_FIELDS
   */
  renderFields() {
    const container = document.getElementById('profileFieldsContainer');
    if (!container) return;
    
    const profile = Data.getProfile();
    
    container.innerHTML = CONFIG.PROFILE_FIELDS.map(field => {
      const value = profile[field.key] || '';
      const required = field.required ? 'required' : '';
      const requiredMark = field.required ? ' required' : '';
      
      return `
        <div class="form-field">
          <label class="form-label${requiredMark}" for="profile_${field.key}">${escapeHtml(field.label)}</label>
          <input
            type="text"
            id="profile_${field.key}"
            class="form-input"
            data-profile-key="${field.key}"
            placeholder="${escapeHtml(field.placeholder)}"
            value="${escapeHtml(value)}"
            maxlength="${field.maxLength || 100}"
            autocomplete="off"
            spellcheck="false"
            ${required}>
        </div>
      `;
    }).join('');
    
    // Bind input listeners
    container.querySelectorAll('[data-profile-key]').forEach(input => {
      input.addEventListener('input', () => this.onFieldChange());
      input.addEventListener('blur', () => this.saveNow());
    });
  },
  
  /**
   * Handle perubahan field (debounced)
   */
  onFieldChange() {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this.saveNow();
    }, CONFIG.TIMING.PROFILE_DEBOUNCE_MS);
  },
  
  /**
   * Save profile ke localStorage
   */
  saveNow() {
    const container = document.getElementById('profileFieldsContainer');
    if (!container) return;
    
    const inputs = container.querySelectorAll('[data-profile-key]');
    const profile = {};
    
    inputs.forEach(input => {
      profile[input.dataset.profileKey] = input.value.trim();
    });
    
    // Skip save kalau data sama
    const current = Data.getProfile();
    const isSame = CONFIG.PROFILE_FIELDS.every(f =>
      (current[f.key] || '') === (profile[f.key] || '')
    );
    
    if (isSame) return;
    
    Data.saveProfile(profile);
    this._lastSaved = Date.now();
    
    // Update header
    this.updateHeaderUI();
    
    // Update stats
    this.renderStats();
  },
  
  /**
   * Update header UI (avatar + name)
   */
  updateHeaderUI() {
    const username = Username.getLocalCache();
    const profile = Data.getProfile();
    const displayName = username || profile.nama || 'User';
    const initial = displayName.charAt(0).toUpperCase();
    
    // Home header avatar
    const userAvatar = document.getElementById('userAvatar');
    if (userAvatar) userAvatar.textContent = initial;
    
    // Home header name
    const userNameDisplay = document.getElementById('userNameDisplay');
    if (userNameDisplay) userNameDisplay.textContent = displayName;
    
    // Profile screen avatar
    const profileAvatar = document.getElementById('profileAvatar');
    if (profileAvatar) profileAvatar.textContent = initial;
    
    // Profile screen name
    const profileName = document.getElementById('profileName');
    if (profileName) profileName.textContent = displayName;
  },
  
  /**
   * Render stats di profile screen
   */
  renderStats() {
    const session = Data.getSession();
    const token = session?.token || 0;
    const totalDocs = Data.getLP().length + Data.getAskep().length + Data.getMakalah().length;
    
    const statToken = document.getElementById('statToken');
    if (statToken) statToken.textContent = token;
    
    const statDocs = document.getElementById('statDocs');
    if (statDocs) statDocs.textContent = totalDocs;
    
    // Profile code
    const profileCode = document.getElementById('profileCode');
    if (profileCode && session) {
      profileCode.textContent = session.password || '';
    }
  },

  /**
   * Bind events di profile screen
   */
  bindEvents() {
    // Handled by app.js
  },
  
  /**
   * Reset form (untuk testing)
   */
  resetForm() {
    const container = document.getElementById('profileFieldsContainer');
    if (!container) return;
    
    container.querySelectorAll('[data-profile-key]').forEach(input => {
      input.value = '';
    });
    
    this.saveNow();
  }
};

/* ============================================================
   HELPERS
   ============================================================ */
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default Profile;