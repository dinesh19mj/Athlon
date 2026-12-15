package com.athlon.tournamentservice.score.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.athlon.tournamentservice.score.entity.Score;
import com.athlon.tournamentservice.score.entity.ScoreEvent;
import com.athlon.tournamentservice.score.repository.ScoreEventRepository;
import com.athlon.tournamentservice.score.repository.ScoreRepository;
import com.athlon.tournamentservice.sport.SportEngine;
import com.athlon.tournamentservice.sport.common.ScoringStrategy;
import com.athlon.tournamentservice.match.repository.MatchRepository;
import com.athlon.tournamentservice.match.entity.Match;
import com.athlon.tournamentservice.teamevent.repository.TeamEventCategoryMatchRepository;
import com.athlon.tournamentservice.teamevent.entity.TeamEventCategoryMatch;
import java.util.UUID;

@Service
public class ScoreService {

    private final ScoreRepository scoreRepository;
    private final ScoreEventRepository scoreEventRepository;
    private final SportEngine sportEngine;
    private final MatchRepository matchRepository;
    private final TeamEventCategoryMatchRepository teamEventCategoryMatchRepository;
    private final java.util.concurrent.ConcurrentHashMap<UUID, Object> matchLocks = new java.util.concurrent.ConcurrentHashMap<>();

    public ScoreService(ScoreRepository scoreRepository, ScoreEventRepository scoreEventRepository, SportEngine sportEngine, MatchRepository matchRepository, TeamEventCategoryMatchRepository teamEventCategoryMatchRepository) {
        this.scoreRepository = scoreRepository;
        this.scoreEventRepository = scoreEventRepository;
        this.sportEngine = sportEngine;
        this.matchRepository = matchRepository;
        this.teamEventCategoryMatchRepository = teamEventCategoryMatchRepository;
    }

    private Long getMatchIdFromUuid(String matchUuid) {
        try {
            UUID uuid = parseUuid(matchUuid);
            return matchRepository.findByMatchUuid(uuid)
                    .map(Match::getMatchId)
                    .orElseGet(() -> teamEventCategoryMatchRepository.findByUuid(uuid)
                            .map(TeamEventCategoryMatch::getId)
                            .orElse(0L));
        } catch (Exception e) {
            return 0L;
        }
    }

    private UUID parseUuid(String matchUuid) {
        try {
            return UUID.fromString(matchUuid);
        } catch (Exception e) {
            return UUID.nameUUIDFromBytes(matchUuid.getBytes());
        }
    }

    private Score findLatestActiveScore(UUID uuid, Long matchId, boolean deactivateDuplicates) {
        List<Score> byUuid = scoreRepository.findAllByMatchUuidAndIsActiveTrueOrderByScoreIdDesc(uuid);
        List<Score> candidates = !byUuid.isEmpty()
                ? byUuid
                : (matchId != null && matchId > 0
                        ? scoreRepository.findAllByMatchIdAndIsActiveTrueOrderByScoreIdDesc(matchId)
                        : java.util.Collections.emptyList());

        if (candidates.isEmpty()) {
            return null;
        }

        Score primary = candidates.get(0);
        if (deactivateDuplicates && candidates.size() > 1) {
            for (int i = 1; i < candidates.size(); i++) {
                Score dup = candidates.get(i);
                dup.setActive(false);
                scoreRepository.save(dup);
            }
        }
        return primary;
    }

    @Transactional
    public Score recordScoreEvent(String matchUuid, ScoreEvent event, String sportType) {
        Long matchId = getMatchIdFromUuid(matchUuid);
        UUID uuid = parseUuid(matchUuid);

        Object lock = matchLocks.computeIfAbsent(uuid, k -> new Object());
        synchronized (lock) {
            Score score = findLatestActiveScore(uuid, matchId, true);
            if (score == null) {
                Score newScore = new Score();
                newScore.setMatchId(matchId != null ? matchId : 0L);
                newScore.setMatchUuid(uuid);
                score = scoreRepository.save(newScore);
            }

            event.setScoreId(score.getScoreId());
            event.setScoreUuid(score.getScoreUuid());
            scoreEventRepository.save(event);

            return score;
        }
    }

    public Score getScoreState(String matchUuid) {
        UUID uuid = parseUuid(matchUuid);
        Long matchId = getMatchIdFromUuid(matchUuid);
        return findLatestActiveScore(uuid, matchId, false);
    }

