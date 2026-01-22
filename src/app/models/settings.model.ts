import { ChallengeCategory, ChallengeDifficulty } from './challenge.model';

export interface AppSettings {
  category: ChallengeCategory;
  difficulty: ChallengeDifficulty;
  shakeEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  category: 'Random',
  difficulty: 'Easy',
  shakeEnabled: true,
};
