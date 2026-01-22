import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Challenge, ChallengeTemplate } from '../models/challenge.model';
import { ProgressState, DEFAULT_PROGRESS } from '../models/progress.model';
import { AppSettings } from '../models/settings.model';
import { ChallengeApiService } from './challenge-api.service';

const HISTORY_KEY = 'challenge_history_v2';
const FAVORITES_KEY = 'challenge_favorites_v1';
const TODAY_KEY = 'challenge_today_v1';
const PROGRESS_KEY = 'challenge_progress_v1';

@Injectable({
  providedIn: 'root',
})
export class ChallengeService {
  private history: Challenge[] = [];
  private favorites: Challenge[] = [];
  private favoriteIds = new Set<string>();
  private today: Challenge | null = null;
  private progress: ProgressState = { ...DEFAULT_PROGRESS };
  private nextId = 1;
  private initialized = false;
  private apiPool: ChallengeTemplate[] | null = null;

  private readonly mockPool: ChallengeTemplate[] = [
    {
      title: '10-minute stretch reset',
      description: 'Stretch your neck, shoulders, back, and hamstrings for 10 minutes.',
      category: 'Fitness',
      difficulty: 'Easy',
    },
    {
      title: 'Hydration check-in',
      description: 'Drink two full glasses of water within the next hour.',
      category: 'Fitness',
      difficulty: 'Easy',
    },
    {
      title: 'Deep focus sprint',
      description: 'Do a 20-minute focus block with notifications off.',
      category: 'Focus',
      difficulty: 'Medium',
    },
    {
      title: 'Inbox zero burst',
      description: 'Clear or triage 10 emails without switching tasks.',
      category: 'Focus',
      difficulty: 'Medium',
    },
    {
      title: 'Learn a micro-skill',
      description: 'Watch a 5-10 minute tutorial and write down 3 key takeaways.',
      category: 'Learning',
      difficulty: 'Easy',
    },
    {
      title: 'Teach-back challenge',
      description: 'Explain a concept you know well in 5 sentences.',
      category: 'Learning',
      difficulty: 'Medium',
    },
    {
      title: 'Social spark',
      description: 'Send a short check-in message to someone you have not spoken to in a while.',
      category: 'Social',
      difficulty: 'Easy',
    },
    {
      title: 'Gratitude share',
      description: 'Tell someone one thing you appreciate about them today.',
      category: 'Social',
      difficulty: 'Medium',
    },
    {
      title: 'Surprise yourself',
      description: 'Pick a new task from a different category and complete it today.',
      category: 'Random',
      difficulty: 'Hard',
    },
    {
      title: 'Digital declutter',
      description: 'Delete or archive 20 photos or files you no longer need.',
      category: 'Random',
      difficulty: 'Medium',
    },
  ];

  constructor(private challengeApi: ChallengeApiService) {}

  async fetchChallenge(settings?: AppSettings): Promise<Challenge> {
    // Fetch a new challenge and persist it as today's active entry.
    await this.ensureInitialized();
    await this.delay(600);
    const pool = await this.loadPool();
    const base = this.pickRandom(pool, settings);
    const challenge: Challenge = {
      ...base,
      id: String(this.nextId++),
      createdAt: new Date().toISOString(),
    };

    this.today = challenge;
    this.history.unshift(challenge);
    this.history = this.history.slice(0, 50);
    await this.persistHistory();
    await this.persistToday();
    return challenge;
  }

  async getHistory(): Promise<Challenge[]> {
    // Expose a snapshot of the stored history for UI screens.
    await this.ensureInitialized();
    return [...this.history];
  }

  async getTodayChallenge(): Promise<Challenge | null> {
    // Load the persisted current challenge (if any).
    await this.ensureInitialized();
    return this.today ? { ...this.today } : null;
  }

  async getProgress(): Promise<ProgressState> {
    // Provide the current XP/streak state to the UI.
    await this.ensureInitialized();
    return { ...this.progress };
  }

  async completeChallenge(challengeId: string): Promise<'completed' | 'already' | 'missing'> {
    // Mark a challenge as completed and update XP/streak rewards.
    await this.ensureInitialized();
    const challenge = this.history.find((item) => item.id === challengeId);
    if (!challenge) {
      return 'missing';
    }

    if (challenge.completedAt) {
      return 'already';
    }

    const now = new Date();
    const todayKey = this.toDateKey(now);
    challenge.completedAt = now.toISOString();
    if (this.today?.id === challengeId) {
      this.today = { ...challenge };
      await this.persistToday();
    }

    this.applyCompletionRewards(todayKey);
    await this.persistHistory();
    await this.persistProgress();
    return 'completed';
  }

  async saveFavorite(challenge: Challenge): Promise<'saved' | 'exists'> {
    // Store favorites for quick access in later prototypes.
    await this.ensureInitialized();
    if (this.favoriteIds.has(challenge.id)) {
      return 'exists';
    }

    this.favoriteIds.add(challenge.id);
    this.favorites.unshift(challenge);
    await this.persistFavorites();
    return 'saved';
  }

  async isFavorite(challengeId: string): Promise<boolean> {
    // Quick lookup for UI state.
    await this.ensureInitialized();
    return this.favoriteIds.has(challengeId);
  }

  getRank(level: number): string {
    // Human-friendly rank labels tied to the current level.
    if (level >= 12) {
      return 'Legend';
    }
    if (level >= 9) {
      return 'Elite';
    }
    if (level >= 7) {
      return 'Focused';
    }
    if (level >= 5) {
      return 'Dedicated';
    }
    if (level >= 3) {
      return 'Consistent';
    }
    return 'Starter';
  }

