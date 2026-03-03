import { Match, LiveSnapshot } from '../types';

type LiveMatchFetchResult = {
  snapshots: Record<string, LiveSnapshot>;
  liveMatchIds: string[];
};

type SportsDbEvent = Record<string, unknown>;

const DEFAULT_SPORTSDB_BASE = 'https://www.thesportsdb.com/api/v1/json/3';
const SPORTSDB_BASE = import.meta.env.VITE_LIVE_SPORTS_API_BASE || DEFAULT_SPORTSDB_BASE;
const SPORTS_TO_FETCH: Array<{ sport: Match['sport']; query: string }> = [
  { sport: 'Soccer', query: 'Soccer' },
  { sport: 'Basketball', query: 'Basketball' },
];

const TEAM_ALIASES: Record<string, string[]> = {
  'man city': ['manchester city', 'manchester city fc'],
  'real madrid': ['real madrid cf'],
  'gs warriors': ['golden state warriors', 'warriors'],
  'la lakers': ['los angeles lakers', 'lakers'],
  'phila 76ers': ['philadelphia 76ers', '76ers'],
  'bayern munich': ['fc bayern munich', 'bayern'],
};

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenize = (value: string): string[] => normalize(value).split(' ').filter(Boolean);

const parseNumeric = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
};

const parseMinute = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(1, Math.min(120, Math.floor(value)));
  if (typeof value === 'string') {
    const match = value.match(/(\d{1,3})/);
    if (match) return Math.max(1, Math.min(120, Number(match[1])));
  }
  return 1;
};

const collectAliases = (teamName: string): string[] => {
  const normalized = normalize(teamName);
  const aliases = TEAM_ALIASES[normalized] || [];
  return [teamName, ...aliases];
};

const teamSimilarity = (candidate: string, target: string): number => {
  const candidateTokens = new Set(tokenize(candidate));
  const targetTokens = tokenize(target);
  if (candidateTokens.size === 0 || targetTokens.length === 0) return 0;

  let overlap = 0;
  targetTokens.forEach((token) => {
    if (candidateTokens.has(token)) overlap += 1;
  });

  return overlap / Math.max(candidateTokens.size, targetTokens.length);
};

const bestTeamMatchScore = (candidate: string, target: string): number => {
  const options = collectAliases(target);
  return options.reduce((best, option) => Math.max(best, teamSimilarity(candidate, option)), 0);
};

const findBestMatch = (matches: Match[], sport: Match['sport'], homeTeam: string, awayTeam: string): Match | null => {
  let bestMatch: Match | null = null;
  let bestScore = 0;

  matches
    .filter((match) => match.sport === sport)
    .forEach((match) => {
      const directScore = bestTeamMatchScore(homeTeam, match.homeTeam) + bestTeamMatchScore(awayTeam, match.awayTeam);
      const swappedScore = bestTeamMatchScore(homeTeam, match.awayTeam) + bestTeamMatchScore(awayTeam, match.homeTeam);
      const score = Math.max(directScore, swappedScore);

      if (score > bestScore) {
        bestScore = score;
        bestMatch = match;
      }
    });

  return bestScore >= 1.2 ? bestMatch : null;
};

const fetchJsonWithTimeout = async (url: string, timeoutMs: number): Promise<unknown> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Live API request failed with status ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
};

const toEventList = (payload: unknown): SportsDbEvent[] => {
  if (!payload || typeof payload !== 'object') return [];
  const value = payload as Record<string, unknown>;
  const events = value.events;
  if (Array.isArray(events)) {
    return events.filter((event): event is SportsDbEvent => !!event && typeof event === 'object');
  }
  return [];
};

export const fetchExternalLiveSnapshots = async (matches: Match[]): Promise<LiveMatchFetchResult> => {
  try {
    const responses = await Promise.all(
      SPORTS_TO_FETCH.map(async ({ sport, query }) => {
        const url = `${SPORTSDB_BASE}/livescore.php?s=${encodeURIComponent(query)}`;
        const payload = await fetchJsonWithTimeout(url, 7000);
        return { sport, events: toEventList(payload) };
      })
    );

    const snapshots: Record<string, LiveSnapshot> = {};
    const liveMatchIds = new Set<string>();

    responses.forEach(({ sport, events }) => {
      events.forEach((event) => {
        const homeTeam = String(event.strHomeTeam ?? '').trim();
        const awayTeam = String(event.strAwayTeam ?? '').trim();
        if (!homeTeam || !awayTeam) return;

        const mappedMatch = findBestMatch(matches, sport, homeTeam, awayTeam);
        if (!mappedMatch) return;

        const homeScore = parseNumeric(event.intHomeScore ?? event.intHomeGoals);
        const awayScore = parseNumeric(event.intAwayScore ?? event.intAwayGoals);
        const minute = parseMinute(event.strProgress ?? event.intTime ?? event.strStatus);

        snapshots[mappedMatch.id] = { homeScore, awayScore, minute };
        liveMatchIds.add(mappedMatch.id);
      });
    });

    return { snapshots, liveMatchIds: Array.from(liveMatchIds) };
  } catch (error) {
    console.error('Live data fetch failed, using simulation fallback:', error);
    return { snapshots: {}, liveMatchIds: [] };
  }
};
