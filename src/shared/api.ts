export type Warning = {
  id: string;
  username: string;
  rule: string;
  note: string;
  modUsername: string;
  timestamp: number;
  postUrl?: string;
  severity: 'warning' | 'final-warning';
};

export type ModGuardSettings = {
  tempBanThreshold: number;
  tempBanDays: number;
  permBanThreshold: number;
};

export const DEFAULT_SETTINGS: ModGuardSettings = {
  tempBanThreshold: 3,
  tempBanDays: 7,
  permBanThreshold: 5,
};

export const RULES = [
  'Spam',
  'Harassment or bullying',
  'Misinformation',
  'Self-promotion',
  'Off-topic',
  'Hate speech',
  'Doxxing',
  'Other',
] as const;

export type DashboardInitResponse = {
  type: 'init';
  postId: string;
  username: string;
  isMod: boolean;
  totalWarnings: number;
  totalWarnedUsers: number;
  recentWarnings: Warning[];
  settings: ModGuardSettings;
};

export type UserWarningsResponse = {
  type: 'user-warnings';
  username: string;
  warnings: Warning[];
  strikeCount: number;
  settings: ModGuardSettings;
};

export type AllUsersResponse = {
  type: 'all-users';
  users: { username: string; strikeCount: number; lastWarning: Warning }[];
};
