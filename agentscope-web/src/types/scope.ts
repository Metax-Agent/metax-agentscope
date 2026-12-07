export interface ScopeMaterial {
  id: string;
  title: string;
  kind: 'tutorial' | 'evaluation';
  version: string;
  environment: string;
  body: string;
  resultKind?: 'historical' | 'reproduction' | 'synthetic' | 'unknown';
  taskInput?: string;
  expectedResult?: string;
  observedResult?: string;
  limitations?: string;
  verified?: boolean;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
  readingProgress?: {
    key: string;
    stepIds: string[];
  } | null;
}

export interface ScopeRepository {
  snapshot?: string;
  path?: string;
  kind?: string;
}

export interface ScopeProject {
  id: string;
  revision?: number;
  title: string;
  category: string;
  description: string;
  sourceUrl: string;
  version: string;
  body: string;
  materials: ScopeMaterial[];
  isDemo: boolean;
  repository?: ScopeRepository | null;
  publishedAt?: string;
  releaseNumber?: number;
  history?: unknown[];
  unpublishedAt?: string | null;
}

export interface ScopeShare {
  id: string;
  title: string;
  projectId: string;
  author: string;
  body: string;
  experienceType: 'experience' | 'failure' | 'question';
  isDemo?: boolean;
  publishedAt?: string;
  releaseNumber?: number;
  repoUrl?: string;
  repoVersion?: string;
}

export interface ScopeQuestion {
  id: string;
  targetKind: 'project' | 'share';
  targetId: string;
  author: string;
  question: string;
  answerAuthor?: string;
  answer?: string;
  resolved?: boolean;
  parentId?: string;
  publishedAt?: string;
  releaseNumber?: number;
}

export interface ScopeFeaturedItem {
  id: string;
  projectId: string;
  materialId: string;
  title: string;
  summary: string;
  order: number;
  enabled: boolean;
  primary?: boolean;
  steps?: string[];
  detail?: string;
  category?: string;
  projectTitle?: string;
  kind?: 'tutorial' | 'evaluation';
}

export interface ScopeContent {
  version: string;
  projects: ScopeProject[];
  shares: ScopeShare[];
  questions: ScopeQuestion[];
  categories: string[];
  featured: ScopeFeaturedItem[];
  accounts?: { member: boolean };
  trial?: { role: 'viewer' | 'member' | 'admin'; label: string };
}

export interface ScopeWalletEntry {
  id: string;
  kind: string;
  points: number;
  quota: number;
  at: string;
  reason?: string;
  requestId?: string;
}

export interface ScopeWallet {
  rules: {
    initialQuota: number;
    redeemPoints: number;
    redeemQuota: number;
    mockCost: number;
  };
  points: number;
  quota: number;
  claimed: boolean;
  key?: { active: boolean; suffix: string } | null;
  entries: ScopeWalletEntry[];
}
