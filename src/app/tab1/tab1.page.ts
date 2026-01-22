import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  IonAlert,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonBadge,
  IonProgressBar,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { Challenge } from '../models/challenge.model';
import { ProgressState, DEFAULT_PROGRESS } from '../models/progress.model';
import { AppSettings } from '../models/settings.model';
import { ChallengeService } from '../services/challenge.service';
import { ShakeService } from '../services/shake.service';
import { SettingsService } from '../services/settings.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonAlert,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonBadge,
    IonProgressBar,
    IonText,
    IonSpinner,
  ],
})
export class Tab1Page implements OnInit {
  todayChallenge: Challenge | null = null;
  isLoading = false;
  errorMessage = '';
  completionMessage = '';
  progress: ProgressState = { ...DEFAULT_PROGRESS };
  rankLabel = 'Starter';
  levelProgress = 0;
  xpToNext = 100;
  settings: AppSettings | null = null;
  isConfirmOpen = false;
  private pendingShake = false;
  readonly confirmButtons = [
    {
      text: 'Cancel',
      role: 'cancel',
      handler: () => this.confirmRefresh(false),
    },
    {
      text: 'Refresh',
      role: 'confirm',
      handler: () => this.confirmRefresh(true),
    },
  ];

  constructor(
    private challengeService: ChallengeService,
    private settingsService: SettingsService,
    private shakeService: ShakeService,
  ) {}

  ngOnInit(): void {
    // Restore the last saved challenge for today.
    void this.loadTodayChallenge();
  }

  ionViewWillEnter(): void {
    // Sync shake detection when the tab becomes active.
    void this.refreshShakeListener();
  }

  ionViewWillLeave(): void {
    // Clean up the motion listener when leaving the tab.
    this.shakeService.stop();
  }

  async loadTodayChallenge(): Promise<void> {
    // Prefer the persisted challenge, then fetch a new one if needed.
    this.isLoading = true;
    this.errorMessage = '';
    this.completionMessage = '';

    try {
      this.settings = await this.settingsService.getSettings();
      const saved = await this.challengeService.getTodayChallenge();
      if (saved) {
        this.todayChallenge = saved;
        await this.loadProgress();
        return;
      }

      await this.loadNewChallenge();
    } catch {
      this.errorMessage = 'Could not load a challenge. Please try again.';
      this.todayChallenge = null;
    } finally {
      this.isLoading = false;
    }
  }

  async loadNewChallenge(): Promise<void> {
    // Fetch a fresh challenge using the current settings.
    this.isLoading = true;
    this.errorMessage = '';
    this.completionMessage = '';

    try {
      this.settings = await this.settingsService.getSettings();
      this.todayChallenge = await this.challengeService.fetchChallenge(this.settings);
      await this.loadProgress();
    } catch {
      this.errorMessage = 'Could not load a new challenge. Please try again.';
      this.todayChallenge = null;
    } finally {
      this.isLoading = false;
    }
  }

  async completeTodayChallenge(): Promise<void> {
    // Update completion status and award XP.
    if (!this.todayChallenge || this.todayChallenge.completedAt) {
      return;
    }

    const result = await this.challengeService.completeChallenge(this.todayChallenge.id);
    if (result === 'completed') {
      this.todayChallenge = await this.challengeService.getTodayChallenge();
      this.completionMessage = 'Challenge completed. Nice work!';
      await this.loadProgress();
    } else if (result === 'already') {
      this.completionMessage = 'Already completed.';
    } else {
      this.completionMessage = 'Could not complete the challenge.';
    }
  }

  private async loadProgress(): Promise<void> {
    // Calculate the progress bar values from the stored XP.
    this.progress = await this.challengeService.getProgress();
    this.rankLabel = this.challengeService.getRank(this.progress.level);
    const progressInLevel = this.progress.xp % 100;
    this.levelProgress = progressInLevel / 100;
    this.xpToNext = 100 - progressInLevel;
  }

  async confirmRefresh(confirmed: boolean): Promise<void> {
    // Confirm refresh from shake or button before fetching a new challenge.
    this.isConfirmOpen = false;
    if (!confirmed) {
      this.pendingShake = false;
      return;
    }

    this.pendingShake = false;
    await this.loadNewChallenge();
  }

  onAlertDismiss(event: CustomEvent): void {
    // Keep shake state consistent if the dialog closes without confirm.
    if (!this.pendingShake) {
      return;
    }

    if (event.detail?.role !== 'confirm') {
      this.pendingShake = false;
    }
  }

  private async refreshShakeListener(): Promise<void> {
    // Respect the shake toggle from settings.
    this.settings = await this.settingsService.getSettings();
    if (this.settings.shakeEnabled) {
      await this.shakeService.start(() => this.handleShake());
    } else {
      this.shakeService.stop();
    }
  }

  private handleShake(): void {
    // Debounce shake events to avoid repeated dialogs.
    if (this.isLoading || this.isConfirmOpen || this.pendingShake) {
      return;
    }

    this.pendingShake = true;
    this.isConfirmOpen = true;
  }

  // Favorites are intentionally not part of the final UI flow.
}
