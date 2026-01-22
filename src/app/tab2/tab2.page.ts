import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonBadge,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { Challenge } from '../models/challenge.model';
import { ChallengeService } from '../services/challenge.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonText,
    IonBadge,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonSpinner,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
  ],
})
export class Tab2Page {
  history: Challenge[] = [];
  selected: Challenge | null = null;
  isLoading = false;
  errorMessage = '';

  constructor(private challengeService: ChallengeService) {}

  ionViewWillEnter(): void {
    void this.loadHistory();
  }

  async loadHistory(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      this.history = await this.challengeService.getHistory();
      if (this.history.length > 0) {
        const retained = this.history.find((item) => item.id === this.selected?.id);
        this.selected = retained ?? this.history[0];
      }
    } catch {
      this.errorMessage = 'Could not load history. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }

  selectChallenge(challenge: Challenge): void {
    this.selected = challenge;
  }
}