    @Transactional
    public Score syncScoreState(String matchUuid, com.fasterxml.jackson.databind.JsonNode state) {
        Long matchId = getMatchIdFromUuid(matchUuid);
        UUID uuid = parseUuid(matchUuid);

        Object lock = matchLocks.computeIfAbsent(uuid, k -> new Object());
        synchronized (lock) {
            Score score = findLatestActiveScore(uuid, matchId, true);
            if (score == null) {
                score = new Score();
                score.setMatchId(matchId != null ? matchId : 0L);
                score.setMatchUuid(uuid);
            }

            if (score.getMatchUuid() == null) {
                score.setMatchUuid(uuid);
            }
            if (matchId != null && matchId > 0 && (score.getMatchId() == null || score.getMatchId() == 0L)) {
                score.setMatchId(matchId);
            }

            score.setScoreMeta(state);

            if (state != null) {
                if (state.has("teamAScore") && !state.get("teamAScore").isNull()) {
                    score.setTeamAScore(state.get("teamAScore").asText());
                }
                if (state.has("teamBScore") && !state.get("teamBScore").isNull()) {
                    score.setTeamBScore(state.get("teamBScore").asText());
                }
                if (state.has("isFinal") && state.get("isFinal").asBoolean()) {
                    score.setFinal(true);
                    if (uuid != null) {
                        matchRepository.findByMatchUuid(uuid).ifPresent(m -> {
                            String matchWinner = state.has("matchWinner") && !state.get("matchWinner").isNull() ? state.get("matchWinner").asText() : null;
                            Long winnerRegId = "A".equalsIgnoreCase(matchWinner) ? m.getTeamARegistrationId() : ("B".equalsIgnoreCase(matchWinner) ? m.getTeamBRegistrationId() : null);
                            UUID winnerRegUuid = "A".equalsIgnoreCase(matchWinner) ? m.getTeamARegistrationUuid() : ("B".equalsIgnoreCase(matchWinner) ? m.getTeamBRegistrationUuid() : null);

                            m.setStatus("COMPLETED");
                            if (winnerRegId != null) m.setWinnerRegistrationId(winnerRegId);
                            if (winnerRegUuid != null) m.setWinnerRegistrationUuid(winnerRegUuid);
                            matchRepository.save(m);

                            if (m.getNextMatchUuid() != null && m.getWinnerRegistrationId() != null) {
                                advanceWinnerToNextMatch(m);
                            }
                        });
                    }
                }
            }

            return scoreRepository.save(score);
        }
    }

    private void advanceWinnerToNextMatch(Match completedMatch) {
        UUID nextMatchUuid = completedMatch.getNextMatchUuid();
        if (nextMatchUuid == null) return;

        matchRepository.findByMatchUuid(nextMatchUuid).ifPresent(nextMatch -> {
            Long winnerId = completedMatch.getWinnerRegistrationId();
            UUID winnerUuid = completedMatch.getWinnerRegistrationUuid();

            List<Match> feeders = matchRepository.findByNextMatchUuid(nextMatchUuid);
            feeders.sort((a, b) -> a.getMatchId().compareTo(b.getMatchId()));

            if (feeders.size() >= 2) {
                if (feeders.get(0).getMatchUuid().equals(completedMatch.getMatchUuid())) {
                    nextMatch.setTeamARegistrationId(winnerId);
                    nextMatch.setTeamARegistrationUuid(winnerUuid);
                } else {
                    nextMatch.setTeamBRegistrationId(winnerId);
                    nextMatch.setTeamBRegistrationUuid(winnerUuid);
                }
            } else {
                if (nextMatch.getTeamARegistrationId() == null || nextMatch.getTeamARegistrationId().equals(winnerId)) {
                    nextMatch.setTeamARegistrationId(winnerId);
                    nextMatch.setTeamARegistrationUuid(winnerUuid);
                } else {
                    nextMatch.setTeamBRegistrationId(winnerId);
                    nextMatch.setTeamBRegistrationUuid(winnerUuid);
                }
            }
            matchRepository.save(nextMatch);
        });
    }

    private List<Score> deduplicateByMatch(List<Score> scores) {
        java.util.Map<String, Score> latestByKey = new java.util.LinkedHashMap<>();
        for (Score s : scores) {
            String key = s.getMatchUuid() != null
                    ? s.getMatchUuid().toString()
                    : (s.getMatchId() != null && s.getMatchId() > 0 ? "id-" + s.getMatchId() : "score-" + s.getScoreId());
            Score existing = latestByKey.get(key);
            if (existing == null || (s.getScoreId() != null && existing.getScoreId() != null && s.getScoreId() > existing.getScoreId())) {
                latestByKey.put(key, s);
            }
        }
        return new java.util.ArrayList<>(latestByKey.values());
    }

    public List<Score> getLiveScores() {
        return deduplicateByMatch(scoreRepository.findByIsFinalFalseAndIsActiveTrue());
    }

    public List<Score> getAllScores() {
        return deduplicateByMatch(scoreRepository.findByIsActiveTrue());
    }
}

