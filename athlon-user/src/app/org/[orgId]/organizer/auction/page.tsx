'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Gavel,
  Users,
  Shield,
  Play,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  RotateCcw,
  Download,
  Lock,
  Sparkles,
  Trophy,
  Coins,
  ArrowRight,
  Undo2,
  UserPlus,
  ClipboardList,
} from 'lucide-react';
import { useOrganizerEntitlementsStore } from '@/store/useOrganizerEntitlementsStore';

interface AuctionTeam {
  id: string;
  name: string;
  shortCode: string;
  color: string;
  budget: number;
  maxSquad: number;
}

interface AuctionPlayer {
  id: string;
  name: string;
  role: string;
  basePrice: number;
  status: 'PENDING' | 'SOLD' | 'UNSOLD';
  soldToTeamId?: string;
  soldPrice?: number;
}

interface BidEntry {
  teamId: string;
  teamName: string;
  amount: number;
  timestamp: string;
}

interface StandaloneAuctionState {
  eventTitle: string;
  sport: string;
  currency: string;
  defaultPurse: number;
  bidIncrement: number;
  defaultBasePrice: number;
  teams: AuctionTeam[];
  players: AuctionPlayer[];
  activePlayerId: string | null;
  currentBid: number;
  leadingTeamId: string | null;
  bidHistory: BidEntry[];
}

const SPORTS = [
  'Cricket',
  'Badminton',
  'Football',
  'Volleyball',
  'Pickleball',
  'Tennis',
  'Kabaddi',
  'Basketball',
  'Table Tennis',
];

const TEAM_COLORS = [
  '#f97316',
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#ef4444',
  '#eab308',
  '#06b6d4',
  '#ec4899',
];

const createInitialState = (): StandaloneAuctionState => ({
  eventTitle: 'Match Day Player Auction',
  sport: 'Cricket',
  currency: '₹',
  defaultPurse: 10000,
  bidIncrement: 500,
  defaultBasePrice: 500,
  teams: [
    { id: 'team-1', name: 'Royal Strikers', shortCode: 'RST', color: '#f97316', budget: 10000, maxSquad: 11 },
    { id: 'team-2', name: 'Thunder Hawks', shortCode: 'THK', color: '#3b82f6', budget: 10000, maxSquad: 11 },
  ],
  players: [],
  activePlayerId: null,
  currentBid: 0,
  leadingTeamId: null,
  bidHistory: [],
});

