import React, { useState, useEffect } from 'react';
import { useVolleyballStore, Team } from '../../../../lib/store/useVolleyballStore';
import { X, Check, ArrowLeftRight } from 'lucide-react';

interface VolleyballSubModalProps {
  matchId: string;
  isOpen: boolean;
  onClose: () => void;
  defaultTeam?: Team;
}

export default function VolleyballSubModal({ matchId, isOpen, onClose, defaultTeam = 'A' }: VolleyballSubModalProps) {
  const store = useVolleyballStore();
  const [team, setTeam] = useState<Team>(defaultTeam);
  const [rotationPos, setRotationPos] = useState<number>(1);
  const [playerOffId, setPlayerOffId] = useState<string>('');
  const [playerOnId, setPlayerOnId] = useState<string>('');
  const [isLibero, setIsLibero] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTeam(defaultTeam);
      setRotationPos(1);
      setPlayerOffId('');
      setPlayerOnId('');
      setIsLibero(false);
    }
  }, [isOpen, defaultTeam]);

  if (!isOpen) return null;

  const players = team === 'A' ? store.playersA : store.playersB;
  const onFieldPlayers = players.filter(p => p.onField);
  const offFieldPlayers = players.filter(p => !p.onField);
  const subsUsed = team === 'A' ? store.subsUsedA : store.subsUsedB;

  const handleTeamChange = (nextTeam: Team) => {
    setTeam(nextTeam);
    setPlayerOffId('');
    setPlayerOnId('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerOffId || !playerOnId) return;

    store.addSubstitutionDetailed(team, playerOffId, playerOnId, isLibero);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        {/* Mobile Sheet Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-foreground/15" />
        </div>

        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/12 border border-primary/25 text-primary flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-tight">
                Substitution
              </h2>
              <p className="text-[11px] font-medium text-text-muted leading-tight mt-0.5 truncate">
                Set {store.currentSet} · {store.pointsA}–{store.pointsB} · Subs {subsUsed}/6
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8.5 h-8.5 rounded-xl border flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/5 active:scale-95 transition-all shrink-0"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
            aria-label="Close substitution modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Team Selection */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-widest block pl-0.5">
              Team
            </label>
            <div
              className="flex p-1 rounded-2xl border gap-1"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <button
                type="button"
                onClick={() => handleTeamChange('A')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all truncate ${
                  team === 'A'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                {store.config?.teamA || 'Team A'}
              </button>
              <button
                type="button"
                onClick={() => handleTeamChange('B')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all truncate ${
                  team === 'B'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                {store.config?.teamB || 'Team B'}
              </button>
            </div>
          </div>

          {/* Rotation Position */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-text-muted uppercase tracking-widest block pl-0.5">
              Rotation Position
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setRotationPos(pos)}
                  className={`h-10 rounded-xl border text-xs font-mono font-black transition-all active:scale-95 ${
                    rotationPos === pos
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                  style={
                    rotationPos !== pos
                      ? {
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }
                      : undefined
                  }
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          {/* Players */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-widest flex items-center gap-1.5 pl-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <span>Player Off</span>
              </label>
              <select
                value={playerOffId}
                onChange={(e) => setPlayerOffId(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-3 text-xs font-bold text-foreground focus:outline-none focus:border-primary transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
                required
              >
                <option value="">Select player going off...</option>
                {onFieldPlayers.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.jerseyNumber ? `(#${p.jerseyNumber})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-text-muted uppercase tracking-widest flex items-center gap-1.5 pl-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Player On</span>
              </label>
              <select
                value={playerOnId}
                onChange={(e) => setPlayerOnId(e.target.value)}
                className="w-full rounded-xl border px-3.5 py-3 text-xs font-bold text-foreground focus:outline-none focus:border-primary transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
                required
              >
                <option value="">Select player coming on...</option>
                {offFieldPlayers.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.jerseyNumber ? `(#${p.jerseyNumber})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Libero Toggle */}
          <button
            type="button"
            onClick={() => setIsLibero(!isLibero)}
            className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all ${
              isLibero ? 'border-primary/40 bg-primary/[0.06]' : ''
            }`}
            style={
              !isLibero
                ? {
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }
                : undefined
            }
          >
            <div
              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                isLibero
                  ? 'bg-primary border-primary text-primary-foreground'
                  : 'border-border bg-card'
              }`}
            >
              {isLibero && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-foreground block leading-tight">
                Libero Swap
              </span>
              <span className="text-[10.5px] font-medium text-text-muted block mt-0.5 leading-tight">
                Doesn&apos;t count against the 6-sub limit
              </span>
            </div>
          </button>

          {/* Actions */}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11.5 rounded-xl border text-xs font-black uppercase tracking-wider text-foreground/75 hover:text-foreground hover:bg-foreground/5 active:scale-[0.98] transition-all"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!playerOffId || !playerOnId}
              className="flex-1 h-11.5 rounded-xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-wider hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all shadow-sm shadow-primary/20"
            >
              Confirm Sub
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
