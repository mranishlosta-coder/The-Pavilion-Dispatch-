import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  AD_SLOT_IDS,
  AD_SLOT_LIMITS,
  AdSlotId,
  AdSlotRecord,
  ARTICLE_CATEGORIES,
  ARTICLE_LIMITS,
  ArticleCategory,
  ArticleRecord,
  BRIEFING_LIMITS,
  DEFAULT_AD_SLOTS,
  FranchiseCode,
  IPL_FRANCHISE_CODES,
  IplBriefingRecord,
  IplTeamCode,
} from '../types/editorial';
import { db, handleFirestoreError, OperationType } from './firebase';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapArticleDoc(id: string, data: Record<string, unknown>): ArticleRecord {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Untitled Dispatch',
    deck: typeof data.deck === 'string' ? data.deck : '',
    body: typeof data.body === 'string' ? data.body : '',
    category: ARTICLE_CATEGORIES.includes(data.category as ArticleCategory)
      ? (data.category as ArticleCategory)
      : 'IPL',
    iplTeam: (typeof data.iplTeam === 'string' ? data.iplTeam : 'None') as IplTeamCode,
    coverImage: typeof data.coverImage === 'string' ? data.coverImage : '',
    coverCaption: typeof data.coverCaption === 'string' ? data.coverCaption : '',
    authorId: typeof data.authorId === 'string' ? data.authorId : '',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Correspondent',
    status: data.status === 'draft' ? 'draft' : 'published',
    featured: Boolean(data.featured),
    readMinutes: typeof data.readMinutes === 'number' ? data.readMinutes : 3,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
    isStarterSeed: false,
  };
}

function mapBriefingDoc(id: string, data: Record<string, unknown>): IplBriefingRecord {
  const code = IPL_FRANCHISE_CODES.includes(id as FranchiseCode)
    ? (id as FranchiseCode)
    : 'CSK';
  return {
    teamCode: code,
    teamName: typeof data.teamName === 'string' ? data.teamName : code,
    city: typeof data.city === 'string' ? data.city : '',
    homeGround: typeof data.homeGround === 'string' ? data.homeGround : '',
    captain: typeof data.captain === 'string' ? data.captain : '',
    titlesWon: typeof data.titlesWon === 'number' ? data.titlesWon : 0,
    seasonBrief: typeof data.seasonBrief === 'string' ? data.seasonBrief : '',
    authorId: typeof data.authorId === 'string' ? data.authorId : '',
    updatedAtMs: toMillis(data.updatedAt),
    isStarterSeed: false,
  };
}

