package com.athlon.identityservice.user.service;

import com.athlon.identityservice.user.dto.request.CreateSportsProfileRequest;
import com.athlon.identityservice.user.dto.request.CreateUserRequest;
import com.athlon.identityservice.user.dto.request.UpdateUserRequest;
import com.athlon.identityservice.user.dto.request.UserSearchRequest;
import com.athlon.identityservice.user.dto.response.UserResponse;
import com.athlon.identityservice.user.entity.User;
import com.athlon.identityservice.user.entity.UserProfile;
import com.athlon.identityservice.exception.DuplicateResourceException;
import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.user.repository.SportsProfileRepository;
import com.athlon.identityservice.user.repository.UserProfileRepository;
import com.athlon.identityservice.user.repository.UserRepository;
import com.athlon.identityservice.util.FileStorageUtil;
import com.athlon.identityservice.user.entity.SportsProfile;
import com.athlon.identityservice.user.dto.response.SportsProfileResponse;
import com.athlon.identityservice.security.entity.UserRole;
import com.athlon.identityservice.security.repository.RoleRepository;
import com.athlon.identityservice.security.repository.UserRoleRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.client.WebClient;

import java.io.File;
import java.util.HashMap;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final SportsProfileRepository sportsProfileRepository;
    private final FileStorageUtil fileStorageUtil;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final WebClient webClient;

    @Value("${service.internal.key:athlon-internal-secure-key-2026}")
    private String internalServiceKey;

    @Value("${athlo.gateway.url}")
    private String gatewayPath;

    @Value("${athlon.user.photo.upload.directory}")
    private String userPhotoUploadDir;

    public UserService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            SportsProfileRepository sportsProfileRepository,
            FileStorageUtil fileStorageUtil,
            UserRoleRepository userRoleRepository,
            RoleRepository roleRepository) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.sportsProfileRepository = sportsProfileRepository;
        this.fileStorageUtil = fileStorageUtil;
        this.userRoleRepository = userRoleRepository;
        this.roleRepository = roleRepository;
        this.webClient = WebClient.create();
    }

    public String getUserPhotoUploadDir() {
        return userPhotoUploadDir;
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request, Long currentUserId) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("User already exists with email: " + request.getEmail());
        }

        User user = new User(request.getEmail(), currentUserId);
        user = userRepository.save(user);

        UserProfile profile = new UserProfile(
                user.getUserId(),
                user.getUserUuid(),
                request.getFirstName(),
                request.getLastName(),
                request.getPhone(),
                currentUserId);
        userProfileRepository.save(profile);

        // Sync credential with AUTHSERVICE
        try {
            var credentialRequest = new HashMap<String, Object>();
            credentialRequest.put("userUuid", user.getUserUuid().toString());
            credentialRequest.put("email", request.getEmail());
            credentialRequest.put("phone", request.getPhone());
            credentialRequest.put("password", request.getPassword());

            webClient.post()
                    .uri(gatewayPath + "/api/auth/internal/credentials")
                    .header("X-Internal-Service-Key", internalServiceKey)
                    .bodyValue(credentialRequest)
                    .retrieve()
                    .bodyToMono(Void.class)
                    .block();
        } catch (Exception e) {
            throw new RuntimeException("Failed to register credentials with AUTHSERVICE", e);
        }

        return mapToResponse(user, profile, null);
    }

    @Transactional
    public UserResponse updateUser(UpdateUserRequest request, Long currentUserId) {
        User user = userRepository.findByUserUuid(request.getUuid())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with UUID: " + request.getUuid()));

        UserProfile profile = userProfileRepository.findByUserId(user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "UserProfile not found for User UUID: " + request.getUuid()));

        profile.setFirstName(request.getFirstName());
        if (request.getLastName() != null) {
            profile.setLastName(request.getLastName());
        }
        if (request.getEmail() != null) {
            String trimmedEmail = request.getEmail().trim();
            String normalizedEmail = trimmedEmail.isEmpty() ? null : trimmedEmail;
            if (normalizedEmail != null && !normalizedEmail.equalsIgnoreCase(user.getEmail())) {
                if (userRepository.existsByEmail(normalizedEmail)) {
                    throw new DuplicateResourceException("Email is already in use: " + normalizedEmail);
                }
                user.setEmail(normalizedEmail);
                user.setUpdatedBy(currentUserId);
                userRepository.save(user);
            } else if (normalizedEmail == null && user.getEmail() != null) {
                user.setEmail(null);
                user.setUpdatedBy(currentUserId);
                userRepository.save(user);
            }
        }
        if (request.getPhone() != null) {
            profile.setPhone(request.getPhone());
        }
        if (request.getCity() != null) {
            profile.setCity(request.getCity());
        }
        if (request.getDistrict() != null) {
            profile.setDistrict(request.getDistrict());
        }
        if (request.getState() != null) {
            profile.setState(request.getState());
        }
        if (request.getDob() != null) {
            profile.setDob(request.getDob());
        }
        if (request.getGender() != null) {
            profile.setGender(request.getGender().isBlank() ? null : request.getGender().trim().toUpperCase());
        }
        if (request.getPhoto() != null) {
            profile.setPhoto(request.getPhoto());
        }
        profile.setUpdatedBy(currentUserId);

        userProfileRepository.save(profile);

        var sportsProfiles = sportsProfileRepository.findByUserId(user.getUserId());
        return mapToResponse(user, profile, sportsProfiles);
    }

    @Transactional
    public UserResponse updateUserWithPhoto(
            UUID userUuid,
            String firstName,
            String lastName,
            String phone,
            String city,
            String district,
            String state,
            MultipartFile photoFile,
            Long currentUserId) {
        User user = userRepository.findByUserUuid(userUuid)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with UUID: " + userUuid));

        UserProfile profile = userProfileRepository.findByUserId(user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("UserProfile not found for User UUID: " + userUuid));

        if (firstName != null && !firstName.trim().isEmpty()) {
            profile.setFirstName(firstName.trim());
        }
        if (lastName != null) {
            profile.setLastName(lastName.trim());
        }
        if (phone != null) {
            profile.setPhone(phone.trim());
        }
        if (city != null) {
            profile.setCity(city.trim());
        }
        if (district != null) {
            profile.setDistrict(district.trim());
        }
        if (state != null) {
            profile.setState(state.trim());
        }

        if (photoFile != null && !photoFile.isEmpty()) {
            try {
                String savedPhoto = fileStorageUtil.saveFile(photoFile, userPhotoUploadDir, "photos");
                profile.setPhoto(savedPhoto);
            } catch (Exception e) {
                throw new RuntimeException("Failed to save user profile photo", e);
            }
        }

        profile.setUpdatedBy(currentUserId);
        userProfileRepository.save(profile);

        var sportsProfiles = sportsProfileRepository.findByUserId(user.getUserId());
        return mapToResponse(user, profile, sportsProfiles);
    }

    @Transactional
    public UserResponse updateUserPhoto(UUID userUuid, MultipartFile photoFile, Long currentUserId) {
        return updateUserWithPhoto(userUuid, null, null, null, null, null, null, photoFile, currentUserId);
    }

    @Transactional
    public void deleteUser(UUID uuid, Long currentUserId) {
        User user = userRepository.findByUserUuid(uuid)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with UUID: " + uuid));

        user.setIsActive(0);
        user.setUpdatedBy(currentUserId);
        userRepository.save(user);

        userProfileRepository.findByUserId(user.getUserId()).ifPresent(profile -> {
            profile.setIsActive(0);
            profile.setUpdatedBy(currentUserId);
            userProfileRepository.save(profile);
        });
    }

    @Transactional(readOnly = true)
    public UserResponse getUserByUuid(UUID uuid) {
        User user = userRepository.findByUserUuid(uuid)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with UUID: " + uuid));

        UserProfile profile = userProfileRepository.findByUserId(user.getUserId()).orElse(null);
        var sportsProfiles = sportsProfileRepository.findByUserId(user.getUserId());

        return mapToResponse(user, profile, sportsProfiles);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserByPhone(String phone) {
        if (phone == null || phone.trim().isEmpty()) {
            return null;
        }
        String cleaned = phone.replaceAll("[^0-9]", "");
        if (cleaned.isEmpty()) {
            return null;
        }

        UserProfile profile = userProfileRepository.findAll().stream()
                .filter(p -> {
                    if (p.getPhone() == null)
                        return false;
                    String pClean = p.getPhone().replaceAll("[^0-9]", "");
                    if (cleaned.length() >= 10 && pClean.length() >= 10) {
                        return pClean.endsWith(cleaned.substring(cleaned.length() - 10))
                                || cleaned.endsWith(pClean.substring(pClean.length() - 10));
                    }
                    return pClean.equals(cleaned);
                })
                .findFirst()
                .orElse(null);

        if (profile == null) {
            return null;
        }

        User user = userRepository.findById(profile.getUserId()).orElse(null);
        if (user == null) {
            return null;
        }
        var sportsProfiles = sportsProfileRepository.findByUserId(user.getUserId());
        return mapToResponse(user, profile, sportsProfiles);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> searchUsers(UserSearchRequest request) {
        // Simplified search for demonstration. A full implementation might use
        // CriteriaBuilder or QueryDSL
        List<User> users = userRepository.findAll();

        return users.stream().map(user -> {
            UserProfile profile = userProfileRepository.findByUserId(user.getUserId()).orElse(null);
            var sportsProfiles = sportsProfileRepository.findByUserId(user.getUserId());
            return mapToResponse(user, profile, sportsProfiles);
        }).collect(Collectors.toList());
    }

    private UserResponse mapToResponse(User user, UserProfile profile, List<SportsProfile> sportsProfiles) {
        UserResponse response = new UserResponse();
        response.setUuid(user.getUserUuid());
        response.setEmail(user.getEmail());
        response.setIsActive(1);

        if (profile != null) {
            response.setFirstName(profile.getFirstName());
            response.setLastName(profile.getLastName());
            response.setPhone(profile.getPhone());
            response.setPhoto(profile.getPhoto());
            response.setCity(profile.getCity());
            response.setDistrict(profile.getDistrict());
            response.setState(profile.getState());
            response.setDob(profile.getDob());
            response.setGender(profile.getGender());
        }

        if (userRoleRepository != null && user.getUserId() != null) {
            List<String> roleNames = null;
            try {
                roleNames = userRoleRepository.findActiveRoleNamesByUserId(user.getUserId());
            } catch (Exception e) {
                // Fallback in case of database or query issues
            }
            if (roleNames == null) {
                roleNames = new java.util.ArrayList<>();
            }
            response.setRoles(roleNames);
            if (!roleNames.isEmpty()) {
                if (roleNames.contains("PLATFORM_SUPER_ADMIN")) {
                    response.setPrimaryRole("PLATFORM_SUPER_ADMIN");
                } else if (roleNames.contains("PLATFORM_ADMIN")) {
                    response.setPrimaryRole("PLATFORM_ADMIN");
                } else {
                    response.setPrimaryRole(roleNames.get(0));
                }
            } else {
                response.setPrimaryRole("USER");
            }
        }

        if (sportsProfiles != null) {
            List<SportsProfileResponse> sportsProfileResponses = sportsProfiles.stream().map(sp -> {
                SportsProfileResponse spr = new SportsProfileResponse();
                spr.setUuid(sp.getSportsProfileUuid());
                spr.setSportName(sp.getSportName());
                spr.setCategory(sp.getCategory());
                spr.setCurrentRanking(sp.getCurrentRanking());
                spr.setEloRating(sp.getEloRating() != null ? sp.getEloRating() : 0);
                spr.setHighestElo(sp.getHighestElo() != null ? sp.getHighestElo() : 0);
                spr.setTotalMatches(sp.getTotalMatches() != null ? sp.getTotalMatches() : 0);
                spr.setMatchesWon(sp.getMatchesWon() != null ? sp.getMatchesWon() : 0);
                spr.setMatchesLost(sp.getMatchesLost() != null ? sp.getMatchesLost() : 0);
                spr.setWinRate(sp.getWinRate() != null ? sp.getWinRate() : 0.0);
                spr.setCurrentStreak(sp.getCurrentStreak() != null ? sp.getCurrentStreak() : 0);

                if (sp.getTotalMatches() != null && sp.getTotalMatches() > 0) {
                    try {
                        long higherPlayers = sportsProfileRepository.countHigherRankedPlayers(
                                sp.getSportName(),
                                sp.getEloRating() != null ? sp.getEloRating() : 0,
                                sp.getMatchesWon() != null ? sp.getMatchesWon() : 0);
                        spr.setGlobalRank((int) (higherPlayers + 1));
                    } catch (Exception e) {
                        spr.setGlobalRank(null);
                    }
                } else {
                    spr.setGlobalRank(null);
                }

                spr.setVerificationStatus(sp.getVerificationStatus());
                spr.setCareerHighlights(sp.getCareerHighlights());
                spr.setActive(sp.isActive());
                return spr;
            }).collect(Collectors.toList());
            response.setSportsProfiles(sportsProfileResponses);
        }
        return response;
    }

    @Transactional(readOnly = true)
    public SportsProfileResponse getUserStats(UUID userUuid, String sportName) {
        String sport = (sportName != null && !sportName.trim().isEmpty()) ? sportName.trim() : "Badminton";
        SportsProfile sp = sportsProfileRepository.findByUserUuidAndSportName(userUuid, sport)
                .orElseGet(() -> {
                    List<SportsProfile> profiles = sportsProfileRepository.findByUserUuid(userUuid);
                    return profiles.isEmpty() ? null : profiles.get(0);
                });

        if (sp == null) {
            SportsProfileResponse defaultSpr = new SportsProfileResponse();
            defaultSpr.setSportName(sport);
            defaultSpr.setEloRating(0);
            defaultSpr.setHighestElo(0);
            defaultSpr.setTotalMatches(0);
            defaultSpr.setMatchesWon(0);
            defaultSpr.setMatchesLost(0);
            defaultSpr.setWinRate(0.0);
            defaultSpr.setCurrentStreak(0);
            defaultSpr.setGlobalRank(null);
            return defaultSpr;
        }

        SportsProfileResponse spr = new SportsProfileResponse();
        spr.setUuid(sp.getSportsProfileUuid());
        spr.setSportName(sp.getSportName());
        spr.setCategory(sp.getCategory());
        spr.setCurrentRanking(sp.getCurrentRanking());
        spr.setEloRating(sp.getEloRating() != null ? sp.getEloRating() : 0);
        spr.setHighestElo(sp.getHighestElo() != null ? sp.getHighestElo() : 0);
        spr.setTotalMatches(sp.getTotalMatches() != null ? sp.getTotalMatches() : 0);
        spr.setMatchesWon(sp.getMatchesWon() != null ? sp.getMatchesWon() : 0);
        spr.setMatchesLost(sp.getMatchesLost() != null ? sp.getMatchesLost() : 0);
        spr.setWinRate(sp.getWinRate() != null ? sp.getWinRate() : 0.0);
        spr.setCurrentStreak(sp.getCurrentStreak() != null ? sp.getCurrentStreak() : 0);

        if (sp.getTotalMatches() != null && sp.getTotalMatches() > 0) {
            try {
                long higherPlayers = sportsProfileRepository.countHigherRankedPlayers(
                        sp.getSportName(),
                        sp.getEloRating() != null ? sp.getEloRating() : 0,
                        sp.getMatchesWon() != null ? sp.getMatchesWon() : 0);
                spr.setGlobalRank((int) (higherPlayers + 1));
            } catch (Exception e) {
                spr.setGlobalRank(null);
            }
        } else {
            spr.setGlobalRank(null);
        }

        spr.setVerificationStatus(sp.getVerificationStatus());
        spr.setCareerHighlights(sp.getCareerHighlights());
        spr.setActive(sp.isActive());
        return spr;
    }

    @Transactional
    public SportsProfileResponse createSportsProfile(CreateSportsProfileRequest request) {
        User user = userRepository.findByUserUuid(request.getUserUuid())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with UUID: " + request.getUserUuid()));

        if (sportsProfileRepository.findByUserUuidAndSportName(request.getUserUuid(), request.getSportName())
                .isPresent()) {
            throw new DuplicateResourceException(
                    "Sports Profile already exists for this sport: " + request.getSportName());
        }

        SportsProfile profile = new SportsProfile(user.getUserId(), user.getUserUuid(), request.getSportName(),
                request.getCategory());
        profile.setCurrentRanking(request.getCurrentRanking());
        profile.setCareerHighlights(request.getCareerHighlights());
        profile.setEloRating(0);
        profile.setHighestElo(0);
        profile.setTotalMatches(0);
        profile.setMatchesWon(0);
        profile.setMatchesLost(0);
        profile.setWinRate(0.0);
        profile.setCurrentStreak(0);

        profile = sportsProfileRepository.save(profile);

        SportsProfileResponse response = new SportsProfileResponse();
        response.setUuid(profile.getSportsProfileUuid());
        response.setSportName(profile.getSportName());
        response.setCategory(profile.getCategory());
        response.setCurrentRanking(profile.getCurrentRanking());
        response.setEloRating(profile.getEloRating());
        response.setHighestElo(profile.getHighestElo());
        response.setTotalMatches(profile.getTotalMatches());
        response.setMatchesWon(profile.getMatchesWon());
        response.setMatchesLost(profile.getMatchesLost());
        response.setWinRate(profile.getWinRate());
        response.setCurrentStreak(profile.getCurrentStreak());
        response.setGlobalRank(null);
        response.setVerificationStatus(profile.getVerificationStatus());
        response.setCareerHighlights(profile.getCareerHighlights());
        response.setActive(profile.isActive());

        return response;
    }

    @Transactional
    public void recordMatchResult(com.athlon.identityservice.user.dto.request.RecordMatchResultRequest request) {
        String sport = request.getSportName() != null ? request.getSportName() : "Badminton";

        SportsProfile winnerProfile = sportsProfileRepository
                .findByUserUuidAndSportName(request.getWinnerUserUuid(), sport)
                .orElseGet(() -> {
                    var userOpt = userRepository.findByUserUuid(request.getWinnerUserUuid());
                    if (userOpt.isEmpty())
                        return null;
                    SportsProfile sp = new SportsProfile(userOpt.get().getUserId(), request.getWinnerUserUuid(), sport,
                            "Open");
                    return sportsProfileRepository.save(sp);
                });

        SportsProfile loserProfile = sportsProfileRepository
                .findByUserUuidAndSportName(request.getLoserUserUuid(), sport)
                .orElseGet(() -> {
                    var userOpt = userRepository.findByUserUuid(request.getLoserUserUuid());
                    if (userOpt.isEmpty())
                        return null;
                    SportsProfile sp = new SportsProfile(userOpt.get().getUserId(), request.getLoserUserUuid(), sport,
                            "Open");
                    return sportsProfileRepository.save(sp);
                });

        if (winnerProfile == null || loserProfile == null) {
            return;
        }

        int rWinner = winnerProfile.getEloRating() != null ? winnerProfile.getEloRating() : 1200;
        int rLoser = loserProfile.getEloRating() != null ? loserProfile.getEloRating() : 1200;

        // Calculate expected probability for winner
        double expectedWinner = 1.0 / (1.0 + Math.pow(10.0, (rLoser - rWinner) / 400.0));

        // Standard K-factor = 32
        int delta = (int) Math.round(32 * (1.0 - expectedWinner));
        delta = Math.max(1, delta); // Minimum 1 point change

        // Update Winner
        winnerProfile.setEloRating(rWinner + delta);
        winnerProfile
                .setTotalMatches((winnerProfile.getTotalMatches() != null ? winnerProfile.getTotalMatches() : 0) + 1);
        winnerProfile.setMatchesWon((winnerProfile.getMatchesWon() != null ? winnerProfile.getMatchesWon() : 0) + 1);
        int currentWinStreak = winnerProfile.getCurrentStreak() != null && winnerProfile.getCurrentStreak() > 0
                ? winnerProfile.getCurrentStreak() + 1
                : 1;
        winnerProfile.setCurrentStreak(currentWinStreak);
        double winWinRate = ((double) winnerProfile.getMatchesWon() / winnerProfile.getTotalMatches()) * 100.0;
        winnerProfile.setWinRate(Math.round(winWinRate * 10.0) / 10.0);
        sportsProfileRepository.save(winnerProfile);

        // Update Loser
        loserProfile.setEloRating(Math.max(100, rLoser - delta));
        loserProfile.setTotalMatches((loserProfile.getTotalMatches() != null ? loserProfile.getTotalMatches() : 0) + 1);
        loserProfile.setMatchesLost((loserProfile.getMatchesLost() != null ? loserProfile.getMatchesLost() : 0) + 1);
        int currentLossStreak = loserProfile.getCurrentStreak() != null && loserProfile.getCurrentStreak() < 0
                ? loserProfile.getCurrentStreak() - 1
                : -1;
        loserProfile.setCurrentStreak(currentLossStreak);
        double lossWinRate = ((double) loserProfile.getMatchesWon() / loserProfile.getTotalMatches()) * 100.0;
        loserProfile.setWinRate(Math.round(lossWinRate * 10.0) / 10.0);
        sportsProfileRepository.save(loserProfile);
    }
}
