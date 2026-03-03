
export type Sport = 'Soccer' | 'Tennis' | 'Basketball' | 'Volleyball' | 'Baseball' | 'Ice Hockey' | 'Table Tennis' | 'Esports' | 'NFL';

export interface Match {
  id: string;
  sport: Sport;
  homeTeam: string;
  awayTeam: string;
  homeLogo: string;
  awayLogo: string;
  startTime: string;
  odds: {
    home: number;
    draw?: number;
    away: number;
  };
  status: 'upcoming' | 'live' | 'finished';
}

export interface Challenge {
  id: string;
  matchId: string;
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  creatorPick: 'home' | 'draw' | 'away';
  opponentId: string | null; // null if open
  opponentName?: string;
  opponentAvatar?: string;
  stake: number;
  pot: number;
  status: 'open' | 'active' | 'completed';
  timestamp: number;
  winnerId?: string;
  winnerName?: string;
  result?: 'home' | 'draw' | 'away';
  settledAt?: number;
}

export interface User {
  id: string;
  name: string;
  avatar: string;
  balance: number;
  winCount: number;
}

export interface AIInsight {
  analysis: string;
  confidence: number;
  prediction: string;
  suggestedWager: string;
}

export interface LiveSnapshot {
  homeScore: number;
  awayScore: number;
  minute: number;
}