function mapAdSlotDoc(id: string, data: Record<string, unknown>): AdSlotRecord {
  const slotId: AdSlotId = AD_SLOT_IDS.includes(id as AdSlotId)
    ? (id as AdSlotId)
    : 'top-banner';
  const fallback = DEFAULT_AD_SLOTS[slotId];
  return {
    slotId,
    enabled: Boolean(data.enabled),
    adType: data.adType === 'adsense' ? 'adsense' : 'sponsor',
    sponsorLabel:
      typeof data.sponsorLabel === 'string' ? data.sponsorLabel : fallback.sponsorLabel,
    headline: typeof data.headline === 'string' ? data.headline : fallback.headline,
    description:
      typeof data.description === 'string' ? data.description : fallback.description,
    ctaText: typeof data.ctaText === 'string' ? data.ctaText : fallback.ctaText,
    targetUrl: typeof data.targetUrl === 'string' ? data.targetUrl : fallback.targetUrl,
    logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : fallback.logoUrl,
    adsenseClientId:
      typeof data.adsenseClientId === 'string' ? data.adsenseClientId : '',
    adsenseSlotId: typeof data.adsenseSlotId === 'string' ? data.adsenseSlotId : '',
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function subscribeToPublishedArticles(
  onData: (articles: ArticleRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'articles';
  const q = query(collection(db, path), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapArticleDoc(d.id, d.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeToAllArticlesAdmin(
  onData: (articles: ArticleRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'articles';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapArticleDoc(d.id, d.data()))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeToIplBriefings(
  onData: (briefings: IplBriefingRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'iplBriefings';
  const q = query(
    collection(db, path),
    where('teamCode', 'in', IPL_FRANCHISE_CODES)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapBriefingDoc(d.id, d.data()));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeToAdSlots(
  onData: (slots: Record<AdSlotId, AdSlotRecord>) => void,
  onError?: (err: Error) => void
) {
  const path = 'adSlots';
  const q = query(collection(db, path), where('slotId', 'in', AD_SLOT_IDS));
  return onSnapshot(
    q,
    (snapshot) => {
      const merged: Record<AdSlotId, AdSlotRecord> = {
        'top-banner': { ...DEFAULT_AD_SLOTS['top-banner'] },
        'in-feed': { ...DEFAULT_AD_SLOTS['in-feed'] },
        'article-footer': { ...DEFAULT_AD_SLOTS['article-footer'] },
      };
      for (const d of snapshot.docs) {
        const mapped = mapAdSlotDoc(d.id, d.data());
        merged[mapped.slotId] = mapped;
      }
      onData(merged);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export interface ArticleInput {
  title: string;
  deck: string;
  body: string;
  category: ArticleCategory;
  iplTeam: IplTeamCode;
  coverImage: string;
  coverCaption: string;
  status: 'published' | 'draft';
  featured: boolean;
}

export function computeReadMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 180));
  return Math.min(ARTICLE_LIMITS.READ_MINUTES_MAX, mins);
}

export function sanitizeArticleInput(input: ArticleInput) {
  const title = input.title.trim().slice(0, ARTICLE_LIMITS.TITLE_MAX);
  const deck = input.deck.trim().slice(0, ARTICLE_LIMITS.DECK_MAX);
  const body = input.body.trim().slice(0, ARTICLE_LIMITS.BODY_MAX);
  const coverImage = input.coverImage.trim().slice(0, ARTICLE_LIMITS.COVER_IMAGE_MAX);
  const coverCaption = input.coverCaption.trim().slice(0, ARTICLE_LIMITS.COVER_CAPTION_MAX);

  if (title.length < ARTICLE_LIMITS.TITLE_MIN) {
    throw new Error(`Headline must be at least ${ARTICLE_LIMITS.TITLE_MIN} characters.`);
  }
  if (deck.length < ARTICLE_LIMITS.DECK_MIN) {
    throw new Error(`Summary must be at least ${ARTICLE_LIMITS.DECK_MIN} characters.`);
  }
  if (body.length < ARTICLE_LIMITS.BODY_MIN) {
    throw new Error(`Article body must be at least ${ARTICLE_LIMITS.BODY_MIN} characters.`);
  }

  return {
    title,
    deck,
    body,
    category: input.category,
    iplTeam: input.iplTeam,
    coverImage,
    coverCaption,
    status: input.status,
    featured: input.featured,
    readMinutes: computeReadMinutes(body),
  };
}

export async function createArticle(user: User, input: ArticleInput): Promise<string> {
  const clean = sanitizeArticleInput(input);
  const authorName = (user.displayName || user.email?.split('@')[0] || 'Cricket Desk')
    .trim()
    .slice(0, ARTICLE_LIMITS.AUTHOR_NAME_MAX);

  const path = 'articles';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...clean,
      authorId: user.uid,
      authorName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateArticle(
  articleId: string,
  input: ArticleInput
): Promise<void> {
  if (!ARTICLE_LIMITS.ID_PATTERN.test(articleId)) {
    throw new Error('Invalid article identifier.');
  }
  const clean = sanitizeArticleInput(input);
  const path = `articles/${articleId}`;
  try {
    await updateDoc(doc(db, 'articles', articleId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function quickUpdateArticleFlags(
  articleId: string,
  patch: { status?: 'published' | 'draft'; featured?: boolean }
): Promise<void> {
  if (!ARTICLE_LIMITS.ID_PATTERN.test(articleId)) {
    throw new Error('Invalid article identifier.');
  }
  const path = `articles/${articleId}`;
  try {
    await updateDoc(doc(db, 'articles', articleId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeArticle(articleId: string): Promise<void> {
  if (!ARTICLE_LIMITS.ID_PATTERN.test(articleId)) {
    throw new Error('Invalid article identifier.');
  }
  const path = `articles/${articleId}`;
  try {
    await deleteDoc(doc(db, 'articles', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveIplBriefing(
  user: User,
  briefing: Omit<IplBriefingRecord, 'authorId' | 'updatedAtMs' | 'isStarterSeed'>,
  existsInDb: boolean
): Promise<void> {
  const teamName = briefing.teamName.trim().slice(0, BRIEFING_LIMITS.TEAM_NAME_MAX);
  const city = briefing.city.trim().slice(0, BRIEFING_LIMITS.CITY_MAX);
  const homeGround = briefing.homeGround.trim().slice(0, BRIEFING_LIMITS.GROUND_MAX);
  const captain = briefing.captain.trim().slice(0, BRIEFING_LIMITS.CAPTAIN_MAX);
  const seasonBrief = briefing.seasonBrief.trim().slice(0, BRIEFING_LIMITS.SEASON_BRIEF_MAX);
  const titlesWon = Math.min(
    BRIEFING_LIMITS.TITLES_MAX,
    Math.max(BRIEFING_LIMITS.TITLES_MIN, Math.round(briefing.titlesWon))
  );

  if (captain.length < BRIEFING_LIMITS.CAPTAIN_MIN) {
    throw new Error('Captain name must be at least 2 characters.');
  }
  if (seasonBrief.length < BRIEFING_LIMITS.SEASON_BRIEF_MIN) {
    throw new Error('Season brief must be at least 10 characters.');
  }

  const path = `iplBriefings/${briefing.teamCode}`;
  try {
    if (existsInDb) {
      await updateDoc(doc(db, 'iplBriefings', briefing.teamCode), {
        teamName,
        city,
        homeGround,
        captain,
        titlesWon,
        seasonBrief,
        authorId: user.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'iplBriefings', briefing.teamCode), {
        teamCode: briefing.teamCode,
        teamName,
        city,
        homeGround,
        captain,
        titlesWon,
        seasonBrief,
        authorId: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInDb ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export function isSafeLogoUrl(url: string): boolean {
  if (!url) return true;
  if (/^https?:\/\//i.test(url)) return true;
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(url);
}

export async function saveAdSlot(
  slot: Omit<AdSlotRecord, 'updatedAtMs'>,
  existsInDb: boolean
): Promise<void> {
  const targetUrl = slot.targetUrl.trim().slice(0, AD_SLOT_LIMITS.TARGET_URL_MAX);
  if (
    slot.adType === 'sponsor' &&
    slot.enabled &&
    targetUrl &&
    !/^https?:\/\//i.test(targetUrl)
  ) {
    throw new Error('Target URL must begin with https:// or http://');
  }

  const logoUrl = (slot.logoUrl || '').trim();
  if (logoUrl.length > AD_SLOT_LIMITS.LOGO_URL_MAX) {
    throw new Error('Brand logo image is too large. Please choose a smaller logo or paste an HTTPS image link.');
  }
  if (!isSafeLogoUrl(logoUrl)) {
    throw new Error('Brand logo must be an https:// image link or an uploaded PNG/JPG/WebP image.');
  }

  const payload = {
    slotId: slot.slotId,
    enabled: Boolean(slot.enabled),
    adType: slot.adType,
    sponsorLabel: slot.sponsorLabel.trim().slice(0, AD_SLOT_LIMITS.SPONSOR_LABEL_MAX),
    headline: slot.headline.trim().slice(0, AD_SLOT_LIMITS.HEADLINE_MAX),
    description: slot.description.trim().slice(0, AD_SLOT_LIMITS.DESCRIPTION_MAX),
    ctaText: slot.ctaText.trim().slice(0, AD_SLOT_LIMITS.CTA_MAX),
    targetUrl,
    logoUrl,
    adsenseClientId: slot.adsenseClientId.trim().slice(0, AD_SLOT_LIMITS.ADSENSE_ID_MAX),
    adsenseSlotId: slot.adsenseSlotId.trim().slice(0, AD_SLOT_LIMITS.ADSENSE_ID_MAX),
    updatedAt: serverTimestamp(),
  };

  const path = `adSlots/${slot.slotId}`;
  try {
    if (existsInDb) {
      await updateDoc(doc(db, 'adSlots', slot.slotId), {
        enabled: payload.enabled,
        adType: payload.adType,
        sponsorLabel: payload.sponsorLabel,
        headline: payload.headline,
        description: payload.description,
        ctaText: payload.ctaText,
        targetUrl: payload.targetUrl,
        logoUrl: payload.logoUrl,
        adsenseClientId: payload.adsenseClientId,
        adsenseSlotId: payload.adsenseSlotId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'adSlots', slot.slotId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, existsInDb ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