  private pickRandom(
    pool: ChallengeTemplate[],
    settings?: AppSettings,
  ): ChallengeTemplate {
    // Filter the pool by settings (category + difficulty).
    let filtered = [...pool];
    if (settings) {
      filtered = filtered.filter((challenge) => {
        const matchesCategory =
          settings.category === 'Random' || challenge.category === settings.category;
        const matchesDifficulty = challenge.difficulty === settings.difficulty;
        return matchesCategory && matchesDifficulty;
      });
    }

    if (filtered.length === 0) {
      filtered = [...pool];
    }

    const index = Math.floor(Math.random() * filtered.length);
    return filtered[index];
  }

  private async loadPool(): Promise<ChallengeTemplate[]> {
    // Pull challenges from a simple API endpoint with a local fallback.
    if (this.apiPool) {
      return this.apiPool.length > 0 ? this.apiPool : this.mockPool;
    }

    try {
      const apiChallenges = await this.challengeApi.getChallenges();
      this.apiPool = apiChallenges;
      if (apiChallenges.length > 0) {
        return apiChallenges;
      }
    } catch {
      this.apiPool = [];
    }

    return this.mockPool;
  }

  private async ensureInitialized(): Promise<void> {
    // Load persisted state once per session.
    if (this.initialized) {
      return;
    }

    const [historyStored, favoritesStored, todayStored, progressStored] = await Promise.all([
      Preferences.get({ key: HISTORY_KEY }),
      Preferences.get({ key: FAVORITES_KEY }),
      Preferences.get({ key: TODAY_KEY }),
      Preferences.get({ key: PROGRESS_KEY }),
    ]);

    if (historyStored.value) {
      try {
        this.history = JSON.parse(historyStored.value) as Challenge[];
      } catch {
        this.history = [];
      }
    }

    if (favoritesStored.value) {
      try {
        this.favorites = JSON.parse(favoritesStored.value) as Challenge[];
      } catch {
        this.favorites = [];
      }
    }

    if (todayStored.value) {
      try {
        this.today = JSON.parse(todayStored.value) as Challenge;
      } catch {
        this.today = null;
      }
    }

    if (progressStored.value) {
      try {
        this.progress = JSON.parse(progressStored.value) as ProgressState;
      } catch {
        this.progress = { ...DEFAULT_PROGRESS };
      }
    }

    this.favoriteIds = new Set(this.favorites.map((favorite) => favorite.id));
    const maxId = this.history.reduce((max, challenge) => {
      const numericId = Number.parseInt(challenge.id, 10);
      return Number.isNaN(numericId) ? max : Math.max(max, numericId);
    }, 0);
    this.nextId = maxId + 1;
    this.initialized = true;
  }

  private async persistHistory(): Promise<void> {
    // Keep a rolling history to show in the History tab.
    await Preferences.set({
      key: HISTORY_KEY,
      value: JSON.stringify(this.history),
    });
  }

  private async persistFavorites(): Promise<void> {
    // Persist favorites separately for easy retrieval.
    await Preferences.set({
      key: FAVORITES_KEY,
      value: JSON.stringify(this.favorites),
    });
  }

  private async persistToday(): Promise<void> {
    if (!this.today) {
      return;
    }

    // Store the current challenge so the app can restore it on launch.
    await Preferences.set({
      key: TODAY_KEY,
      value: JSON.stringify(this.today),
    });
  }

  private async persistProgress(): Promise<void> {
    // Store XP/level/streak data for the next session.
    await Preferences.set({
      key: PROGRESS_KEY,
      value: JSON.stringify(this.progress),
    });
  }

  private applyCompletionRewards(todayKey: string): void {
    // Increase XP based on daily completions and weekly streak bonus.
    if (this.progress.completionsDate !== todayKey) {
      this.progress.completionsDate = todayKey;
      this.progress.completionsToday = 0;
    }

    const newCount = this.progress.completionsToday + 1;
    this.progress.completionsToday = newCount;
    this.progress.streak = this.calculateStreak(todayKey);
    this.progress.lastCompletionDate = todayKey;

    const baseXp = 60;
    const weeklyBonus = this.progress.streak >= 7 ? 10 : 0;
    const xpGain = baseXp + weeklyBonus * newCount;
    this.progress.xp += xpGain;
    this.progress.level = this.calculateLevel(this.progress.xp);
  }

  private calculateLevel(xp: number): number {
    // Simple XP-to-level curve (100 XP per level).
    return Math.floor(xp / 100) + 1;
  }

  private calculateStreak(todayKey: string): number {
    // Streak advances only when completions happen on consecutive days.
    if (!this.progress.lastCompletionDate) {
      return 1;
    }

    if (this.progress.lastCompletionDate === todayKey) {
      return this.progress.streak;
    }

    const last = this.fromDateKey(this.progress.lastCompletionDate);
    const today = this.fromDateKey(todayKey);
    const diffDays = Math.round(
      (today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (diffDays === 1) {
      return this.progress.streak + 1;
    }

    return 1;
  }

  private toDateKey(date: Date): string {
    // Normalize dates to YYYY-MM-DD for reliable streak math.
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private fromDateKey(dateKey: string): Date {
    // Parse stored date keys into local Date objects.
    const [year, month, day] = dateKey.split('-').map((value) => Number(value));
    return new Date(year, (month ?? 1) - 1, day ?? 1);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