export default function StandalonePlayerAuctionPage() {
  const params = useParams();
  const orgId = (params?.orgId as string) || '';

  const {
    walletByOrg,
    fetchEntitlements,
    hasFeature,
    isAuctionAllowed,
    loadingByOrg,
  } = useOrganizerEntitlementsStore();

  const wallet = orgId ? walletByOrg[orgId] : undefined;
  const isLoadingEntitlements = orgId ? loadingByOrg[orgId] : false;

  const [activeTab, setActiveTab] = useState<'setup' | 'players' | 'console' | 'squads'>('setup');
  const [state, setState] = useState<StandaloneAuctionState>(createInitialState);
  const [hydrated, setHydrated] = useState(false);

  // Form inputs
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamCode, setNewTeamCode] = useState('');
  const [newTeamBudget, setNewTeamBudget] = useState('10000');
  const [newTeamMaxSquad, setNewTeamMaxSquad] = useState('11');

  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerRole, setNewPlayerRole] = useState('All-Rounder');
  const [newPlayerBasePrice, setNewPlayerBasePrice] = useState('500');
  const [bulkPlayersText, setBulkPlayersText] = useState('');
  const [playerFilter, setPlayerFilter] = useState<'ALL' | 'PENDING' | 'SOLD' | 'UNSOLD'>('ALL');
  const [toast, setToast] = useState<string | null>(null);

  const storageKey = `athlon_standalone_auction_${orgId}`;

  useEffect(() => {
    if (orgId) {
      fetchEntitlements(orgId);
    }
  }, [orgId, fetchEntitlements]);

  useEffect(() => {
    if (!orgId) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setState(JSON.parse(saved));
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, [orgId, storageKey]);

  useEffect(() => {
    if (!hydrated || !orgId) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated, orgId, storageKey]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const hasAuctionAccess = useMemo(() => {
    if (!wallet) return false;
    const tier = (wallet.activeTierCode || '').toUpperCase();
    return (
      tier === 'TOURNAMENT_AUCTION' ||
      tier === 'TOURNAMENT_PRO' ||
      (wallet.auctionCreditsAvailable ?? 0) > 0 ||
      hasFeature(orgId, 'STANDALONE_AUCTION_MODULE') ||
      isAuctionAllowed(orgId)
    );
  }, [wallet, orgId, hasFeature, isAuctionAllowed]);

  const teamStats = useMemo(() => {
    const map: Record<string, { spent: number; remaining: number; count: number; players: AuctionPlayer[] }> = {};
    for (const t of state.teams) {
      const bought = state.players.filter((p) => p.status === 'SOLD' && p.soldToTeamId === t.id);
      const spent = bought.reduce((sum, p) => sum + (p.soldPrice || 0), 0);
      map[t.id] = {
        spent,
        remaining: Math.max(0, t.budget - spent),
        count: bought.length,
        players: bought,
      };
    }
    return map;
  }, [state.teams, state.players]);

  const activePlayer = useMemo(
    () => state.players.find((p) => p.id === state.activePlayerId) || null,
    [state.players, state.activePlayerId]
  );

  const pendingPlayers = useMemo(() => state.players.filter((p) => p.status === 'PENDING'), [state.players]);
  const soldPlayers = useMemo(() => state.players.filter((p) => p.status === 'SOLD'), [state.players]);
  const unsoldPlayers = useMemo(() => state.players.filter((p) => p.status === 'UNSOLD'), [state.players]);

  const handleAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    const code =
      newTeamCode.trim().toUpperCase() ||
      newTeamName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 3)
        .toUpperCase();
    const team: AuctionTeam = {
      id: `team-${Date.now()}`,
      name: newTeamName.trim(),
      shortCode: code,
      color: TEAM_COLORS[state.teams.length % TEAM_COLORS.length],
      budget: Math.max(100, Number(newTeamBudget) || state.defaultPurse),
      maxSquad: Math.max(1, Number(newTeamMaxSquad) || 11),
    };
    setState((prev) => ({ ...prev, teams: [...prev.teams, team] }));
    setNewTeamName('');
    setNewTeamCode('');
    showToast(`Added team ${team.name}`);
  };

  const handleRemoveTeam = (teamId: string) => {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.filter((t) => t.id !== teamId),
      players: prev.players.map((p) =>
        p.soldToTeamId === teamId ? { ...p, status: 'PENDING', soldToTeamId: undefined, soldPrice: undefined } : p
      ),
      leadingTeamId: prev.leadingTeamId === teamId ? null : prev.leadingTeamId,
    }));
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    const player: AuctionPlayer = {
      id: `player-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: newPlayerName.trim(),
      role: newPlayerRole.trim() || 'Player',
      basePrice: Math.max(0, Number(newPlayerBasePrice) || state.defaultBasePrice),
      status: 'PENDING',
    };
    setState((prev) => ({ ...prev, players: [...prev.players, player] }));
    setNewPlayerName('');
    showToast(`Added ${player.name} to player pool`);
  };

  const handleBulkAddPlayers = () => {
    const lines = bulkPlayersText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    const created: AuctionPlayer[] = lines.map((line, idx) => {
      const [namePart, rolePart, pricePart] = line.split(',').map((s) => s.trim());
      return {
        id: `player-${Date.now()}-${idx}`,
        name: namePart,
        role: rolePart || 'Player',
        basePrice: Number(pricePart) > 0 ? Number(pricePart) : state.defaultBasePrice,
        status: 'PENDING',
      };
    });
    setState((prev) => ({ ...prev, players: [...prev.players, ...created] }));
    setBulkPlayersText('');
    showToast(`Added ${created.length} players to pool`);
  };

  const handleBringToBlock = (playerId: string) => {
    const target = state.players.find((p) => p.id === playerId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      activePlayerId: target.id,
      currentBid: target.basePrice,
      leadingTeamId: null,
      bidHistory: [],
    }));
    setActiveTab('console');
  };

  const handleNextPendingPlayer = () => {
    const next = state.players.find((p) => p.status === 'PENDING' && p.id !== state.activePlayerId);
    if (!next) {
      showToast('No more pending players in the pool.');
      return;
    }
    handleBringToBlock(next.id);
  };

  const handlePlaceBid = (teamId: string) => {
    if (!activePlayer) return;
    const team = state.teams.find((t) => t.id === teamId);
    if (!team) return;
    const stats = teamStats[teamId];
    if (!stats) return;

    const nextBidAmount = state.leadingTeamId ? state.currentBid + state.bidIncrement : activePlayer.basePrice;
    if (stats.count >= team.maxSquad) {
      showToast(`${team.name} squad is already full (${team.maxSquad}).`);
      return;
    }
    if (nextBidAmount > stats.remaining) {
      showToast(`${team.name} does not have enough purse remaining (${state.currency}${stats.remaining.toLocaleString('en-IN')}).`);
      return;
    }

    const entry: BidEntry = {
      teamId: team.id,
      teamName: team.name,
      amount: nextBidAmount,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };

    setState((prev) => ({
      ...prev,
      currentBid: nextBidAmount,
      leadingTeamId: team.id,
      bidHistory: [entry, ...prev.bidHistory],
    }));
  };

  const handleUndoBid = () => {
    if (!activePlayer || state.bidHistory.length === 0) return;
    const [, ...rest] = state.bidHistory;
    const previous = rest[0];
    setState((prev) => ({
      ...prev,
      bidHistory: rest,
      leadingTeamId: previous ? previous.teamId : null,
      currentBid: previous ? previous.amount : activePlayer.basePrice,
    }));
  };

  const handleMarkSold = () => {
    if (!activePlayer || !state.leadingTeamId) {
      showToast('Place at least one team bid before marking SOLD.');
      return;
    }
    const winningTeam = state.teams.find((t) => t.id === state.leadingTeamId);
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === activePlayer.id
          ? { ...p, status: 'SOLD', soldToTeamId: prev.leadingTeamId || undefined, soldPrice: prev.currentBid }
          : p
      ),
      activePlayerId: null,
      currentBid: 0,
      leadingTeamId: null,
      bidHistory: [],
    }));
    showToast(`${activePlayer.name} SOLD to ${winningTeam?.name || 'Team'} for ${state.currency}${state.currentBid.toLocaleString('en-IN')}!`);
  };

  const handleMarkUnsold = () => {
    if (!activePlayer) return;
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === activePlayer.id ? { ...p, status: 'UNSOLD', soldToTeamId: undefined, soldPrice: undefined } : p
      ),
      activePlayerId: null,
      currentBid: 0,
      leadingTeamId: null,
      bidHistory: [],
    }));
    showToast(`${activePlayer.name} marked UNSOLD.`);
  };

  const handleRequeueUnsold = () => {
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.status === 'UNSOLD' ? { ...p, status: 'PENDING' } : p)),
    }));
    showToast('Moved all unsold players back to the active pool.');
  };

  const handleExportCsv = () => {
    const rows = [
      ['Player Name', 'Role', 'Status', 'Team', 'Base Price', 'Sold Price'],
      ...state.players.map((p) => {
        const teamName = state.teams.find((t) => t.id === p.soldToTeamId)?.name || '';
        return [p.name, p.role, p.status, teamName, String(p.basePrice), p.soldPrice ? String(p.soldPrice) : ''];
      }),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-auction-squads.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredPlayers = useMemo(() => {
    if (playerFilter === 'ALL') return state.players;
    return state.players.filter((p) => p.status === playerFilter);
  }, [state.players, playerFilter]);

  if (isLoadingEntitlements && !wallet) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-foreground/60">
        Loading Player Auction Module...
      </div>
    );
  }

  // Entitlement gate when neither Auction Plan nor Pro Plan is active
  if (!hasAuctionAccess) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-3xl border border-border bg-card p-6 md:p-10 text-center space-y-6 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-500 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Gavel className="w-3.5 h-3.5" /> Standalone Player Auction Module
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">
              Unlock Live Player Auctions
            </h1>
            <p className="text-sm text-foreground/70 max-w-xl mx-auto leading-relaxed">
              Run a dedicated single-sport player auction with team purses, live bidding console, and squad exports — no full tournament setup required and no month limit.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-2">
            <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-amber-500">Auction Plan</span>
                <span className="text-lg font-black text-foreground">₹499</span>
              </div>
              <p className="text-xs text-foreground/70">
                Single sport · Standalone Player Auction module only · No month limit.
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-primary/30 bg-primary/5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-primary">Pro Plan</span>
                <span className="text-lg font-black text-foreground">₹999</span>
              </div>
              <p className="text-xs text-foreground/70">
                Single sport · 1 Tournament or Championship + Live Player Auction · All modules · No month limit.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={`/org/${orgId}/organizer/subscription`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Choose Auction Plan or Pro Plan</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 pb-24 space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-border/80 bg-card p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Gavel className="w-3 h-3" /> Standalone Auction Module
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-border text-foreground/70">
              {state.sport} · Single Sport
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              {wallet?.activeTierName || 'Auction Plan'} · No Expiry
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-foreground tracking-tight">
            {state.eventTitle}
          </h1>
          <p className="text-xs text-foreground/60">
            Dedicated player auction studio for single-sport matches — manage team purses, live bidding, and final squads.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3 py-2 rounded-xl bg-surface border border-border text-xs font-bold flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-500" />
            <span>{wallet?.auctionCreditsAvailable ?? 0} Auction Pass</span>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={state.players.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-border hover:border-primary/40 text-xs font-bold text-foreground disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-card border border-border/80">
          <div className="text-[11px] font-semibold text-foreground/60">Teams</div>
          <div className="text-2xl font-black text-foreground mt-0.5">{state.teams.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-card border border-border/80">
          <div className="text-[11px] font-semibold text-foreground/60">Total Players</div>
          <div className="text-2xl font-black text-foreground mt-0.5">{state.players.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-card border border-border/80">
          <div className="text-[11px] font-semibold text-foreground/60">Sold</div>
          <div className="text-2xl font-black text-emerald-500 mt-0.5">{soldPlayers.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-card border border-border/80">
          <div className="text-[11px] font-semibold text-foreground/60">Remaining Pool</div>
          <div className="text-2xl font-black text-amber-500 mt-0.5">{pendingPlayers.length}</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'setup', label: '1. Match & Teams', icon: Shield },
          { id: 'players', label: `2. Player Pool (${state.players.length})`, icon: Users },
          { id: 'console', label: '3. Live Bidding Console', icon: Gavel },
          { id: 'squads', label: `4. Squads (${soldPlayers.length})`, icon: Trophy },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-card border border-border/80 text-foreground/70 hover:text-foreground'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MATCH & TEAMS SETUP */}
      {activeTab === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 rounded-2xl border border-border/80 bg-card p-5 space-y-4">
            <h2 className="text-sm font-black uppercase tracking-wider text-foreground">Auction Configuration</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-foreground/70 block mb-1">Auction Event Name</label>
                <input
                  type="text"
                  value={state.eventTitle}
                  onChange={(e) => setState((prev) => ({ ...prev, eventTitle: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm font-medium text-foreground"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-foreground/70 block mb-1">Single Sport</label>
                <select
                  value={state.sport}
                  onChange={(e) => setState((prev) => ({ ...prev, sport: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm font-medium text-foreground"
                >
                  {SPORTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-foreground/70 block mb-1">Bid Increment (₹)</label>
                  <input
                    type="number"
                    min={50}
                    step={50}
                    value={state.bidIncrement}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, bidIncrement: Math.max(50, Number(e.target.value) || 100) }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm font-medium text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-foreground/70 block mb-1">Default Base (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={state.defaultBasePrice}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, defaultBasePrice: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm font-medium text-foreground"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-border/80 bg-card p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-foreground">
                Participating Teams ({state.teams.length})
              </h2>
            </div>

            <form onSubmit={handleAddTeam} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                placeholder="Team name (e.g. Smash Kings)"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                className="sm:col-span-4 px-3.5 py-2.5 rounded-xl bg-surface border border-border text-xs font-medium text-foreground"
              />
              <input
                type="text"
                placeholder="Code (SMK)"
                maxLength={4}
                value={newTeamCode}
                onChange={(e) => setNewTeamCode(e.target.value.toUpperCase())}
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-surface border border-border text-xs font-bold uppercase text-foreground"
              />
              <input
                type="number"
                placeholder="Purse ₹"
                value={newTeamBudget}
                onChange={(e) => setNewTeamBudget(e.target.value)}
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-surface border border-border text-xs font-medium text-foreground"
              />
              <input
                type="number"
                placeholder="Max Squad"
                value={newTeamMaxSquad}
                onChange={(e) => setNewTeamMaxSquad(e.target.value)}
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-surface border border-border text-xs font-medium text-foreground"
              />
              <button
                type="submit"
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {state.teams.map((team) => {
                const stats = teamStats[team.id];
                return (
                  <div
                    key={team.id}
                    className="p-4 rounded-xl bg-surface/60 border border-border/80 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black shrink-0"
                        style={{ backgroundColor: team.color }}
                      >
                        {team.shortCode}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-foreground">{team.name}</div>
                        <div className="text-[11px] text-foreground/60">
                          Purse: ₹{team.budget.toLocaleString('en-IN')} · Max {team.maxSquad} players · Bought {stats?.count || 0}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveTeam(team.id)}
                      className="p-2 rounded-lg text-foreground/40 hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                      title="Remove Team"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLAYER POOL */}
      {activeTab === 'players' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <form onSubmit={handleAddPlayer} className="rounded-2xl border border-border/80 bg-card p-5 space-y-3">
              <h2 className="text-sm font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary" /> Add Single Player
              </h2>
              <input
                type="text"
                placeholder="Player full name"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-xs font-medium text-foreground"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Role (e.g. Batter)"
                  value={newPlayerRole}
                  onChange={(e) => setNewPlayerRole(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-surface border border-border text-xs font-medium text-foreground"
                />
                <input
                  type="number"
                  placeholder="Base Price ₹"
                  value={newPlayerBasePrice}
                  onChange={(e) => setNewPlayerBasePrice(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-surface border border-border text-xs font-medium text-foreground"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Player
              </button>
            </form>

            <div className="rounded-2xl border border-border/80 bg-card p-5 space-y-3">
              <h2 className="text-sm font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-amber-500" /> Quick Bulk Import
              </h2>
              <p className="text-[11px] text-foreground/60">
                Paste one player per line as <code className="text-foreground">Name, Role, BasePrice</code>
              </p>
              <textarea
                rows={4}
                placeholder={'Arjun Verma, All-Rounder, 500\nKarthik R, Bowler, 500\nVikram S, Captain, 1000'}
                value={bulkPlayersText}
                onChange={(e) => setBulkPlayersText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-xs font-medium text-foreground"
              />
              <button
                type="button"
                onClick={handleBulkAddPlayers}
                className="w-full py-2.5 rounded-xl bg-surface border border-border hover:border-primary/50 text-xs font-bold text-foreground cursor-pointer"
              >
                Import Players
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-border/80 bg-card p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5">
                {(['ALL', 'PENDING', 'SOLD', 'UNSOLD'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPlayerFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      playerFilter === f
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-surface border border-border text-foreground/70'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              {unsoldPlayers.length > 0 && (
                <button
                  type="button"
                  onClick={handleRequeueUnsold}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[11px] font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Re-queue Unsold ({unsoldPlayers.length})
                </button>
              )}
            </div>

            {filteredPlayers.length === 0 ? (
              <div className="py-12 text-center text-xs text-foreground/50">
                No players in this list yet. Add players on the left to start bidding.
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {filteredPlayers.map((p) => {
                  const soldTeam = state.teams.find((t) => t.id === p.soldToTeamId);
                  return (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-foreground">{p.name}</div>
                        <div className="text-[11px] text-foreground/60">
                          {p.role} · Base ₹{p.basePrice.toLocaleString('en-IN')}
                          {soldTeam && p.soldPrice
                            ? ` · Sold to ${soldTeam.name} (₹${p.soldPrice.toLocaleString('en-IN')})`
                            : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            p.status === 'SOLD'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : p.status === 'UNSOLD'
                              ? 'bg-destructive/15 text-destructive'
                              : 'bg-surface border border-border text-foreground/60'
                          }`}
                        >
                          {p.status}
                        </span>
                        {p.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleBringToBlock(p.id)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-[11px] font-black flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> Bid Now
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE BIDDING CONSOLE */}
      {activeTab === 'console' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-border/80 bg-card p-6 space-y-6">
            {!activePlayer ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
                  <Gavel className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-foreground">No Player Currently on the Block</h2>
                  <p className="text-xs text-foreground/60 mt-1">
                    {pendingPlayers.length > 0
                      ? `${pendingPlayers.length} players waiting in the auction pool.`
                      : 'Add players in the Player Pool tab to begin live bidding.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleNextPendingPlayer}
                  disabled={pendingPlayers.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  <Play className="w-4 h-4" /> Call Next Player
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border/60">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">
                      On The Auction Block
                    </span>
                    <h2 className="text-2xl md:text-3xl font-black text-foreground mt-0.5">{activePlayer.name}</h2>
                    <div className="text-xs font-semibold text-foreground/60 mt-1">
                      {activePlayer.role} · Base Price: ₹{activePlayer.basePrice.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-surface border border-border/80 text-right min-w-[180px]">
                    <div className="text-[10px] font-black uppercase tracking-wider text-foreground/50">
                      {state.leadingTeamId ? 'Current Highest Bid' : 'Opening Bid'}
                    </div>
                    <div className="text-3xl font-black text-primary tabular-nums">
                      ₹{state.currentBid.toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs font-bold text-foreground/80 mt-0.5">
                      {state.leadingTeamId
                        ? state.teams.find((t) => t.id === state.leadingTeamId)?.name
                        : 'No bids yet'}
                    </div>
                  </div>
                </div>

                {/* Team Bid Buttons */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-foreground/70">
                    Tap a team to bid ₹
                    {(state.leadingTeamId ? state.currentBid + state.bidIncrement : activePlayer.basePrice).toLocaleString(
                      'en-IN'
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {state.teams.map((team) => {
                      const stats = teamStats[team.id];
                      const nextAmount = state.leadingTeamId
                        ? state.currentBid + state.bidIncrement
                        : activePlayer.basePrice;
                      const isLeading = state.leadingTeamId === team.id;
                      const disabled =
                        isLeading || !stats || stats.remaining < nextAmount || stats.count >= team.maxSquad;
                      return (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => handlePlaceBid(team.id)}
                          disabled={disabled}
                          className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer disabled:opacity-45 ${
                            isLeading
                              ? 'border-primary bg-primary/10'
                              : 'border-border bg-surface/60 hover:border-primary/50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className="w-9 h-9 rounded-xl text-white text-xs font-black flex items-center justify-center shrink-0"
                              style={{ backgroundColor: team.color }}
                            >
                              {team.shortCode}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-foreground">{team.name}</div>
                              <div className="text-[11px] text-foreground/60">
                                Left: ₹{(stats?.remaining ?? 0).toLocaleString('en-IN')} · {stats?.count ?? 0}/
                                {team.maxSquad}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-black text-primary">
                            {isLeading ? 'LEADING' : `+ Bid`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hammer Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border/60">
                  <button
                    type="button"
                    onClick={handleMarkSold}
                    disabled={!state.leadingTeamId}
                    className="flex-1 py-3 px-4 rounded-xl bg-emerald-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> SOLD!
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkUnsold}
                    className="py-3 px-4 rounded-xl bg-destructive/15 text-destructive border border-destructive/30 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> Unsold
                  </button>
                  <button
                    type="button"
                    onClick={handleUndoBid}
                    disabled={state.bidHistory.length === 0}
                    className="py-3 px-4 rounded-xl bg-surface border border-border text-foreground font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <Undo2 className="w-4 h-4" /> Undo
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right Sidebar: Live Bid Log */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Live Bid History</h3>
            {state.bidHistory.length === 0 ? (
              <p className="text-xs text-foreground/50 py-6 text-center">No bids placed for current player.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {state.bidHistory.map((b, i) => (
                  <div
                    key={`${b.teamId}-${b.amount}-${i}`}
                    className="p-3 rounded-xl bg-surface/60 border border-border/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-foreground">{b.teamName}</div>
                      <div className="text-[10px] text-foreground/50">{b.timestamp}</div>
                    </div>
                    <div className="font-black text-primary">₹{b.amount.toLocaleString('en-IN')}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: FINAL SQUADS */}
      {activeTab === 'squads' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {state.teams.map((team) => {
            const stats = teamStats[team.id];
            return (
              <div key={team.id} className="rounded-2xl border border-border/80 bg-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl text-white text-xs font-black flex items-center justify-center"
                      style={{ backgroundColor: team.color }}
                    >
                      {team.shortCode}
                    </div>
                    <div>
                      <h3 className="text-base font-black text-foreground">{team.name}</h3>
                      <p className="text-[11px] text-foreground/60">
                        {stats?.count || 0}/{team.maxSquad} Players · Spent ₹{(stats?.spent || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase text-foreground/50">Purse Left</div>
                    <div className="text-sm font-black text-emerald-500">
                      ₹{(stats?.remaining || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {!stats || stats.players.length === 0 ? (
                  <p className="text-xs text-foreground/50 py-4 text-center border-t border-border/40">
                    No players bought yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border/40 border-t border-border/40">
                    {stats.players.map((p) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-foreground">{p.name}</span>
                          <span className="text-foreground/50 ml-2">{p.role}</span>
                        </div>
                        <span className="font-black text-primary">₹{(p.soldPrice || 0).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
