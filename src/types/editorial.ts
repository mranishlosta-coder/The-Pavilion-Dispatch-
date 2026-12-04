export type ArticleCategory =
  | 'IPL'
  | 'International'
  | 'Match Report'
  | 'Tactics'
  | 'Auction & Transfers';

export type IplTeamCode =
  | 'None'
  | 'All Teams'
  | 'CSK'
  | 'MI'
  | 'RCB'
  | 'KKR'
  | 'SRH'
  | 'RR'
  | 'DC'
  | 'PBKS'
  | 'GT'
  | 'LSG';

export type FranchiseCode = Exclude<IplTeamCode, 'None' | 'All Teams'>;

export interface ArticleRecord {
  id: string;
  title: string;
  deck: string;
  body: string;
  category: ArticleCategory;
  iplTeam: IplTeamCode;
  coverImage: string;
  coverCaption: string;
  authorId: string;
  authorName: string;
  status: 'published' | 'draft';
  featured: boolean;
  readMinutes: number;
  createdAtMs: number;
  updatedAtMs: number;
  isStarterSeed?: boolean;
}

export interface IplBriefingRecord {
  teamCode: FranchiseCode;
  teamName: string;
  city: string;
  homeGround: string;
  captain: string;
  titlesWon: number;
  seasonBrief: string;
  authorId: string;
  updatedAtMs: number;
  isStarterSeed?: boolean;
}

export const ARTICLE_LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 160,
  DECK_MIN: 5,
  DECK_MAX: 320,
  BODY_MIN: 20,
  BODY_MAX: 25000,
  COVER_IMAGE_MAX: 500,
  COVER_CAPTION_MAX: 240,
  AUTHOR_NAME_MIN: 1,
  AUTHOR_NAME_MAX: 80,
  READ_MINUTES_MIN: 1,
  READ_MINUTES_MAX: 60,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export const BRIEFING_LIMITS = {
  TEAM_NAME_MIN: 2,
  TEAM_NAME_MAX: 60,
  CITY_MIN: 2,
  CITY_MAX: 60,
  GROUND_MIN: 2,
  GROUND_MAX: 100,
  CAPTAIN_MIN: 2,
  CAPTAIN_MAX: 80,
  TITLES_MIN: 0,
  TITLES_MAX: 20,
  SEASON_BRIEF_MIN: 10,
  SEASON_BRIEF_MAX: 2000,
} as const;

export type AdSlotId = 'top-banner' | 'in-feed' | 'article-footer';

export const AD_SLOT_IDS: AdSlotId[] = [
  'top-banner',
  'in-feed',
  'article-footer',
];

export interface AdSlotRecord {
  slotId: AdSlotId;
  enabled: boolean;
  adType: 'sponsor' | 'adsense';
  sponsorLabel: string;
  headline: string;
  description: string;
  ctaText: string;
  targetUrl: string;
  logoUrl: string;
  adsenseClientId: string;
  adsenseSlotId: string;
  updatedAtMs: number;
}

export const AD_SLOT_LIMITS = {
  SPONSOR_LABEL_MAX: 60,
  HEADLINE_MAX: 120,
  DESCRIPTION_MAX: 240,
  CTA_MAX: 40,
  TARGET_URL_MAX: 400,
  LOGO_URL_MAX: 50000,
  ADSENSE_ID_MAX: 40,
} as const;

export const DEFAULT_AD_SLOTS: Record<AdSlotId, AdSlotRecord> = {
  'top-banner': {
    slotId: 'top-banner',
    enabled: true,
    adType: 'sponsor',
    sponsorLabel: 'Myntra Affiliate',
    headline: 'Matchday Sportswear, Fan Apparel & Footwear on Myntra',
    description:
      'Shop trending activewear and lifestyle essentials. Affiliate link — we may earn a commission at no extra cost to you.',
    ctaText: 'Buy on Myntra',
    targetUrl: 'https://myntr.it/gbc9t52',
    logoUrl: '',
    adsenseClientId: '',
    adsenseSlotId: '',
    updatedAtMs: 0,
  },
  'in-feed': {
    slotId: 'in-feed',
    enabled: true,
    adType: 'sponsor',
    sponsorLabel: 'Myntra Affiliate',
    headline: 'Shop Cricket Sportswear, Jerseys & Matchday Gear on Myntra',
    description:
      'Discover athletic apparel, sneakers, and everyday essentials on Myntra. Affiliate link — we may earn a commission at no extra cost to you.',
    ctaText: 'Buy on Myntra',
    targetUrl: 'https://myntr.it/gbc9t52',
    logoUrl: '',
    adsenseClientId: '',
    adsenseSlotId: '',
    updatedAtMs: 0,
  },
  'article-footer': {
    slotId: 'article-footer',
    enabled: true,
    adType: 'sponsor',
    sponsorLabel: 'Myntra Affiliate',
    headline: 'Upgrade Your Matchday Wardrobe on Myntra',
    description:
      'Explore cricket-inspired activewear, caps, and footwear on Myntra. Affiliate link — we may earn a commission at no extra cost to you.',
    ctaText: 'Buy on Myntra',
    targetUrl: 'https://myntr.it/gbc9t52',
    logoUrl: '',
    adsenseClientId: '',
    adsenseSlotId: '',
    updatedAtMs: 0,
  },
};

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'IPL',
  'International',
  'Match Report',
  'Tactics',
  'Auction & Transfers',
];

