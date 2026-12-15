'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useVolleyballStore, Team } from '../../../../lib/store/useVolleyballStore';
import { Wifi, Battery, Signal, Circle, RotateCcw, Flag, Camera, Cast, Users, Undo2, Palette } from 'lucide-react';
import VolleyballPointModal from '../components/VolleyballPointModal';
import VolleyballSubModal from '../components/VolleyballSubModal';
import VolleyballTimeoutModal from '../components/VolleyballTimeoutModal';
import RosterModal from '../components/RosterModal';
import { ThemeModal } from '@/components/theme/ThemeModal';

export default function VolleyballScoringBoard({ matchId }: { matchId: string }) {
  const router = useRouter();
  const store = useVolleyballStore();
  const [mounted, setMounted] = useState(false);

  const [activeModal, setActiveModal] = useState<'point' | 'sub' | 'timeout' | null>(null);
  const [activeTeam, setActiveTeam] = useState<Team>('A');
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isRosterOpen, setIsRosterOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!store.config) {
      router.push('/match-setup');
    }
  }, [store.config, router]);

  if (!mounted || !store.config) return null;

  const teamA = store.config.teamA || 'Team A';
  const teamB = store.config.teamB || 'Team B';

  const isDecidingSet = store.currentSet === store.config.bestOfSets;
  const targetPoints = isDecidingSet ? 15 : store.config.pointsPerSet;
  const hardCap = isDecidingSet ? 20 : 30;

  let setPointFlag: string | null = null;
  if ((store.pointsA >= targetPoints - 1 && store.pointsA > store.pointsB) || store.pointsA === hardCap - 1) {
    const isMatchPoint = store.setsA === Math.ceil(store.config.bestOfSets / 2) - 1;
    setPointFlag = `${isMatchPoint ? 'match point' : 'set point'} — ${teamA}`;
  } else if ((store.pointsB >= targetPoints - 1 && store.pointsB > store.pointsA) || store.pointsB === hardCap - 1) {
    const isMatchPoint = store.setsB === Math.ceil(store.config.bestOfSets / 2) - 1;
    setPointFlag = `${isMatchPoint ? 'match point' : 'set point'} — ${teamB}`;
  }

  const handlePointClick = (team: Team) => {
    setActiveTeam(team);
    setActiveModal('point');
  };

  const handleSubClick = () => {
    setActiveTeam('A');
    setActiveModal('sub');
  };

  const handleTimeoutClick = () => {
    setActiveTeam('A');
    setActiveModal('timeout');
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-background text-foreground overflow-hidden font-sans select-none">
      
      {/* Top Header */}
      <header
        className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between border-b backdrop-blur-md shrink-0 z-30"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-500/12 border border-rose-500/25 text-rose-600 dark:text-rose-400 rounded-full text-[9.5px] font-black uppercase tracking-wider shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            Live
          </span>
          <span className="text-xs font-black text-foreground/80 tracking-tight truncate">
            Best of {store.config.bestOfSets} <span className="text-text-muted font-bold">· 6v6</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setIsThemeModalOpen(true)}
            title="Choose Theme"
            className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/25 text-primary hover:bg-primary/20 active:scale-95 transition-all flex items-center justify-center"
          >
            <Palette className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsRosterOpen(true)}
            title="Team Roster & Court View"
            className="w-8 h-8 rounded-xl border text-foreground/75 hover:text-foreground hover:bg-foreground/5 active:scale-95 transition-all flex items-center justify-center"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            onClick={() => store.undoLastAction()}
            title="Undo"
            className="w-8 h-8 rounded-xl border text-foreground/75 hover:text-foreground hover:bg-foreground/5 active:scale-95 transition-all flex items-center justify-center"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <Undo2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Scrollable Area */}
      <div className="flex-1 overflow-y-auto w-full">
        <div className="max-w-lg mx-auto w-full flex flex-col pt-3.5 pb-4 space-y-3 px-3.5">
          
          {/* Hero Broadcast Scoreboard Card */}
          <div
            className="rounded-3xl border p-4 sm:p-5 relative shadow-xs space-y-3.5 overflow-hidden"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {/* Subtle Ambient Theme Glow */}
            <div
              className="absolute -top-12 -right-12 w-36 h-36 rounded-full blur-3xl opacity-15 pointer-events-none"
              style={{ backgroundColor: 'var(--athlon-primary)' }}
            />

            {/* Top Meta Row: Current Set + Sets Won */}
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[9.5px] font-black uppercase tracking-wider shadow-2xs">
                  Set {store.currentSet}
                </span>
                <span className="text-[10.5px] font-bold text-text-muted">
                  To {targetPoints} pts
                </span>
              </div>

              <span
                className="px-2.5 py-0.5 rounded-full border text-[10.5px] font-mono font-black text-foreground/85 tabular-nums"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                Sets {store.setsA} — {store.setsB}
              </span>
            </div>

            {/* Set / Match Point Alert Banner */}
            {setPointFlag && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-[10.5px] font-black uppercase tracking-wider text-center animate-pulse">
                {setPointFlag}
              </div>
            )}

            {/* Split Scoreboard Panels */}
            <div className="relative grid grid-cols-2 gap-2.5">
              {/* Team A Score Panel */}
              <div
                className={`rounded-2xl border p-3.5 flex flex-col items-center justify-center text-center transition-all ${
                  store.servingTeam === 'A' ? 'border-primary/40 bg-primary/[0.06] shadow-2xs' : ''
                }`}
                style={
                  store.servingTeam !== 'A'
                    ? {
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border-subtle)',
                      }
                    : undefined
                }
              >
                <div className="flex items-center gap-1.5 max-w-full mb-1">
                  {store.servingTeam === 'A' && (
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
                  )}
                  <span
                    className={`text-xs font-black uppercase tracking-wider truncate ${
                      store.servingTeam === 'A' ? 'text-primary' : 'text-text-muted'
                    }`}
                  >
                    {teamA}
                  </span>
                </div>
                <span className="text-5xl sm:text-6xl font-black font-mono tabular-nums tracking-tighter text-foreground leading-none">
                  {store.pointsA}
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest mt-1.5 text-primary min-h-[14px]">
                  {store.servingTeam === 'A' ? 'Serving' : ''}
                </span>
              </div>

              {/* Team B Score Panel */}
              <div
                className={`rounded-2xl border p-3.5 flex flex-col items-center justify-center text-center transition-all ${
                  store.servingTeam === 'B' ? 'border-primary/40 bg-primary/[0.06] shadow-2xs' : ''
                }`}
                style={
                  store.servingTeam !== 'B'
                    ? {
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border-subtle)',
                      }
                    : undefined
                }
              >
                <div className="flex items-center gap-1.5 max-w-full mb-1">
                  {store.servingTeam === 'B' && (
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
                  )}
                  <span
                    className={`text-xs font-black uppercase tracking-wider truncate ${
                      store.servingTeam === 'B' ? 'text-primary' : 'text-text-muted'
                    }`}
                  >
                    {teamB}
                  </span>
                </div>
                <span className="text-5xl sm:text-6xl font-black font-mono tabular-nums tracking-tighter text-foreground leading-none">
                  {store.pointsB}
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest mt-1.5 text-primary min-h-[14px]">
                  {store.servingTeam === 'B' ? 'Serving' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Previous Sets Strip */}
          {store.currentSet > 1 && (
            <div className="flex gap-2 overflow-x-auto hide-scrollbar">
              {store.setScores.map((score, idx) => (
                <div
                  key={idx}
                  className="flex flex-col items-center min-w-[68px] rounded-2xl py-2 px-3 border shadow-2xs shrink-0"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <span className="text-[9.5px] text-text-muted font-black uppercase tracking-wider">
                    Set {idx + 1}
                  </span>
                  <span className="text-xs font-black font-mono text-foreground mt-0.5 tabular-nums">
                    {score.pointsA}–{score.pointsB}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Team Details Bento Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Team A Details */}
            <div
              className="rounded-3xl border p-3.5 flex flex-col gap-2 shadow-xs"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-border/50">
                <span className="text-[10.5px] font-black text-foreground uppercase tracking-wider truncate">
                  {teamA}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-mono font-black shrink-0">
                  P{store.rotationPosA}
                </span>
              </div>

              <div className="flex justify-between items-center text-[11.5px]">
                <span className="text-text-muted font-semibold">Timeouts</span>
                <span className="font-black text-foreground font-mono tabular-nums">
                  {store.timeoutsA}<span className="text-text-muted font-medium">/2</span>
                </span>
              </div>

              <div className="flex justify-between items-center text-[11.5px]">
                <span className="text-text-muted font-semibold">Subs</span>
                <span className="font-black text-foreground font-mono tabular-nums">
                  {store.subsUsedA}<span className="text-text-muted font-medium">/6</span>
                </span>
              </div>

              <div className="flex justify-between items-center text-[11.5px]">
                <span className="text-text-muted font-semibold">Rotation</span>
                <span className="font-bold text-foreground font-mono">Pos {store.rotationPosA}</span>
              </div>
            </div>

            {/* Team B Details */}
            <div
              className="rounded-3xl border p-3.5 flex flex-col gap-2 shadow-xs"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-border/50">
                <span className="text-[10.5px] font-black text-foreground uppercase tracking-wider truncate">
                  {teamB}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-foreground/8 border border-border text-foreground/80 text-[9px] font-mono font-black shrink-0">
                  P{store.rotationPosB}
                </span>
              </div>

              <div className="flex justify-between items-center text-[11.5px]">
                <span className="text-text-muted font-semibold">Timeouts</span>
                <span className="font-black text-foreground font-mono tabular-nums">
                  {store.timeoutsB}<span className="text-text-muted font-medium">/2</span>
                </span>
              </div>

              <div className="flex justify-between items-center text-[11.5px]">
                <span className="text-text-muted font-semibold">Subs</span>
                <span className="font-black text-foreground font-mono tabular-nums">
                  {store.subsUsedB}<span className="text-text-muted font-medium">/6</span>
                </span>
              </div>

              <div className="flex justify-between items-center text-[11.5px]">
                <span className="text-text-muted font-semibold">Rotation</span>
                <span className="font-bold text-foreground font-mono">Pos {store.rotationPosB}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Elevated Action Dock */}
      <div
        className="px-3.5 pt-3.5 pb-5 sm:pb-7 border-t rounded-t-[28px] shrink-0 relative z-20 shadow-[0_-10px_28px_-10px_rgba(0,0,0,0.08)]"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        <div className="max-w-lg mx-auto space-y-2.5">
          {/* Primary Point Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => handlePointClick('A')}
              className="h-14 px-3.5 bg-primary/12 hover:bg-primary/20 active:scale-95 border border-primary/35 text-primary rounded-2xl transition-all shadow-2xs flex items-center justify-between gap-2"
            >
              <div className="text-left min-w-0">
                <span className="text-[9px] font-black uppercase tracking-widest opacity-75 block leading-none">
                  Point
                </span>
                <span className="text-sm font-black uppercase tracking-tight truncate block mt-0.5 leading-tight">
                  {teamA}
                </span>
              </div>
              <span className="w-8 h-8 rounded-xl bg-primary text-primary-foreground font-mono font-black text-sm flex items-center justify-center shrink-0 shadow-sm shadow-primary/25">
                +1
              </span>
            </button>

            <button
              onClick={() => handlePointClick('B')}
              className="h-14 px-3.5 hover:bg-foreground/5 active:scale-95 border text-foreground rounded-2xl transition-all shadow-2xs flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="text-left min-w-0">
                <span className="text-[9px] font-black uppercase tracking-widest text-text-muted block leading-none">
                  Point
                </span>
                <span className="text-sm font-black uppercase tracking-tight truncate block mt-0.5 leading-tight">
                  {teamB}
                </span>
              </div>
              <span className="w-8 h-8 rounded-xl bg-foreground text-background font-mono font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
                +1
              </span>
            </button>
          </div>

          {/* Utility Row: Timeout, Sub, Undo */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={handleTimeoutClick}
              className="h-12 rounded-2xl border text-foreground/85 hover:bg-foreground/5 transition-all flex flex-col items-center justify-center gap-0.5 active:scale-95 shadow-2xs"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <RotateCcw className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="text-[10.5px] font-black uppercase tracking-wider leading-none">Timeout</span>
            </button>

            <button
              onClick={handleSubClick}
              className="h-12 rounded-2xl border text-foreground/85 hover:bg-foreground/5 transition-all flex flex-col items-center justify-center gap-0.5 active:scale-95 shadow-2xs"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <Users className="w-4 h-4 text-primary" />
              <span className="text-[10.5px] font-black uppercase tracking-wider leading-none">Sub</span>
            </button>

            <button
              onClick={() => store.undoLastAction()}
              className="h-12 rounded-2xl border text-foreground/85 hover:bg-foreground/5 transition-all flex flex-col items-center justify-center gap-0.5 active:scale-95 shadow-2xs"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <Undo2 className="w-4 h-4 text-text-muted" />
              <span className="text-[10.5px] font-black uppercase tracking-wider leading-none">Undo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <VolleyballPointModal
        matchId={matchId}
        isOpen={activeModal === 'point'}
        onClose={() => setActiveModal(null)}
        team={activeTeam}
      />
      <VolleyballSubModal
        matchId={matchId}
        isOpen={activeModal === 'sub'}
        onClose={() => setActiveModal(null)}
        defaultTeam={activeTeam}
      />
      <VolleyballTimeoutModal
        matchId={matchId}
        isOpen={activeModal === 'timeout'}
        onClose={() => setActiveModal(null)}
        team={activeTeam}
      />

      {/* Roster & Court Field Modal */}
      <RosterModal
        isOpen={isRosterOpen}
        onClose={() => setIsRosterOpen(false)}
        sport="Volleyball"
        teamAName={teamA}
        teamBName={teamB}
        playersA={store.playersA}
        playersB={store.playersB}
        onSubstitute={store.substitutePlayer}
      />

      {/* Theme Modal */}
      <ThemeModal open={isThemeModalOpen} onClose={() => setIsThemeModalOpen(false)} />
    </div>
  );
}
