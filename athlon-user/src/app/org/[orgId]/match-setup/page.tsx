"use client";

import React, { useState, useEffect, use } from "react";
import { Trophy, Calendar, Users, ArrowRight, ClipboardList } from "lucide-react";
import { useRouter } from "next/navigation";
import { TournamentService, Tournament } from "@/lib/api/tournaments";

export default function MatchSetupTournamentsPage({ params }: { params: Promise<{ orgId: string }> }) {
  const resolvedParams = use(params);
  const orgId = resolvedParams.orgId;
  const router = useRouter();
  
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTournaments = async () => {
      try {
        const response = await TournamentService.getByOrg(orgId);
        if (response && response.data) {
          setTournaments(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch tournaments:", error);
      }
      setIsLoading(false);
    };
    fetchTournaments();
  }, [orgId]);

  return (
    <>
    <div className="block md:hidden p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-3 border border-primary/20">
            <ClipboardList className="w-3.5 h-3.5" />
            Match Setup
          </div>
          <h1 className="text-3xl font-bold text-foreground">Select a Tournament</h1>
          <p className="text-text-muted mt-2">Choose a tournament to assign courts and umpires to matches.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-20 text-muted-foreground">Loading tournaments...</div>
      ) : tournaments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-surface border border-dashed border-border rounded-xl">
          <Trophy className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
          <p className="text-lg font-medium text-foreground">No Tournaments Found</p>
          <p className="text-text-muted">Create a tournament first to setup matches.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments.map((tournament) => (
            <div 
              key={tournament.tournamentUuid}
              onClick={() => router.push(`/org/${orgId}/match-setup/${tournament.tournamentUuid}`)}
              className="bg-surface-elevated border border-border rounded-xl p-6 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5 cursor-pointer transition-all group flex flex-col h-full relative overflow-hidden"
            >
              {/* Premium Gradient Hover Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
                  <Trophy className="w-5 h-5 text-primary" />
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md ${
                    tournament.status === 'PUBLISHED' ? 'bg-success/10 text-success border border-success/20' : 
                    tournament.status === 'DRAFT' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 
                    'bg-surface text-text-muted border border-border'
                  }`}>
                    {tournament.status}
                  </span>
                </div>
              </div>

              <h3 className="text-xl font-bold text-foreground mb-2 relative z-10 group-hover:text-primary transition-colors">
                {tournament.name}
              </h3>
              
              <div className="flex items-center gap-3 text-sm text-text-muted mb-6 relative z-10">
                <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {new Date(tournament.startDate).toLocaleDateString()}</span>
                <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> {tournament.sport}</span>
              </div>

              <div className="mt-auto pt-4 border-t border-border/50 flex items-center justify-between relative z-10">
                <span className="text-sm font-semibold text-text-muted group-hover:text-foreground transition-colors">
                  Setup Matches
                </span>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>

    {/* ── DESKTOP VIEW ── */}
    <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Match Setup</h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {tournaments.length} {tournaments.length === 1 ? 'Tournament' : 'Tournaments'}
              </span>
            </div>
            <p className="text-sm text-text-muted mt-1">
              Select a tournament to assign courts, match schedules, and umpires.
            </p>
          </div>
          <button
            onClick={() => router.push(`/org/${orgId}/tournaments`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-border/80 text-sm font-semibold text-foreground hover:border-primary/40 transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-primary" />
            All Tournaments
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Total Tournaments</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{tournaments.length}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Published</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                {tournaments.filter((t) => t.status === 'PUBLISHED').length}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
          </div>
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Draft / Other</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                {tournaments.filter((t) => t.status !== 'PUBLISHED').length}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card border border-border/80 rounded-2xl py-20 flex items-center justify-center text-sm text-text-muted">
          Loading tournaments...
        </div>
      ) : tournaments.length === 0 ? (
        <div className="bg-card border border-border/80 rounded-2xl py-16 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-base font-semibold text-foreground">No Tournaments Found</p>
            <p className="text-sm text-text-muted mt-1">Create a tournament first to assign courts and umpires.</p>
          </div>
          <button
            onClick={() => router.push(`/org/${orgId}/tournaments`)}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 transition-all cursor-pointer"
          >
            Go to Tournaments
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {tournaments.map((tournament) => (
            <div
              key={tournament.tournamentUuid}
              onClick={() => router.push(`/org/${orgId}/match-setup/${tournament.tournamentUuid}`)}
              className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs hover:border-primary/40 cursor-pointer transition-all group flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-md ${
                      tournament.status === 'PUBLISHED'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : tournament.status === 'DRAFT'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'bg-surface text-text-muted'
                    }`}
                  >
                    {tournament.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {tournament.name}
                  </h3>
                  <div className="flex items-center gap-4 text-xs text-text-muted mt-2">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(tournament.startDate).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {tournament.sport}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3.5 border-t border-border/70 flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted group-hover:text-primary transition-colors">
                  Configure Matches
                </span>
                <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    </>
  );
}
