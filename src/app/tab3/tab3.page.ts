import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonCard,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { AppSettings, DEFAULT_SETTINGS } from '../models/settings.model';
import { SettingsService } from '../services/settings.service';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonText,
    IonCard,
    IonList,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonToggle,
  ],
})
export class Tab3Page implements OnInit {
  settings: AppSettings = { ...DEFAULT_SETTINGS };
  isLoading = false;
  savedMessage = '';

  constructor(private settingsService: SettingsService) {}

  ngOnInit(): void {
    void this.loadSettings();
  }

  async loadSettings(): Promise<void> {
    this.isLoading = true;
    this.savedMessage = '';
    try {
      this.settings = await this.settingsService.getSettings();
    } finally {
      this.isLoading = false;
    }
  }

  async onSettingsChange(): Promise<void> {
    if (this.isLoading) {
      return;
    }

    await this.settingsService.setSettings(this.settings);
    this.savedMessage = 'Settings saved.';
  }

  openSelect(select: IonSelect): void {
    if (this.isLoading) {
      return;
    }

    void select.open();
  }
}
