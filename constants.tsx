
import { Match, User, Challenge } from './types.ts';

export const INITIAL_USER: User = {
  id: 'user_1',
  name: 'Alex Rivera',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
  balance: 0,
  winCount: 12,
};

export const MOCK_FRIENDS = [
  { id: 'f1', name: 'Jordan', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan' },
  { id: 'f2', name: 'Casey', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Casey' },
  { id: 'f3', name: 'Sam', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sam' },
];

export const OPEN_CHALLENGES: Challenge[] = [
  {
    id: 'c1',
    matchId: 'm1',
    creatorId: 'f1',
    creatorName: 'Jordan',
    creatorAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan',
    creatorPick: 'home',
    opponentId: null,
    stake: 500,
    pot: 1000,
    status: 'open',
    timestamp: Date.now() - 3600000,
  },
  {
    id: 'c2',
    matchId: 'm2',
    creatorId: 'f2',
    creatorName: 'Casey',
    creatorAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Casey',
    creatorPick: 'away',
    opponentId: null,
    stake: 1200,
    pot: 2400,
    status: 'open',
    timestamp: Date.now() - 7200000,
  },
  {
    id: 'c3',
    matchId: 'm1',
    creatorId: 'user_1',
    creatorName: 'Alex Rivera',
    creatorAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    creatorPick: 'home',
    opponentId: 'f3',
    opponentName: 'Sam',
    opponentAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sam',
    stake: 800,
    pot: 1600,
    status: 'completed',
    winnerId: 'user_1',
    winnerName: 'Alex Rivera',
    result: 'home',
    settledAt: Date.now() - 5400000,
    timestamp: Date.now() - 10800000,
  },
  {
    id: 'c4',
    matchId: 'm2',
    creatorId: 'f2',
    creatorName: 'Casey',
    creatorAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Casey',
    creatorPick: 'away',
    opponentId: 'user_1',
    opponentName: 'Alex Rivera',
    opponentAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    stake: 1200,
    pot: 2400,
    status: 'completed',
    winnerId: 'f2',
    winnerName: 'Casey',
    result: 'away',
    settledAt: Date.now() - 3600000,
    timestamp: Date.now() - 14400000,
  },
  {
    id: 'c5',
    matchId: 'm5',
    creatorId: 'user_1',
    creatorName: 'Alex Rivera',
    creatorAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    creatorPick: 'home',
    opponentId: 'f1',
    opponentName: 'Jordan',
    opponentAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan',
    stake: 600,
    pot: 1200,
    status: 'completed',
    winnerId: undefined,
    winnerName: 'Draw (Refunded)',
    result: 'draw',
    settledAt: Date.now() - 1800000,
    timestamp: Date.now() - 12600000,
  }
];

export const MOCK_MATCHES: Match[] = [
  // Soccer
  {
    id: 'm1',
    sport: 'Soccer',
    homeTeam: 'Real Madrid',
    awayTeam: 'Man City',
    homeLogo: 'https://upload.wikimedia.org/wikipedia/en/5/56/Real_Madrid_CF.svg',
    awayLogo: 'https://upload.wikimedia.org/wikipedia/en/e/eb/Manchester_City_FC_badge.svg',
    startTime: 'Live Now',
    odds: { home: 2.45, draw: 3.6, away: 2.8 },
    status: 'live'
  },
  {
    id: 'm5',
    sport: 'Soccer',
    homeTeam: 'Liverpool',
    awayTeam: 'Arsenal',
    homeLogo: 'https://upload.wikimedia.org/wikipedia/en/0/0c/Liverpool_FC.svg',
    awayLogo: 'https://upload.wikimedia.org/wikipedia/en/5/53/Arsenal_FC.svg',
    startTime: '16:00 Tomorrow',
    odds: { home: 2.1, draw: 3.4, away: 3.5 },
    status: 'upcoming'
  },
  {
    id: 'm6',
    sport: 'Soccer',
    homeTeam: 'Barcelona',
    awayTeam: 'Bayern Munich',
    homeLogo: 'https://upload.wikimedia.org/wikipedia/en/4/47/FC_Barcelona_%28crest%29.svg',
    awayLogo: 'https://upload.wikimedia.org/wikipedia/commons/1/1b/FC_Bayern_M%C3%BCnchen_logo_%282017%29.svg',
    startTime: '21:00 Wednesday',
    odds: { home: 2.6, draw: 3.8, away: 2.4 },
    status: 'upcoming'
  },
  // Basketball
  {
    id: 'm2',
    sport: 'Basketball',
    homeTeam: 'LA Lakers',
    awayTeam: 'GS Warriors',
    homeLogo: 'https://upload.wikimedia.org/wikipedia/commons/3/3c/Los_Angeles_Lakers_logo.svg',
    awayLogo: 'https://upload.wikimedia.org/wikipedia/en/0/01/Golden_State_Warriors_logo.svg',
    startTime: '03:00 Tomorrow',
    odds: { home: 1.85, away: 1.95 },
    status: 'upcoming'
  },
  {
    id: 'm14',
    sport: 'Basketball',
    homeTeam: 'Milwaukee Bucks',
    awayTeam: 'Phila 76ers',
    homeLogo: 'https://upload.wikimedia.org/wikipedia/en/4/4a/Milwaukee_Bucks_logo.svg',
    awayLogo: 'https://upload.wikimedia.org/wikipedia/en/1/14/Philadelphia_76ers_logo.svg',
    startTime: 'Live Now',
    odds: { home: 1.65, away: 2.2 },
    status: 'live'
  },
  // Tennis
  {
    id: 'm7',
    sport: 'Tennis',
    homeTeam: 'Carlos Alcaraz',
    awayTeam: 'Jannik Sinner',
    homeLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Alcaraz',
    awayLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Sinner',
    startTime: 'Live Now',
    odds: { home: 1.9, away: 1.95 },
    status: 'live'
  },
  // Volleyball
  {
    id: 'm8',
    sport: 'Volleyball',
    homeTeam: '🇧🇷 Brazil',
    awayTeam: '🇮🇹 Italy',
    homeLogo: 'https://flagcdn.com/br.svg',
    awayLogo: 'https://flagcdn.com/it.svg',
    startTime: 'Live Now',
    odds: { home: 1.75, away: 2.1 },
    status: 'live'
  },
  // Baseball
  {
    id: 'm9',
    sport: 'Baseball',
    homeTeam: 'NY Yankees',
    awayTeam: 'Boston Red Sox',
    homeLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Yankees',
    awayLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=RedSox',
    startTime: 'Live Now',
    odds: { home: 1.82, away: 2.0 },
    status: 'live'
  },
  // Ice Hockey
  {
    id: 'm10',
    sport: 'Ice Hockey',
    homeTeam: 'Toronto Maple Leafs',
    awayTeam: 'Boston Bruins',
    homeLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=MapleLeafs',
    awayLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Bruins',
    startTime: 'Live Now',
    odds: { home: 2.05, away: 1.8 },
    status: 'live'
  },
  // Table Tennis
  {
    id: 'm11',
    sport: 'Table Tennis',
    homeTeam: 'Ma Long',
    awayTeam: 'Fan Zhendong',
    homeLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=MaLong',
    awayLogo: 'https://api.dicebear.com/7.x/identicon/svg?seed=FanZhendong',
    startTime: 'Live Now',
    odds: { home: 2.15, away: 1.7 },
    status: 'live'
  }
];

export const SPORTS: { id: string; name: string; icon: string }[] = [
  { id: 'Soccer', name: 'Soccer', icon: 'fa-futbol' },
  { id: 'Tennis', name: 'Tennis', icon: 'fa-table-tennis-paddle-ball' },
  { id: 'Basketball', name: 'Basketball', icon: 'fa-basketball' },
  { id: 'Volleyball', name: 'Volleyball', icon: 'fa-volleyball' },
  { id: 'Baseball', name: 'Baseball', icon: 'fa-baseball' },
  { id: 'Ice Hockey', name: 'Ice Hockey', icon: 'fa-hockey-puck' },
  { id: 'Table Tennis', name: 'Table Tennis', icon: 'fa-table-tennis-paddle-ball' },
];
