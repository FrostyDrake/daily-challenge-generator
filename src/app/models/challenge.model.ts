export type ChallengeCategory = 'Fitness' | 'Focus' | 'Learning' | 'Social' | 'Random';
export type ChallengeDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  difficulty: ChallengeDifficulty;
  createdAt: string;
  completedAt?: string;
}

export type ChallengeTemplate = Omit<Challenge, 'id' | 'createdAt' | 'completedAt'>;
