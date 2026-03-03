
import React, { useState, useEffect, useRef } from 'react';
import { MOCK_MATCHES, INITIAL_USER, OPEN_CHALLENGES, MOCK_FRIENDS } from './constants.tsx';
import { Match, User, Challenge, AIInsight, LiveSnapshot } from './types.ts';
import { getMatchInsight } from './services/geminiService.ts';
import { fetchExternalLiveSnapshots } from './services/liveMatchService.ts';

const Badge = ({ status }: { status: string }) => {
  const colors: Record<string, string> = {
    live: 'bg-red-500/20 text-red-400 border-red-500/50',
    upcoming: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
    open: 'bg-green-500/20 text-green-400 border-green-500/50',
    active: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
    finished: 'bg-slate-500/20 text-slate-300 border-slate-500/50',
    completed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
  };
  return (
    <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full border ${colors[status] || colors.upcoming}`}>
      {status === 'live' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse mr-1"></span>}
      {status}
    </span>
  );
};

export default function App() {
  type FriendContact = {
    id: string;
    name: string;
    avatar: string;
    addedAt: number;
  };

  type InvitePayload = {
    ref: string;
    name: string;
    invite: string;
  };

  type GlitterPiece = {
    id: string;
    left: string;
    delay: string;
    duration: string;
    size: string;
    symbol: string;
    rotate: string;
  };

  const [user, setUser] = useState<User>(INITIAL_USER);
  const [matches, setMatches] = useState<Match[]>(MOCK_MATCHES);
  const [activeTab, setActiveTab] = useState<string>('All');
  const [challenges, setChallenges] = useState<Challenge[]>(OPEN_CHALLENGES);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [betAmount, setBetAmount] = useState<string>('500');
  const [selection, setSelection] = useState<'home' | 'draw' | 'away'>('home');
  const [aiInsight, setAiInsight] = useState<AIInsight | null>(null);
  const [isInsightLoading, setIsInsightLoading] = useState(false);
  const [showBetModal, setShowBetModal] = useState(false);
  const [showAddCashModal, setShowAddCashModal] = useState(false);
  const [showRedrawModal, setShowRedrawModal] = useState(false);
  const [showDuelInviteModal, setShowDuelInviteModal] = useState(false);
  const [duelInviteTargetId, setDuelInviteTargetId] = useState<string | null>(null);
  const [showIncomingInviteModal, setShowIncomingInviteModal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [viewSection, setViewSection] = useState<'lobby' | 'active' | 'history' | 'friends' | 'contact'>('lobby');
  const [isPlacingBet, setIsPlacingBet] = useState(false);
  const [pendingChallengeId, setPendingChallengeId] = useState<string | null>(null);
  const [liveSnapshots, setLiveSnapshots] = useState<Record<string, LiveSnapshot>>({});
  const [externalLiveSnapshots, setExternalLiveSnapshots] = useState<Record<string, LiveSnapshot>>({});
  const [displayNameDraft, setDisplayNameDraft] = useState(user.name);
  const [inviteToken, setInviteToken] = useState(() => Math.random().toString(36).slice(2, 10));
  const [inviteCopied, setInviteCopied] = useState(false);
  const [friendLinkDraft, setFriendLinkDraft] = useState('');
  const [incomingInvite, setIncomingInvite] = useState<InvitePayload | null>(null);
  const [friends, setFriends] = useState<FriendContact[]>(
    MOCK_FRIENDS.map((friend) => ({
      ...friend,
      addedAt: Date.now(),
    }))
  );
  const [cashAmountDraft, setCashAmountDraft] = useState('1000');
  const [redrawAmountDraft, setRedrawAmountDraft] = useState('500');
  const [bankNameDraft, setBankNameDraft] = useState('');
  const [accountNumberDraft, setAccountNumberDraft] = useState('');
  const [lastRedrawDetails, setLastRedrawDetails] = useState<{ bankName: string; accountNumber: string } | null>(null);
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [pushNotifications, setPushNotifications] = useState(true);
  const [preferRealTimeFeed, setPreferRealTimeFeed] = useState(true);
  const [showWinBurst, setShowWinBurst] = useState(false);
  const [glitterPieces, setGlitterPieces] = useState<GlitterPiece[]>([]);
  const insightRequestIdRef = useRef(0);
  const externalLiveIdsRef = useRef<Set<string>>(new Set());

  const extractInviteFromUrl = (rawUrl: string): InvitePayload | null => {
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      const ref = parsed.searchParams.get('ref')?.trim() || '';
      const name = parsed.searchParams.get('name')?.trim() || '';
      const invite = parsed.searchParams.get('invite')?.trim() || '';
      if (!ref || !invite) return null;
      return {
        ref,
        name: name || 'Friend',
        invite,
      };
    } catch {
      return null;
    }
  };

  const clearInviteQueryFromLocation = () => {
    const basePath = window.location.pathname === '/add-friend' ? '/' : window.location.pathname;
    window.history.replaceState({}, '', basePath);
  };

  const addFriendIfValid = (payload: InvitePayload): boolean => {
    if (payload.ref === user.id) {
      alert('You cannot add yourself as a friend.');
      return false;
    }

    const alreadyAdded = friends.some((friend) => friend.id === payload.ref);
    if (alreadyAdded) {
      alert('This friend is already in your list.');
      return false;
    }

    setFriends((prev) => [
      {
        id: payload.ref,
        name: decodeURIComponent(payload.name),
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(payload.name)}`,
        addedAt: Date.now(),
      },
      ...prev,
    ]);
    return true;
  };

  useEffect(() => {
    if (showBetModal || showSettings || showProfile || showAddCashModal || showRedrawModal || showIncomingInviteModal || showDuelInviteModal) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [showBetModal, showSettings, showProfile, showAddCashModal, showRedrawModal, showIncomingInviteModal, showDuelInviteModal]);

  useEffect(() => {
    if (!showProfile) return;
    setDisplayNameDraft(user.name);
    setInviteCopied(false);
  }, [showProfile, user.name]);

  useEffect(() => {
    const payload = extractInviteFromUrl(window.location.href);
    if (!payload) return;
    if (payload.ref === user.id) {
      clearInviteQueryFromLocation();
      return;
    }
    setIncomingInvite(payload);
    setShowIncomingInviteModal(true);
  }, [user.id]);

  useEffect(() => {
    setLiveSnapshots(() => {
      const initial: Record<string, LiveSnapshot> = {};
      matches.forEach((match) => {
        if (match.status === 'live') {
          initial[match.id] = {
            homeScore: Math.floor(Math.random() * 2),
            awayScore: Math.floor(Math.random() * 2),
            minute: Math.floor(Math.random() * 65) + 10,
          };
        }
      });
      return initial;
    });
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadExternalSnapshots = async () => {
      if (!preferRealTimeFeed) {
        externalLiveIdsRef.current = new Set();
        setExternalLiveSnapshots({});
        return;
      }

      const { snapshots, liveMatchIds } = await fetchExternalLiveSnapshots(matches);
      if (!isMounted) return;

      externalLiveIdsRef.current = new Set(liveMatchIds);
      setExternalLiveSnapshots(snapshots);

      if (liveMatchIds.length > 0) {
        const liveIds = new Set(liveMatchIds);
        setMatches((prevMatches) =>
          prevMatches.map((match) =>
            liveIds.has(match.id) && match.status !== 'live'
              ? { ...match, status: 'live', startTime: 'Live Now' }
              : match
          )
        );
      }
    };

    loadExternalSnapshots();
    const externalTimer = setInterval(loadExternalSnapshots, 30000);

    return () => {
      isMounted = false;
      clearInterval(externalTimer);
    };
  }, [preferRealTimeFeed]);

  useEffect(() => {
    const timer = setInterval(() => {
      setMatches((prevMatches) => {
        if (externalLiveIdsRef.current.size > 0) return prevMatches;

        const hasLiveMatch = prevMatches.some((match) => match.status === 'live');
        if (hasLiveMatch) return prevMatches;

        const nextUpcoming = prevMatches.find((match) => match.status === 'upcoming');
        if (!nextUpcoming) return prevMatches;

        setLiveSnapshots((prevSnapshots) => ({
          ...prevSnapshots,
          [nextUpcoming.id]: { homeScore: 0, awayScore: 0, minute: 1 },
        }));

        return prevMatches.map((match) =>
          match.id === nextUpcoming.id
            ? { ...match, status: 'live', startTime: "Live Now" }
            : match
        );
      });

      setLiveSnapshots((prevSnapshots) => {
        const updated: Record<string, LiveSnapshot> = { ...prevSnapshots };
        const finishedIds: string[] = [];
        Object.entries(updated).forEach(([matchId, snapshot]) => {
          if (externalLiveIdsRef.current.has(matchId)) return;

          if (snapshot.minute >= 90) {
            updated[matchId] = { ...snapshot, minute: 90 };
            finishedIds.push(matchId);
            return;
          }

          const goalRoll = Math.random();
          let homeScore = snapshot.homeScore;
          let awayScore = snapshot.awayScore;
          const minute = Math.min(snapshot.minute + Math.floor(Math.random() * 3) + 1, 90);

          if (goalRoll > 0.88) {
            if (Math.random() > 0.5) homeScore += 1;
            else awayScore += 1;
          }

          updated[matchId] = { homeScore, awayScore, minute };

          if (minute >= 90) {
            finishedIds.push(matchId);
          }
        });

        if (finishedIds.length > 0) {
          const finishedSet = new Set(finishedIds);
          setMatches((prevMatches) =>
            prevMatches.map((match) =>
              finishedSet.has(match.id) && match.status !== 'finished'
                ? { ...match, status: 'finished', startTime: 'Final' }
                : match
            )
          );
        }

        return updated;
      });
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const finishedExternalMatchIds = Object.entries(externalLiveSnapshots)
      .filter(([, snapshot]) => snapshot.minute >= 90)
      .map(([matchId]) => matchId);

    if (finishedExternalMatchIds.length === 0) return;

    const finishedSet = new Set(finishedExternalMatchIds);
    setMatches((prevMatches) =>
      prevMatches.map((match) =>
        finishedSet.has(match.id) && match.status !== 'finished'
          ? { ...match, status: 'finished', startTime: 'Final' }
          : match
      )
    );
  }, [externalLiveSnapshots]);

  const filteredMatches = activeTab === 'All' 
    ? matches 
    : matches.filter(m => m.sport === activeTab);

  const liveCountBySport = matches.reduce<Record<string, number>>((counts, match) => {
    if (match.status !== 'live') return counts;
    counts[match.sport] = (counts[match.sport] || 0) + 1;
    return counts;
  }, {});

  const totalLiveMatches = Object.values(liveCountBySport).reduce((sum, count) => sum + count, 0);
  const hasUnsettledUserDuel = challenges.some(
    (challenge) => challenge.status === 'active' && (challenge.creatorId === user.id || challenge.opponentId === user.id)
  );
  const getMatchMinute = (matchId: string) => {
    const snapshot = externalLiveSnapshots[matchId] ?? liveSnapshots[matchId];
    return snapshot?.minute ?? 0;
  };

  const isMatchEligibleForDuel = (match: Match | undefined) => {
    if (!match) return false;
    if (match.status === 'finished') return false;
    if (match.status === 'upcoming') return true;
    return getMatchMinute(match.id) < 75;
  };

  const openChallengesForLobby = challenges.filter(
    (challenge) => {
      if (challenge.status !== 'open' || challenge.creatorId === user.id || challenge.opponentId) return false;
      const relatedMatch = matches.find((match) => match.id === challenge.matchId);
      return isMatchEligibleForDuel(relatedMatch);
    }
  );
  const userActiveDuels = challenges.filter(
    (challenge) => (challenge.creatorId === user.id || challenge.opponentId === user.id) && challenge.status !== 'completed'
  );
  const userCompletedDuels = challenges.filter(
    (challenge) => (challenge.creatorId === user.id || challenge.opponentId === user.id) && challenge.status === 'completed'
  );

  const describePick = (match: Match | undefined, pick: 'home' | 'draw' | 'away') => {
    if (!match) return 'Outcome selected';
    if (pick === 'home') return `${match.homeTeam} to win`;
    if (pick === 'away') return `${match.awayTeam} to win`;
    return 'Match to end in a draw';
  };

  const getOutcomeFromSnapshot = (snapshot: LiveSnapshot): 'home' | 'draw' | 'away' => {
    if (snapshot.homeScore > snapshot.awayScore) return 'home';
    if (snapshot.awayScore > snapshot.homeScore) return 'away';
    return 'draw';
  };

  const triggerWinBurst = () => {
    const symbols = ['✨', '🎉', '🎊', '💫'];
    const pieces: GlitterPiece[] = Array.from({ length: 120 }, (_, index) => ({
      id: `${Date.now()}-${index}`,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 0.35}s`,
      duration: `${2 + Math.random() * 1.8}s`,
      size: `${14 + Math.random() * 18}px`,
      symbol: symbols[Math.floor(Math.random() * symbols.length)],
      rotate: `${Math.random() * 360}deg`,
    }));

    setGlitterPieces(pieces);
    setShowWinBurst(true);
    window.setTimeout(() => {
      setShowWinBurst(false);
      setGlitterPieces([]);
    }, 2600);
  };

  const handleOpenChallengeModal = async (match: Match, initialSelection?: 'home' | 'draw' | 'away') => {
    if (!isMatchEligibleForDuel(match)) {
      alert('This match is too close to full-time for a new duel. Pick another match.');
      return;
    }
    const requestId = ++insightRequestIdRef.current;
    setSelectedMatch(match);
    if (initialSelection) setSelection(initialSelection);
    setShowBetModal(true);
    setAiInsight(null);
    setIsInsightLoading(true);
    try {
      const insight = await getMatchInsight(match);
      if (requestId === insightRequestIdRef.current) {
        setAiInsight(insight);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (requestId === insightRequestIdRef.current) {
        setIsInsightLoading(false);
      }
    }
  };

  const closeBetModal = () => {
    insightRequestIdRef.current += 1;
    setShowBetModal(false);
    setSelectedMatch(null);
    setIsInsightLoading(false);
  };

  const openSettingsModal = () => {
    setShowSettings(true);
  };

  const closeSettingsModal = () => {
    setShowSettings(false);
  };

  const openProfileModal = () => {
    setShowProfile(true);
  };

  const closeProfileModal = () => {
    setShowProfile(false);
  };

  const generateInviteLink = (name: string, token: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const encodedName = encodeURIComponent(name.trim() || user.name);
    return `${origin}/add-friend?ref=${encodeURIComponent(user.id)}&name=${encodedName}&invite=${encodeURIComponent(token)}`;
  };

  const handleSaveProfile = () => {
    const nextName = displayNameDraft.trim();

    if (!nextName) {
      alert('Display name cannot be empty');
      return;
    }

    setUser((prev) => ({
      ...prev,
      name: nextName,
    }));
    closeProfileModal();
  };

  const handleGenerateNewInvite = () => {
    setInviteToken(Math.random().toString(36).slice(2, 10));
    setInviteCopied(false);
  };

  const handleCopyInvite = async () => {
    const inviteLink = generateInviteLink(displayNameDraft, inviteToken);
    try {
      await navigator.clipboard.writeText(inviteLink);
      setInviteCopied(true);
    } catch {
      alert('Could not copy link automatically. Please copy it manually.');
    }
  };

  const handleAcceptIncomingInvite = () => {
    if (!incomingInvite) return;
    const added = addFriendIfValid(incomingInvite);
    setShowIncomingInviteModal(false);
    setIncomingInvite(null);
    clearInviteQueryFromLocation();
    if (added) {
      alert('Friend added successfully.');
    }
  };

  const handleDeclineIncomingInvite = () => {
    setShowIncomingInviteModal(false);
    setIncomingInvite(null);
    clearInviteQueryFromLocation();
  };

  const handleAddFriendFromLink = () => {
    const payload = extractInviteFromUrl(friendLinkDraft.trim());
    if (!payload) {
      alert('Enter a valid invite link.');
      return;
    }

    const added = addFriendIfValid(payload);
    if (!added) return;

    setFriendLinkDraft('');
    alert('Friend added successfully.');
  };

  const openDuelInviteModal = (challengeId: string) => {
    setDuelInviteTargetId(challengeId);
    setShowDuelInviteModal(true);
  };

  const closeDuelInviteModal = () => {
    setShowDuelInviteModal(false);
    setDuelInviteTargetId(null);
  };

  const handleInviteFriendToDuel = (friend: FriendContact) => {
    if (!duelInviteTargetId) return;

    setChallenges((prev) =>
      prev.map((challenge) =>
        challenge.id === duelInviteTargetId
          ? {
              ...challenge,
              status: 'active',
              opponentId: friend.id,
              opponentName: friend.name,
              opponentAvatar: friend.avatar,
            }
          : challenge
      )
    );

    closeDuelInviteModal();
    alert(`Invite accepted: ${friend.name} joined your duel.`);
  };

  const openAddCashModal = () => {
    setCashAmountDraft('1000');
    setShowAddCashModal(true);
  };

  const closeAddCashModal = () => {
    setShowAddCashModal(false);
  };

  const handleAddCash = () => {
    const amount = parseAmountInput(cashAmountDraft);
    if (isNaN(amount) || amount <= 0) {
      alert('Enter a valid cash amount');
      return;
    }

    setUser((prev) => ({ ...prev, balance: prev.balance + amount }));
    closeAddCashModal();
  };

  const openRedrawModal = () => {
    setRedrawAmountDraft('500');
    setShowRedrawModal(true);
  };

  const closeRedrawModal = () => {
    setShowRedrawModal(false);
  };

  const maskAccountNumber = (accountNumber: string) => {
    const digitsOnly = accountNumber.replace(/\s+/g, '');
    if (digitsOnly.length <= 4) return digitsOnly;
    return `${'*'.repeat(digitsOnly.length - 4)}${digitsOnly.slice(-4)}`;
  };

  const formatNaira = (amount: number) => `₦${amount.toLocaleString()}`;

  const formatNairaWallet = (amount: number) => {
    if (Math.abs(amount) >= 1_000_000) {
      const compact = new Intl.NumberFormat('en-NG', {
        notation: 'compact',
        maximumFractionDigits: 2,
      }).format(amount);
      return `₦${compact}`;
    }
    return formatNaira(amount);
  };

  const parseAmountInput = (value: string): number => {
    const normalized = value
      .replace(/₦/g, '')
      .replace(/,/g, '')
      .replace(/\s+/g, '')
      .trim();

    if (!normalized) return NaN;

    const parsed = Number.parseFloat(normalized);
    if (!Number.isFinite(parsed)) return NaN;
    return Math.floor(parsed);
  };

  const handleConfirmRedraw = () => {
    const amount = parseAmountInput(redrawAmountDraft);
    const bankName = bankNameDraft.trim();
    const accountNumber = accountNumberDraft.trim();

    if (!bankName) {
      alert('Enter bank name');
      return;
    }

    if (!accountNumber || accountNumber.length < 6) {
      alert('Enter a valid account number');
      return;
    }

    if (isNaN(amount) || amount <= 0) {
      alert('Enter a valid redraw amount');
      return;
    }

    if (amount > user.balance) {
      alert('Insufficient balance for redraw');
      return;
    }

    setUser((prev) => ({ ...prev, balance: prev.balance - amount }));
    setLastRedrawDetails({ bankName, accountNumber });
    closeRedrawModal();
  };

  const handleSendContactMessage = () => {
    if (!contactSubject.trim() || !contactMessage.trim()) {
      alert('Please enter both subject and message.');
      return;
    }

    alert('Your message has been sent to support.');
    setContactSubject('');
    setContactMessage('');
  };

  const handleCreateChallenge = () => {
    if (isPlacingBet) return;
    if (!selectedMatch) return;
    if (selectedMatch.status === 'finished') return alert('This match is already finished.');
    const amount = parseAmountInput(betAmount);
    if (isNaN(amount) || amount <= 0) return alert("Enter valid amount");
    if (amount > user.balance) return alert("Insufficient funds");

    setIsPlacingBet(true);
    setTimeout(() => {
      const newChallenge: Challenge = {
        id: Math.random().toString(36).substr(2, 9),
        matchId: selectedMatch.id,
        creatorId: user.id,
        creatorName: user.name,
        creatorAvatar: user.avatar,
        creatorPick: selection,
        opponentId: null,
        stake: amount,
        pot: amount * 2,
        status: 'open',
        timestamp: Date.now(),
      };
      setChallenges((prev) => [newChallenge, ...prev]);
      setUser((prev) => ({ ...prev, balance: prev.balance - amount }));
      setViewSection('active');
      setIsPlacingBet(false);
      closeBetModal();
      setBetAmount('500');
      setSelection('home');
    }, 1000);
  };

  const handleAcceptChallenge = (challenge: Challenge) => {
    if (isPlacingBet) return;
    if (challenge.status !== 'open') return;
    if (challenge.creatorId === user.id) return;
    const relatedMatch = matches.find((match) => match.id === challenge.matchId);
    if (!isMatchEligibleForDuel(relatedMatch)) return alert('This duel can no longer be accepted.');
    if (user.balance < challenge.stake) return alert("Insufficient funds to match this stake!");
    
    setIsPlacingBet(true);
    setPendingChallengeId(challenge.id);
    setTimeout(() => {
      let accepted = false;
      setChallenges((prevChallenges) =>
        prevChallenges.map((existingChallenge) => {
          if (existingChallenge.id !== challenge.id) return existingChallenge;
          if (existingChallenge.status !== 'open' || existingChallenge.opponentId) return existingChallenge;
          accepted = true;
          return {
            ...existingChallenge,
            status: 'active',
            opponentId: user.id,
            opponentName: user.name,
            opponentAvatar: user.avatar,
          };
        })
      );

      if (accepted) {
        setUser((prev) => ({ ...prev, balance: prev.balance - challenge.stake }));
        setViewSection('active');
      } else {
        alert('This duel is no longer available.');
      }

      setIsPlacingBet(false);
      setPendingChallengeId(null);
    }, 800);
  };

  useEffect(() => {
    const finishedMatchIds = new Set(matches.filter((match) => match.status === 'finished').map((match) => match.id));
    if (finishedMatchIds.size === 0) return;

    let walletCredit = 0;
    let wonCompletedDuels = 0;

    setChallenges((prevChallenges) =>
      prevChallenges.map((challenge) => {
        if (challenge.status !== 'active') return challenge;
        if (!finishedMatchIds.has(challenge.matchId)) return challenge;

        const snapshot = externalLiveSnapshots[challenge.matchId] ?? liveSnapshots[challenge.matchId];
        if (!snapshot) return challenge;

        const outcome = getOutcomeFromSnapshot(snapshot);
        const isDrawRefund = outcome === 'draw' && challenge.creatorPick !== 'draw';

        if (isDrawRefund) {
          if (challenge.creatorId === user.id || challenge.opponentId === user.id) {
            walletCredit += challenge.stake;
          }

          return {
            ...challenge,
            status: 'completed',
            winnerId: undefined,
            winnerName: 'Draw (Refunded)',
            result: outcome,
            settledAt: Date.now(),
          };
        }

        const creatorWon = challenge.creatorPick === outcome;
        const winnerId = creatorWon ? challenge.creatorId : challenge.opponentId || challenge.creatorId;
        const winnerName = creatorWon ? challenge.creatorName : challenge.opponentName || 'Opponent';

        if (winnerId === user.id) {
          walletCredit += challenge.pot;
          wonCompletedDuels += 1;
        }

        return {
          ...challenge,
          status: 'completed',
          winnerId,
          winnerName,
          result: outcome,
          settledAt: Date.now(),
        };
      })
    );

    if (walletCredit > 0) {
      setUser((prev) => ({ ...prev, balance: prev.balance + walletCredit }));
    }

    if (wonCompletedDuels > 0) {
      triggerWinBurst();
    }
  }, [matches, externalLiveSnapshots, liveSnapshots, user.id]);

  return (
    <div className="min-h-screen md:h-screen bg-slate-950 flex flex-col md:flex-row text-slate-100 overflow-x-hidden md:overflow-hidden">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-slate-900/50 backdrop-blur-xl border-r border-slate-800/50 p-6 flex flex-col gap-8 z-40 md:sticky md:top-0 md:h-screen md:overflow-y-auto custom-scrollbar">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-3xl font-black shadow-xl rotate-3 shrink-0">S</div>
          <div>
            <h1 className="text-2xl font-black tracking-tighter leading-none">Social<span className="text-indigo-500">Bet</span></h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">P2P Arena</p>
          </div>
        </div>

        <div className="bg-slate-950/50 rounded-3xl p-5 border border-slate-800/50">
          <span className="text-xs text-slate-500 font-bold uppercase mb-2 block">Your Wallet</span>
          <div className="flex items-baseline gap-1">
            <span
              className="block max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[clamp(1.35rem,2.8vw,2.2rem)] font-black text-white"
              title={formatNaira(user.balance)}
            >
              {formatNairaWallet(user.balance)}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={openAddCashModal}
              className="bg-indigo-600 py-2.5 rounded-xl text-xs font-black hover:bg-indigo-500 transition-colors"
            >
              <i className="fa-solid fa-wallet mr-2"></i>Add Cash
            </button>
            <button
              onClick={openRedrawModal}
              className="bg-slate-800 py-2.5 rounded-xl text-xs font-black hover:bg-slate-700 transition-colors"
            >
              <i className="fa-solid fa-rotate-right mr-2"></i>Redraw
            </button>
          </div>
          {lastRedrawDetails && (
            <div className="mt-3 text-[10px] text-slate-400 font-bold leading-relaxed">
              Redraw account: {lastRedrawDetails.bankName} • {maskAccountNumber(lastRedrawDetails.accountNumber)}
            </div>
          )}
        </div>

        <nav className="flex flex-col gap-2">
          <button
            onClick={() => {
              setActiveTab('All');
              setViewSection('lobby');
            }}
            className={`flex items-center gap-3 px-5 py-4 rounded-2xl transition-all ${viewSection === 'lobby' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <i className="fa-solid fa-fire text-lg"></i><span className="font-bold">Duel Lobby</span>
            {openChallengesForLobby.length > 0 && (
              <span className="ml-auto text-[10px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full animate-pulse">
                {openChallengesForLobby.length}
              </span>
            )}
          </button>
          <button onClick={() => setViewSection('active')} className={`flex items-center gap-3 px-5 py-4 rounded-2xl transition-all ${viewSection === 'active' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
            <i className="fa-solid fa-swords text-lg"></i><span className="font-bold">Active Duels</span>
          </button>
          <button onClick={() => setViewSection('friends')} className={`flex items-center gap-3 px-5 py-4 rounded-2xl transition-all ${viewSection === 'friends' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
            <i className="fa-solid fa-user-group text-lg"></i><span className="font-bold">Friends</span>
          </button>
          <button onClick={() => setViewSection('history')} className={`flex items-center gap-3 px-5 py-4 rounded-2xl transition-all ${viewSection === 'history' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
            <i className="fa-solid fa-clock-rotate-left text-lg"></i><span className="font-bold">History</span>
          </button>
          <button onClick={() => setViewSection('contact')} className={`flex items-center gap-3 px-5 py-4 rounded-2xl transition-all ${viewSection === 'contact' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
            <i className="fa-solid fa-headset text-lg"></i><span className="font-bold">Custmer Care</span>
          </button>
          <button onClick={openSettingsModal} className="flex items-center gap-3 px-5 py-4 rounded-2xl transition-all text-slate-400 hover:bg-slate-800">
            <i className="fa-solid fa-sliders text-lg"></i><span className="font-bold">Settings</span>
          </button>
        </nav>

        <button
          onClick={openProfileModal}
          className="mt-auto flex items-center gap-3 p-4 bg-slate-950/50 rounded-2xl border border-slate-800/50 hover:border-indigo-500/40 transition-all text-left"
        >
          <img src={user.avatar} className="w-10 h-10 rounded-full border-2 border-indigo-500/30" />
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">{user.name}</p>
            <p className="text-xs text-slate-500">Rank: Challenger • Open profile</p>
          </div>
          <i className="fa-solid fa-user text-slate-500 ml-auto"></i>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 md:h-screen md:overflow-y-auto custom-scrollbar min-h-0">
        {viewSection === 'lobby' ? (
          <>
            <section className="mb-12">
              <h2 className="text-4xl font-black mb-6 tracking-tight">Open <span className="text-indigo-500">Challenges</span></h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {openChallengesForLobby.map(challenge => {
                  const match = matches.find(m => m.id === challenge.matchId);
                  return (
                    <div key={challenge.id} className="bg-slate-900/60 border border-slate-800 rounded-[2rem] p-6 hover:border-indigo-500/50 transition-all flex flex-col gap-4 shadow-xl">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <img src={challenge.creatorAvatar} className="w-8 h-8 rounded-full border border-slate-700" />
                          <span className="text-xs font-bold text-slate-300">{challenge.creatorName}</span>
                        </div>
                        <Badge status="open" />
                      </div>
                      <div className="text-center py-2">
                        <p className="text-[10px] text-slate-500 font-black uppercase mb-1">Creator Prediction</p>
                        <p className="text-lg font-black text-white">{describePick(match, challenge.creatorPick)}</p>
                        <p className="text-[10px] text-slate-500 font-bold mt-2 uppercase">Accepting backs the opposite outcome</p>
                      </div>
                      <div className="bg-slate-950 rounded-2xl p-4 text-center border border-slate-800/50">
                        <p className="text-[10px] text-slate-500 font-black uppercase mb-1">Matching Stake</p>
                        <p className="text-2xl font-black text-indigo-400">{formatNaira(challenge.stake)}</p>
                      </div>
                      <button 
                        onClick={() => handleAcceptChallenge(challenge)}
                        disabled={isPlacingBet}
                        className="w-full bg-white text-slate-950 font-black py-4 rounded-xl hover:bg-indigo-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <i className="fa-solid fa-handshake"></i> {pendingChallengeId === challenge.id ? 'Accepting...' : 'Accept Challenge'}
                      </button>
                    </div>
                  );
                })}
              </div>
              {openChallengesForLobby.length === 0 && (
                <div className="mt-6 bg-slate-900/40 border border-slate-800 rounded-3xl p-6 text-center text-slate-400 font-bold">
                  No current bets at the moment. Check back shortly for new duels.
                </div>
              )}
            </section>

            <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
              <h2 className="text-4xl font-black tracking-tight">View <span className="text-indigo-500">Live Betting</span></h2>
              <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-2xl overflow-x-auto border border-slate-800/50">
                {['All', 'Soccer', 'Tennis', 'Basketball', 'Volleyball', 'Baseball', 'Ice Hockey', 'Table Tennis'].map(s => (
                  <button key={s} onClick={() => setActiveTab(s)} className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 ${activeTab === s ? 'bg-indigo-600' : 'text-slate-500'}`}>
                    <span>{s}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${activeTab === s ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'}`}>
                      {s === 'All' ? totalLiveMatches : (liveCountBySport[s] || 0)}
                    </span>
                  </button>
                ))}
              </div>
            </header>

            <section className="grid grid-cols-1 xl:grid-cols-2 gap-8 pb-10">
              {filteredMatches.map(match => {
                const liveSnapshot = externalLiveSnapshots[match.id] ?? liveSnapshots[match.id];
                const isExternalLive = Boolean(externalLiveSnapshots[match.id]);
                const canCreateDuel = isMatchEligibleForDuel(match);

                return (
                  <div key={match.id} className="bg-slate-900/40 border border-slate-800/50 rounded-[2.5rem] p-8 hover:bg-slate-900/60 transition-all group overflow-hidden shadow-2xl">
                    <div className="flex items-center justify-between mb-5">
                      <Badge status={match.status} />
                      {match.status === 'live' && liveSnapshot ? (
                        <div className="text-right">
                          <p className="text-sm font-black text-red-400">{liveSnapshot.minute}' LIVE {isExternalLive ? '• REAL' : '• SIM'}</p>
                          <p className="text-xs font-bold text-slate-400">
                            {match.homeTeam} {liveSnapshot.homeScore} - {liveSnapshot.awayScore} {match.awayTeam}
                          </p>
                        </div>
                      ) : match.status === 'finished' && liveSnapshot ? (
                        <div className="text-right">
                          <p className="text-sm font-black text-slate-300">FINAL</p>
                          <p className="text-xs font-bold text-slate-400">
                            {match.homeTeam} {liveSnapshot.homeScore} - {liveSnapshot.awayScore} {match.awayTeam}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs font-bold text-slate-500 uppercase">{match.startTime}</p>
                      )}
                    </div>
                    <div className="flex justify-between items-center mb-10">
                      <div className="flex flex-col items-center gap-2 w-[40%]">
                        <img src={match.homeLogo} className="w-16 h-16 object-contain mb-2" />
                        <h3 className="text-sm font-black text-center">{match.homeTeam}</h3>
                        <button disabled={!canCreateDuel} onClick={() => handleOpenChallengeModal(match, 'home')} className="w-full py-3 bg-slate-800 hover:bg-indigo-600 rounded-xl text-xs font-black transition-all disabled:opacity-50 disabled:cursor-not-allowed">Pick Winner</button>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-600 text-[10px] font-black">VS</div>
                        {match.odds.draw && <button disabled={!canCreateDuel} onClick={() => handleOpenChallengeModal(match, 'draw')} className="px-4 py-2 bg-slate-950/50 hover:bg-slate-800 rounded-lg text-[10px] font-black text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed">Pick Draw</button>}
                      </div>
                      <div className="flex flex-col items-center gap-2 w-[40%]">
                        <img src={match.awayLogo} className="w-16 h-16 object-contain mb-2" />
                        <h3 className="text-sm font-black text-center">{match.awayTeam}</h3>
                        <button disabled={!canCreateDuel} onClick={() => handleOpenChallengeModal(match, 'away')} className="w-full py-3 bg-slate-800 hover:bg-indigo-600 rounded-xl text-xs font-black transition-all disabled:opacity-50 disabled:cursor-not-allowed">Pick Winner</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          </>
        ) : viewSection === 'active' ? (
          <section className="max-w-5xl mx-auto pb-10">
             <header className="flex items-center justify-between mb-10">
              <h2 className="text-4xl font-black tracking-tight">Active <span className="text-indigo-500">Duels</span></h2>
              <button
                onClick={() => {
                  setViewSection('lobby');
                }}
                className="text-sm font-bold text-slate-400 hover:text-white flex items-center gap-2"
              >
                <i className="fa-solid fa-arrow-left"></i> Lobby
              </button>
            </header>
            {hasUnsettledUserDuel && (
              <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 text-amber-300 text-sm font-bold">
                Duel in progress — stay here to see the final result and payout.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {userActiveDuels.map(c => {
                  const match = matches.find(m => m.id === c.matchId);
                 return (
                   <div key={c.id} className="bg-slate-900 border border-slate-800 p-8 rounded-[2.5rem] relative overflow-hidden group">
                     <div className="flex items-center justify-between mb-8">
                       <Badge status={c.status} />
                       <span className="text-xl font-black text-green-400">{formatNaira(c.pot)} Pot</span>
                     </div>
                     <div className="flex items-center justify-between mb-8">
                        <div className="flex flex-col items-center gap-2 flex-1">
                          <img src={c.creatorAvatar} className={`w-14 h-14 rounded-full border-4 ${c.creatorPick === 'home' ? 'border-indigo-500' : 'border-slate-800'}`} />
                          <p className="text-xs font-black truncate max-w-[80px]">{c.creatorName}</p>
                          <span className="text-[10px] font-bold text-indigo-400 uppercase text-center">{describePick(match, c.creatorPick)}</span>
                        </div>
                        <div className="text-2xl font-black text-slate-800 mx-4">DUEL</div>
                        <div className="flex flex-col items-center gap-2 flex-1">
                          {c.opponentAvatar ? (
                            <img src={c.opponentAvatar} className="w-14 h-14 rounded-full border-4 border-slate-800" />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center text-slate-600 italic text-[10px]">Open</div>
                          )}
                          <p className="text-xs font-black truncate max-w-[80px]">{c.opponentName || 'Awaiting Opponent'}</p>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Opposite Outcome</span>
                        </div>
                     </div>
                     {c.status === 'open' && !c.opponentId && (
                      <div className="mb-4 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center">
                        <p className="text-[10px] font-black text-amber-300 uppercase">Open Duel</p>
                        <p className="text-xs font-bold text-amber-200 mt-1">No opponent joined this duel yet.</p>
                      </div>
                     )}
                     {c.status === 'open' && c.creatorId === user.id && !c.opponentId && (
                      <button
                        onClick={() => openDuelInviteModal(c.id)}
                        className="mb-4 w-full bg-indigo-600 py-3 rounded-2xl text-xs font-black hover:bg-indigo-500 transition-colors"
                      >
                        <i className="fa-solid fa-user-plus mr-2"></i>Bet with Friend
                      </button>
                     )}
                     <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/50 flex items-center justify-center gap-3">
                        <img src={match?.homeLogo} className="w-6 h-6 object-contain" />
                        <span className="text-xs font-black text-slate-500">vs</span>
                        <img src={match?.awayLogo} className="w-6 h-6 object-contain" />
                     </div>
                     {c.status === 'completed' && (
                        <div className="mt-4 bg-slate-950 p-4 rounded-2xl border border-slate-800/50 text-center">
                          <p className="text-[10px] font-black text-slate-500 uppercase">Settlement</p>
                          {c.result === 'draw' && !c.winnerId ? (
                            <p className="text-xs font-bold text-slate-300 mt-1">Draw result — stakes refunded</p>
                          ) : (
                            <p className="text-xs font-bold text-slate-300 mt-1">Winner: {c.winnerName || 'Settled'}</p>
                          )}
                          <p className={`text-xs font-black mt-1 ${c.winnerId === user.id || (c.result === 'draw' && (c.creatorId === user.id || c.opponentId === user.id)) ? 'text-green-400' : 'text-slate-400'}`}>
                            {c.result === 'draw' && !c.winnerId
                              ? `You received +${formatNaira(c.stake)} refund`
                              : c.winnerId === user.id
                                ? `You won +${formatNaira(c.pot)}`
                                : 'Payout sent to opponent'}
                          </p>
                        </div>
                     )}
                   </div>
                 );
              })}
            </div>
            {userActiveDuels.length === 0 && (
              <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 text-center text-slate-400 font-bold">
                No active duels right now.
              </div>
            )}
          </section>
        ) : viewSection === 'history' ? (
          <section className="max-w-5xl mx-auto pb-10">
            <header className="flex items-center justify-between mb-10">
              <h2 className="text-4xl font-black tracking-tight">Duel <span className="text-indigo-500">History</span></h2>
              <button
                onClick={() => setViewSection('lobby')}
                className="text-sm font-bold text-slate-400 hover:text-white flex items-center gap-2"
              >
                <i className="fa-solid fa-arrow-left"></i> Lobby
              </button>
            </header>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {userCompletedDuels.map(c => {
                const match = matches.find(m => m.id === c.matchId);
                return (
                  <div key={c.id} className="bg-slate-900 border border-slate-800 p-8 rounded-[2.5rem] relative overflow-hidden group">
                    <div className="flex items-center justify-between mb-8">
                      <Badge status={c.status} />
                      <span className="text-xl font-black text-green-400">{formatNaira(c.pot)} Pot</span>
                    </div>
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex flex-col items-center gap-2 flex-1">
                        <img src={c.creatorAvatar} className={`w-14 h-14 rounded-full border-4 ${c.creatorPick === 'home' ? 'border-indigo-500' : 'border-slate-800'}`} />
                        <p className="text-xs font-black truncate max-w-[80px]">{c.creatorName}</p>
                        <span className="text-[10px] font-bold text-indigo-400 uppercase text-center">{describePick(match, c.creatorPick)}</span>
                      </div>
                      <div className="text-2xl font-black text-slate-800 mx-4">DUEL</div>
                      <div className="flex flex-col items-center gap-2 flex-1">
                        {c.opponentAvatar ? (
                          <img src={c.opponentAvatar} className="w-14 h-14 rounded-full border-4 border-slate-800" />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center text-slate-600 italic text-[10px]">Open</div>
                        )}
                        <p className="text-xs font-black truncate max-w-[80px]">{c.opponentName || 'Awaiting Opponent'}</p>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Opposite Outcome</span>
                      </div>
                    </div>
                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/50 flex items-center justify-center gap-3">
                      <img src={match?.homeLogo} className="w-6 h-6 object-contain" />
                      <span className="text-xs font-black text-slate-500">vs</span>
                      <img src={match?.awayLogo} className="w-6 h-6 object-contain" />
                    </div>
                    <div className="mt-4 bg-slate-950 p-4 rounded-2xl border border-slate-800/50 text-center">
                      <p className="text-[10px] font-black text-slate-500 uppercase">Settlement</p>
                      {c.result === 'draw' && !c.winnerId ? (
                        <p className="text-xs font-bold text-slate-300 mt-1">Draw result — stakes refunded</p>
                      ) : (
                        <p className="text-xs font-bold text-slate-300 mt-1">Winner: {c.winnerName || 'Settled'}</p>
                      )}
                      <p className={`text-xs font-black mt-1 ${c.winnerId === user.id || (c.result === 'draw' && (c.creatorId === user.id || c.opponentId === user.id)) ? 'text-green-400' : 'text-slate-400'}`}>
                        {c.result === 'draw' && !c.winnerId
                          ? `You received +${formatNaira(c.stake)} refund`
                          : c.winnerId === user.id
                            ? `You won +${formatNaira(c.pot)}`
                            : 'Payout sent to opponent'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            {userCompletedDuels.length === 0 && (
              <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 text-center text-slate-400 font-bold">
                No completed duels yet.
              </div>
            )}
          </section>
        ) : viewSection === 'friends' ? (
          <section className="max-w-4xl mx-auto pb-10">
            <header className="flex items-center justify-between mb-10">
              <h2 className="text-4xl font-black tracking-tight"><span className="text-indigo-500">Friends</span></h2>
              <button
                onClick={() => setViewSection('lobby')}
                className="text-sm font-bold text-slate-400 hover:text-white flex items-center gap-2"
              >
                <i className="fa-solid fa-arrow-left"></i> Lobby
              </button>
            </header>

            <div className="grid grid-cols-1 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Your Invite Link</p>
                <p className="text-xs text-slate-300 break-all">{generateInviteLink(user.name, inviteToken)}</p>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={handleGenerateNewInvite}
                    className="bg-slate-800 py-3 rounded-xl font-black text-xs hover:bg-slate-700 transition-colors"
                  >
                    Generate New Link
                  </button>
                  <button
                    onClick={handleCopyInvite}
                    className="bg-indigo-600 py-3 rounded-xl font-black text-xs hover:bg-indigo-500 transition-colors"
                  >
                    {inviteCopied ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Add Friend Using Link</p>
                <input
                  type="text"
                  value={friendLinkDraft}
                  onChange={(e) => setFriendLinkDraft(e.target.value)}
                  placeholder="Paste your friend's invite link"
                  className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-xs font-bold text-white focus:outline-none focus:border-indigo-600"
                />
                <button
                  onClick={handleAddFriendFromLink}
                  className="mt-3 w-full bg-slate-800 py-3 rounded-xl font-black text-xs hover:bg-slate-700 transition-colors"
                >
                  Add Friend
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-3">Friends ({friends.length})</p>
                <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                  {friends.map((friend) => (
                    <div key={friend.id} className="flex items-center gap-3 bg-slate-950 rounded-2xl p-3 border border-slate-800">
                      <img src={friend.avatar} className="w-10 h-10 rounded-full" />
                      <div className="min-w-0">
                        <p className="text-sm font-black truncate">{friend.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">ID: {friend.id}</p>
                      </div>
                    </div>
                  ))}
                  {friends.length === 0 && (
                    <p className="text-xs text-slate-500 font-bold">No friends added yet.</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="max-w-4xl mx-auto pb-10">
            <header className="flex items-center justify-between mb-10">
              <h2 className="text-4xl font-black tracking-tight"><span className="text-indigo-500">Custmer Care</span></h2>
              <button
                onClick={() => setViewSection('lobby')}
                className="text-sm font-bold text-slate-400 hover:text-white flex items-center gap-2"
              >
                <i className="fa-solid fa-arrow-left"></i> Lobby
              </button>
            </header>

            <div className="grid grid-cols-1 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Support Channels</p>
                <p className="text-sm font-bold text-slate-200 mb-1">Email: support@socialbet.app</p>
                <p className="text-sm font-bold text-slate-200 mb-1">Phone: +234 800 000 0000</p>
                <p className="text-sm font-bold text-slate-200">Hours: Mon–Sat, 8:00 AM – 8:00 PM WAT</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-2">Send Message</p>
                <input
                  type="text"
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full mb-3 bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-indigo-600"
                />
                <textarea
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="How can we help you?"
                  rows={5}
                  className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-indigo-600"
                />
                <button
                  onClick={handleSendContactMessage}
                  className="mt-3 w-full bg-indigo-600 py-3 rounded-2xl font-black text-sm hover:bg-indigo-500 transition-colors"
                >
                  Send to Support
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Challenge Modal */}
      {showBetModal && selectedMatch && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={closeBetModal}></div>
          <div className="relative bg-slate-900 border border-slate-800 w-full max-w-xl max-h-[90vh] rounded-[3rem] shadow-2xl overflow-y-auto custom-scrollbar flex flex-col p-10 animate-in zoom-in slide-in-from-bottom-8">
            <div className="flex justify-between items-center mb-10">
              <h3 className="text-2xl font-black">Issue <span className="text-indigo-500">Challenge</span></h3>
              <button onClick={closeBetModal} className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center"><i className="fa-solid fa-x"></i></button>
            </div>

            <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-[2rem] p-6 mb-8">
              <div className="flex items-center gap-2 mb-4 text-indigo-400 font-black text-[10px] uppercase"><i className="fa-solid fa-robot"></i> Duel Strategist</div>
              {isInsightLoading ? <div className="h-4 bg-indigo-500/10 rounded-full w-3/4 animate-pulse"></div> : 
                <p className="text-sm text-slate-400 leading-relaxed italic">"{aiInsight?.analysis}"</p>
              }
            </div>

            <div className="space-y-8">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase block mb-4">Your Side of the Pot</label>
                <div className="grid grid-cols-3 gap-3">
                  <button onClick={() => setSelection('home')} className={`py-6 rounded-3xl font-black border transition-all ${selection === 'home' ? 'bg-indigo-600 border-indigo-500' : 'bg-slate-800 border-slate-700'}`}>{selectedMatch.homeTeam}</button>
                  {selectedMatch.odds.draw && <button onClick={() => setSelection('draw')} className={`py-6 rounded-3xl font-black border transition-all ${selection === 'draw' ? 'bg-indigo-600 border-indigo-500' : 'bg-slate-800 border-slate-700'}`}>Draw</button>}
                  <button onClick={() => setSelection('away')} className={`py-6 rounded-3xl font-black border transition-all ${selection === 'away' ? 'bg-indigo-600 border-indigo-500' : 'bg-slate-800 border-slate-700'}`}>{selectedMatch.awayTeam}</button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase block mb-4">Set Your Stake (₦)</label>
                <input 
                  type="number" value={betAmount} onChange={(e) => setBetAmount(e.target.value)}
                  className="w-full bg-slate-950 border-2 border-slate-800 rounded-3xl py-8 px-8 text-4xl font-black text-white focus:outline-none focus:border-indigo-600"
                />
                <p className="text-center mt-4 text-slate-500 font-bold text-xs uppercase tracking-widest">Opponent must match this to play</p>
              </div>

              <button 
                onClick={handleCreateChallenge} disabled={isPlacingBet}
                className="w-full bg-indigo-600 py-6 rounded-[2rem] font-black text-xl hover:bg-indigo-500 shadow-2xl shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isPlacingBet ? 'Broadcasting...' : 'Broadcast Challenge'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={closeSettingsModal}></div>
          <div className="relative bg-slate-900 border border-slate-800 w-full max-w-xl max-h-[90vh] rounded-[3rem] shadow-2xl overflow-y-auto custom-scrollbar flex flex-col p-8 md:p-10">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black"><span className="text-indigo-500">Settings</span></h3>
              <button onClick={closeSettingsModal} className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center"><i className="fa-solid fa-x"></i></button>
            </div>

            <div className="space-y-4">
              <p className="text-[10px] font-black text-slate-500 uppercase">Preferences</p>

              <button
                onClick={() => setPushNotifications((prev) => !prev)}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center justify-between hover:border-indigo-500/40 transition-all"
              >
                <span className="font-bold text-sm">Push Notifications</span>
                <span className={`text-xs font-black px-2 py-1 rounded-full ${pushNotifications ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-300'}`}>
                  {pushNotifications ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                onClick={() => setPreferRealTimeFeed((prev) => !prev)}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center justify-between hover:border-indigo-500/40 transition-all"
              >
                <span className="font-bold text-sm">Prefer Real-Time Feed</span>
                <span className={`text-xs font-black px-2 py-1 rounded-full ${preferRealTimeFeed ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-300'}`}>
                  {preferRealTimeFeed ? 'ON' : 'OFF'}
                </span>
              </button>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
                <p className="text-xs text-slate-400 font-bold mb-1">Wallet Balance</p>
                <p className="text-2xl font-black">{formatNaira(user.balance)}</p>
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={closeSettingsModal}
                className="flex-1 bg-slate-800 py-4 rounded-2xl font-black text-sm hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showProfile && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={closeProfileModal}></div>
          <div className="relative bg-slate-900 border border-slate-800 w-full max-w-xl max-h-[90vh] rounded-[3rem] shadow-2xl overflow-y-auto custom-scrollbar flex flex-col p-8 md:p-10">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black"><span className="text-indigo-500">Profile</span></h3>
              <button onClick={closeProfileModal} className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center"><i className="fa-solid fa-x"></i></button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase block mb-2">Display Name</label>
                <input
                  type="text"
                  value={displayNameDraft}
                  onChange={(e) => {
                    setDisplayNameDraft(e.target.value);
                    setInviteCopied(false);
                  }}
                  className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={closeProfileModal}
                className="flex-1 bg-slate-800 py-4 rounded-2xl font-black text-sm hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                className="flex-1 bg-indigo-600 py-4 rounded-2xl font-black text-sm hover:bg-indigo-500 transition-colors"
              >
                Save Name
              </button>
            </div>
          </div>
        </div>
      )}

      {showIncomingInviteModal && incomingInvite && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={handleDeclineIncomingInvite}></div>
          <div className="relative bg-slate-900 border border-slate-800 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8">
            <h3 className="text-2xl font-black mb-2">Friend <span className="text-indigo-500">Invite</span></h3>
            <p className="text-sm text-slate-300 font-bold mb-6">{decodeURIComponent(incomingInvite.name)} sent you a friend request link.</p>

            <div className="flex gap-3">
              <button
                onClick={handleDeclineIncomingInvite}
                className="flex-1 bg-slate-800 py-3 rounded-xl font-black text-xs hover:bg-slate-700 transition-colors"
              >
                Decline
              </button>
              <button
                onClick={handleAcceptIncomingInvite}
                className="flex-1 bg-indigo-600 py-3 rounded-xl font-black text-xs hover:bg-indigo-500 transition-colors"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {showDuelInviteModal && (
        <div className="fixed inset-0 z-[141] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={closeDuelInviteModal}></div>
          <div className="relative bg-slate-900 border border-slate-800 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black">Bet with <span className="text-indigo-500">Friend</span></h3>
              <button onClick={closeDuelInviteModal} className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center"><i className="fa-solid fa-x"></i></button>
            </div>

            <p className="text-xs font-bold text-slate-400 mb-4">Select a friend to join this specific duel.</p>
            <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
              {friends.map((friend) => (
                <button
                  key={friend.id}
                  onClick={() => handleInviteFriendToDuel(friend)}
                  className="w-full flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-2xl p-3 hover:border-indigo-500/40 transition-all"
                >
                  <img src={friend.avatar} className="w-10 h-10 rounded-full" />
                  <div className="min-w-0 text-left">
                    <p className="text-sm font-black truncate">{friend.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">Tap to invite to this duel</p>
                  </div>
                </button>
              ))}
              {friends.length === 0 && (
                <p className="text-xs text-slate-500 font-bold">No friends available. Add friends first in the Friends section.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {showAddCashModal && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={closeAddCashModal}></div>
          <div className="relative bg-slate-900 border border-slate-800 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black">Add <span className="text-indigo-500">Cash</span></h3>
              <button onClick={closeAddCashModal} className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center"><i className="fa-solid fa-x"></i></button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {[500, 1000, 2500].map((amount) => (
                <button
                  key={amount}
                  onClick={() => setCashAmountDraft(String(amount))}
                  className={`py-2 rounded-xl text-xs font-black border ${cashAmountDraft === String(amount) ? 'bg-indigo-600 border-indigo-500' : 'bg-slate-800 border-slate-700'}`}
                >
                  ₦{amount.toLocaleString()}
                </button>
              ))}
            </div>

            <label className="text-[10px] font-black text-slate-500 uppercase block mb-2">Custom Amount</label>
            <input
              type="number"
              min="1"
              value={cashAmountDraft}
              onChange={(e) => setCashAmountDraft(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-lg font-black text-white focus:outline-none focus:border-indigo-600"
            />

            <button
              onClick={handleAddCash}
              className="mt-5 w-full bg-indigo-600 py-3 rounded-2xl font-black text-sm hover:bg-indigo-500 transition-colors"
            >
              Confirm Top Up
            </button>
          </div>
        </div>
      )}

      {showRedrawModal && (
        <div className="fixed inset-0 z-[131] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={closeRedrawModal}></div>
          <div className="relative bg-slate-900 border border-slate-800 w-full max-w-md rounded-[2.5rem] shadow-2xl p-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black">Request <span className="text-indigo-500">Redraw</span></h3>
              <button onClick={closeRedrawModal} className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center"><i className="fa-solid fa-x"></i></button>
            </div>

            <label className="text-[10px] font-black text-slate-500 uppercase block mb-2">Bank Name</label>
            <input
              type="text"
              value={bankNameDraft}
              onChange={(e) => setBankNameDraft(e.target.value)}
              className="w-full mb-4 bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-sm font-black text-white focus:outline-none focus:border-indigo-600"
            />

            <label className="text-[10px] font-black text-slate-500 uppercase block mb-2">Account Number</label>
            <input
              type="text"
              value={accountNumberDraft}
              onChange={(e) => setAccountNumberDraft(e.target.value)}
              className="w-full mb-4 bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-sm font-black text-white focus:outline-none focus:border-indigo-600"
            />

            <label className="text-[10px] font-black text-slate-500 uppercase block mb-2">Redraw Amount</label>
            <input
              type="number"
              min="1"
              value={redrawAmountDraft}
              onChange={(e) => setRedrawAmountDraft(e.target.value)}
              className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl py-3 px-4 text-lg font-black text-white focus:outline-none focus:border-indigo-600"
            />

            <button
              onClick={handleConfirmRedraw}
              className="mt-5 w-full bg-indigo-600 py-3 rounded-2xl font-black text-sm hover:bg-indigo-500 transition-colors"
            >
              Confirm Redraw
            </button>
          </div>
        </div>
      )}

      {showWinBurst && (
        <div className="fixed inset-0 z-[200] pointer-events-none overflow-hidden">
          {glitterPieces.map((piece) => (
            <span
              key={piece.id}
              className="absolute top-[-10%] select-none"
              style={{
                left: piece.left,
                fontSize: piece.size,
                transform: `rotate(${piece.rotate})`,
                animationName: 'sb-glitter-fall',
                animationDuration: piece.duration,
                animationTimingFunction: 'ease-in',
                animationDelay: piece.delay,
                animationFillMode: 'forwards',
              }}
            >
              {piece.symbol}
            </span>
          ))}
        </div>
      )}

      <style>{`
        @keyframes sb-glitter-fall {
          0% {
            opacity: 0;
            transform: translate3d(0, -10vh, 0) rotate(0deg) scale(0.9);
          }
          10% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate3d(0, 115vh, 0) rotate(540deg) scale(1.1);
          }
        }
      `}</style>
    </div>
  );
}
