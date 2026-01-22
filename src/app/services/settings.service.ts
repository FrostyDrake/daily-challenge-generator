import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { AppSettings, DEFAULT_SETTINGS } from '../models/settings.model';

const SETTINGS_KEY = 'app_settings_v1';

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private settings: AppSettings | null = null;

  async getSettings(): Promise<AppSettings> {
    if (this.settings) {
      return { ...this.settings };
    }

    const stored = await Preferences.get({ key: SETTINGS_KEY });
    if (stored.value) {
      try {
        // Restore saved user preferences from local storage.
        this.settings = JSON.parse(stored.value) as AppSettings;
      } catch {
        // Fall back to defaults if storage is corrupted.
        this.settings = { ...DEFAULT_SETTINGS };
      }
    } else {
      // First launch uses default settings.
      this.settings = { ...DEFAULT_SETTINGS };
    }

    return { ...this.settings };
  }

  async setSettings(settings: AppSettings): Promise<AppSettings> {
    // Cache in memory and persist for the next app session.
    this.settings = { ...settings };
    await Preferences.set({
      key: SETTINGS_KEY,
      value: JSON.stringify(this.settings),
    });
    return { ...this.settings };
  }
}
