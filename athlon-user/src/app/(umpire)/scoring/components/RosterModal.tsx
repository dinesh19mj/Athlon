import { useState } from 'react';
import { X, ArrowLeftRight, Users, LayoutList, Map } from 'lucide-react';
import { Player, Team } from '@/lib/store/useMatchStore';
import FieldView from './FieldView';

interface RosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  sport: string;
  teamAName: string;
  teamBName: string;
  playersA: Player[];
  playersB: Player[];
  onSubstitute: (team: Team, playerOutId: string, playerInId: string) => void;
}

export default function RosterModal({ 
  isOpen, 
  onClose, 
  sport,
  teamAName, 
  teamBName, 
  playersA, 
  playersB, 
  onSubstitute 
}: RosterModalProps) {
  const [activeTab, setActiveTab] = useState<Team>('A');
  const [viewMode, setViewMode] = useState<'list' | 'field'>('field');
  
  const [selectedOutId, setSelectedOutId] = useState<string | null>(null);
  const [selectedInId, setSelectedInId] = useState<string | null>(null);

  const [quickSubOut, setQuickSubOut] = useState('');
  const [quickSubIn, setQuickSubIn] = useState('');
  const [subError, setSubError] = useState<string | null>(null);

  if (!isOpen) return null;

  const activePlayers = activeTab === 'A' ? playersA : playersB;
  const onFieldPlayers = activePlayers.filter(p => p.onField);
  const benchedPlayers = activePlayers.filter(p => !p.onField);

  const handlePlayerClick = (player: Player) => {
    setSubError(null);
    if (player.onField) {
      // Toggle selection for player going OUT
      setSelectedOutId(selectedOutId === player.id ? null : player.id);
    } else {
      // Toggle selection for player coming IN
      setSelectedInId(selectedInId === player.id ? null : player.id);
    }
  };

  const handleConfirmSub = () => {
    if (selectedOutId && selectedInId) {
      onSubstitute(activeTab, selectedOutId, selectedInId);
      setSelectedOutId(null);
      setSelectedInId(null);
    }
  };

  const handleQuickSub = (e: React.FormEvent) => {
    e.preventDefault();
    setSubError(null);
    const pOut = onFieldPlayers.find(p => p.jerseyNumber === quickSubOut.trim());
    const pIn = benchedPlayers.find(p => p.jerseyNumber === quickSubIn.trim());
    
    if (pOut && pIn) {
      onSubstitute(activeTab, pOut.id, pIn.id);
      setQuickSubOut('');
      setQuickSubIn('');
    } else {
      setSubError('No matching on-field / bench jersey numbers found.');
      setTimeout(() => setSubError(null), 3500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background text-foreground animate-in fade-in duration-200">
      {/* COMPACT HEADER */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b shrink-0"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-black text-sm uppercase tracking-wider text-foreground leading-tight">
              Roster &amp; Subs
            </h2>
            <p className="text-[11px] text-text-muted font-medium leading-tight mt-0.5 truncate">
              Manage on-field &amp; bench players
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-9 h-9 rounded-xl border flex items-center justify-center text-foreground/70 hover:text-foreground hover:bg-foreground/5 active:scale-95 transition-all shrink-0"
          style={{
            backgroundColor: 'var(--athlon-surface)',
            borderColor: 'var(--athlon-border)',
          }}
          aria-label="Close roster"
        >
          <X className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* UNIFIED CONTROLS BAR (Team Switch + View Toggle + Quick Swap) */}
      <div
        className="px-4 py-3 border-b space-y-2.5 shrink-0"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        <div className="max-w-lg mx-auto space-y-2.5">
          {/* Row 1: Team Segmented Switch + List/Field Toggle */}
          <div className="flex items-center gap-2">
            <div
              className="flex-1 flex p-1 rounded-xl border min-w-0"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <button
                onClick={() => {
                  setActiveTab('A');
                  setSelectedOutId(null);
                  setSelectedInId(null);
                  setQuickSubOut('');
                  setQuickSubIn('');
                  setSubError(null);
                }}
                className={`flex-1 py-2 px-2 text-[11px] font-black uppercase tracking-wider rounded-lg transition-all truncate ${
                  activeTab === 'A'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                {teamAName}
              </button>
              <button
                onClick={() => {
                  setActiveTab('B');
                  setSelectedOutId(null);
                  setSelectedInId(null);
                  setQuickSubOut('');
                  setQuickSubIn('');
                  setSubError(null);
                }}
                className={`flex-1 py-2 px-2 text-[11px] font-black uppercase tracking-wider rounded-lg transition-all truncate ${
                  activeTab === 'B'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                {teamBName}
              </button>
            </div>

            {/* Compact View Mode Toggle */}
            <div
              className="flex p-1 rounded-xl border shrink-0"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <button
                onClick={() => setViewMode('list')}
                title="List View"
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'list'
                    ? 'bg-card text-foreground shadow-2xs border border-border/60'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <LayoutList className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('field')}
                title="Field View"
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'field'
                    ? 'bg-card text-foreground shadow-2xs border border-border/60'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <Map className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Row 2: Quick Swap Strip */}
          <form
            onSubmit={handleQuickSub}
            className="flex items-center gap-2 p-1.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border-subtle)',
            }}
          >
            <input
              type="text"
              placeholder="Out #"
              value={quickSubOut}
              onChange={(e) => setQuickSubOut(e.target.value)}
              className="flex-1 min-w-0 h-8.5 rounded-lg border px-2.5 text-center text-xs font-mono font-bold text-foreground focus:outline-none focus:border-rose-500 placeholder:text-text-muted/60 transition-colors"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            />
            <ArrowLeftRight className="w-3.5 h-3.5 text-text-muted shrink-0" />
            <input
              type="text"
              placeholder="In #"
              value={quickSubIn}
              onChange={(e) => setQuickSubIn(e.target.value)}
              className="flex-1 min-w-0 h-8.5 rounded-lg border px-2.5 text-center text-xs font-mono font-bold text-foreground focus:outline-none focus:border-emerald-500 placeholder:text-text-muted/60 transition-colors"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            />
            <button
              type="submit"
              disabled={!quickSubOut.trim() || !quickSubIn.trim()}
              className="h-8.5 px-3.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-black uppercase tracking-wider disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all shrink-0 shadow-2xs"
            >
              Swap
            </button>
          </form>

          {subError && (
            <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 text-center">
              {subError}
            </p>
          )}
        </div>
      </div>

      {/* CONTENT */}
      <div className="flex-1 overflow-y-auto p-4 hide-scrollbar pb-28">
        <div className="max-w-lg mx-auto space-y-5">
          {/* ON FIELD SECTION */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h3 className="text-[11px] font-black uppercase tracking-wider text-foreground">
                  On Field
                </h3>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 leading-none">
                  {onFieldPlayers.length}
                </span>
              </div>
              <span className="text-[10px] font-medium text-text-muted">Tap player to sub out</span>
            </div>

            {viewMode === 'field' ? (
              <div
                className="rounded-3xl border p-2.5 shadow-2xs"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <FieldView
                  sport={sport}
                  players={onFieldPlayers}
                  selectedOutId={selectedOutId}
                  onPlayerClick={handlePlayerClick}
                />
              </div>
            ) : (
              <div className="space-y-2">
                {onFieldPlayers.length === 0 && (
                  <p className="text-xs text-text-muted px-2 font-medium italic">No players on field.</p>
                )}
                {onFieldPlayers.map((p) => {
                  const isSelected = selectedOutId === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handlePlayerClick(p)}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-left active:scale-[0.99] ${
                        isSelected
                          ? 'bg-rose-500/10 border-rose-500/40 shadow-2xs'
                          : 'hover:border-primary/30'
                      }`}
                      style={
                        !isSelected
                          ? {
                              backgroundColor: 'var(--athlon-card)',
                              borderColor: 'var(--athlon-border)',
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-mono font-black shrink-0 ${
                            isSelected
                              ? 'bg-rose-500 text-white border-rose-500'
                              : 'bg-primary/10 text-primary border-primary/20'
                          }`}
                        >
                          {p.jerseyNumber || '#'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-foreground truncate">
                            {p.name || 'Unnamed Player'}
                          </div>
                          <div className="text-[10px] text-text-muted uppercase tracking-wider font-bold mt-0.5">
                            {p.position || 'On Field'}
                          </div>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black uppercase tracking-wider shrink-0">
                          Sub Out
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* BENCH SECTION */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <h3 className="text-[11px] font-black uppercase tracking-wider text-foreground">
                  Bench
                </h3>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25 leading-none">
                  {benchedPlayers.length}
                </span>
              </div>
              {benchedPlayers.length > 0 && (
                <span className="text-[10px] font-medium text-text-muted">Tap player to sub in</span>
              )}
            </div>

            <div className="space-y-2">
              {benchedPlayers.length === 0 ? (
                <div
                  className="rounded-2xl border border-dashed p-5 text-center text-xs font-medium text-text-muted"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  No substitute players on the bench.
                </div>
              ) : (
                benchedPlayers.map((p) => {
                  const isSelected = selectedInId === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handlePlayerClick(p)}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-left active:scale-[0.99] ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500/40 shadow-2xs'
                          : 'hover:border-primary/30'
                      }`}
                      style={
                        !isSelected
                          ? {
                              backgroundColor: 'var(--athlon-card)',
                              borderColor: 'var(--athlon-border)',
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-mono font-black shrink-0 ${
                            isSelected
                              ? 'bg-emerald-500 text-white border-emerald-500'
                              : 'bg-foreground/5 text-foreground/70 border-border'
                          }`}
                        >
                          {p.jerseyNumber || '#'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-foreground truncate">
                            {p.name || 'Unnamed Player'}
                          </div>
                          <div className="text-[10px] text-text-muted uppercase tracking-wider font-bold mt-0.5">
                            {p.position || 'Substitute'}
                          </div>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[9.5px] font-black uppercase tracking-wider shrink-0">
                          Sub In
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER ACTION */}
      {selectedOutId && selectedInId && (
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pt-10 z-10 animate-in slide-in-from-bottom-8">
          <div className="max-w-lg mx-auto">
            <button
              onClick={handleConfirmSub}
              className="w-full h-12 bg-primary text-primary-foreground font-black uppercase tracking-wider rounded-2xl text-xs flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all shadow-lg shadow-primary/25"
            >
              <ArrowLeftRight className="w-4 h-4" />
              Confirm Substitution
            </button>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
}