export const IPL_FRANCHISE_CODES: FranchiseCode[] = [
  'CSK',
  'MI',
  'RCB',
  'KKR',
  'SRH',
  'RR',
  'DC',
  'PBKS',
  'GT',
  'LSG',
];

export const ALL_IPL_TEAM_OPTIONS: IplTeamCode[] = [
  'None',
  'All Teams',
  ...IPL_FRANCHISE_CODES,
];

export interface CoverPreset {
  id: string;
  label: string;
  path: string;
  defaultCaption: string;
}

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'stadium-night',
    label: 'Floodlit IPL Stadium',
    path: '/src/assets/images/hero_ipl_stadium_1796373069871.jpg',
    defaultCaption: 'Fig. 1 — Under the floodlights during a packed evening IPL fixture.',
  },
  {
    id: 'cover-drive',
    label: 'Classic Cover Drive',
    path: '/src/assets/images/feature_cricket_batter_1796373069851.jpg',
    defaultCaption: 'Fig. 2 — Front-foot timing through the off side in late afternoon light.',
  },
  {
    id: 'white-ball-stumps',
    label: 'White Ball & Stumps',
    path: '/src/assets/images/feature_ipl_tactics_1796373071490.jpg',
    defaultCaption: 'Fig. 3 — White leather seam resting beside the timber before the evening toss.',
  },
  {
    id: 'fast-bowler',
    label: 'Pace Under Lights',
    path: '/src/assets/images/feature_bowler_action_1796373070667.jpg',
    defaultCaption: 'Fig. 4 — High-release pace attack targeting the powerplay corridor.',
  },
  {
    id: 'press-desk',
    label: 'Press Box Scorebook',
    path: '/src/assets/images/author_editorial_desk_1796373070768.jpg',
    defaultCaption: 'Fig. 5 — Hand-inked match notes from the press gallery.',
  },
];

export const STARTER_IPL_BRIEFINGS: IplBriefingRecord[] = [
  {
    teamCode: 'CSK',
    teamName: 'Chennai Super Kings',
    city: 'Chennai',
    homeGround: 'M. A. Chidambaram Stadium',
    captain: 'Ruturaj Gaikwad',
    titlesWon: 5,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'MI',
    teamName: 'Mumbai Indians',
    city: 'Mumbai',
    homeGround: 'Wankhede Stadium',
    captain: 'Hardik Pandya',
    titlesWon: 5,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'RCB',
    teamName: 'Royal Challengers Bengaluru',
    city: 'Bengaluru',
    homeGround: 'M. Chinnaswamy Stadium',
    captain: 'Rajat Patidar',
    titlesWon: 0,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'KKR',
    teamName: 'Kolkata Knight Riders',
    city: 'Kolkata',
    homeGround: 'Eden Gardens',
    captain: 'Ajinkya Rahane',
    titlesWon: 3,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'SRH',
    teamName: 'Sunrisers Hyderabad',
    city: 'Hyderabad',
    homeGround: 'Rajiv Gandhi International Stadium',
    captain: 'Pat Cummins',
    titlesWon: 1,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'RR',
    teamName: 'Rajasthan Royals',
    city: 'Jaipur',
    homeGround: 'Sawai Mansingh Stadium',
    captain: 'Sanju Samson',
    titlesWon: 1,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'DC',
    teamName: 'Delhi Capitals',
    city: 'New Delhi',
    homeGround: 'Arun Jaitley Stadium',
    captain: 'Axar Patel',
    titlesWon: 0,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'PBKS',
    teamName: 'Punjab Kings',
    city: 'Mullanpur',
    homeGround: 'Maharaja Yadavindra Singh Stadium',
    captain: 'Shreyas Iyer',
    titlesWon: 0,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'GT',
    teamName: 'Gujarat Titans',
    city: 'Ahmedabad',
    homeGround: 'Narendra Modi Stadium',
    captain: 'Shubman Gill',
    titlesWon: 1,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
  {
    teamCode: 'LSG',
    teamName: 'Lucknow Super Giants',
    city: 'Lucknow',
    homeGround: 'Ekana Cricket Stadium',
    captain: 'Rishabh Pant',
    titlesWon: 0,
    seasonBrief: 'No team note posted yet.',
    authorId: 'starter-desk',
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSeed: true,
  },
];
