package com.athlon.identityservice.venue.service;

import com.athlon.identityservice.venue.dto.VenueCreateRequest;
import com.athlon.identityservice.venue.dto.VenueDto;
import com.athlon.identityservice.venue.entity.Venue;
import com.athlon.identityservice.venue.entity.VenueAmenity;
import com.athlon.identityservice.venue.entity.VenueImage;
import com.athlon.identityservice.venue.entity.VenueOperatingHour;
import com.athlon.identityservice.venue.enums.VenueStatus;
import com.athlon.identityservice.venue.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class VenueService {

    private final VenueRepository venueRepository;
    private final VenueOperatingHourRepository operatingHourRepository;
    private final VenueAmenityRepository amenityRepository;
    private final VenueImageRepository imageRepository;
    private final VenueFacilityRepository facilityRepository;
    private final FacilityAvailabilityRuleRepository availabilityRuleRepository;
    private final com.athlon.identityservice.organization.repository.OrganizationRepository organizationRepository;
    private final com.athlon.identityservice.organization.repository.OrganizationProfileRepository organizationProfileRepository;
    private final com.athlon.identityservice.subscription.service.SubscriptionEntitlementService entitlementService;

    public VenueService(
            VenueRepository venueRepository,
            VenueOperatingHourRepository operatingHourRepository,
            VenueAmenityRepository amenityRepository,
            VenueImageRepository imageRepository,
            VenueFacilityRepository facilityRepository,
            FacilityAvailabilityRuleRepository availabilityRuleRepository,
            com.athlon.identityservice.organization.repository.OrganizationRepository organizationRepository,
            com.athlon.identityservice.organization.repository.OrganizationProfileRepository organizationProfileRepository,
            com.athlon.identityservice.subscription.service.SubscriptionEntitlementService entitlementService) {
        this.venueRepository = venueRepository;
        this.operatingHourRepository = operatingHourRepository;
        this.amenityRepository = amenityRepository;
        this.imageRepository = imageRepository;
        this.facilityRepository = facilityRepository;
        this.availabilityRuleRepository = availabilityRuleRepository;
        this.organizationRepository = organizationRepository;
        this.organizationProfileRepository = organizationProfileRepository;
        this.entitlementService = entitlementService;
    }

    @Transactional
    public VenueDto createVenue(VenueCreateRequest request, Long performedByUserId) {
        if (request.getOrganizationUuid() != null) {
            List<Venue> existingVenues = venueRepository.findByOrganizationUuid(request.getOrganizationUuid());
            if (!existingVenues.isEmpty()) {
                entitlementService.assertFeature(
                        request.getOrganizationUuid(),
                        com.athlon.identityservice.subscription.enums.VenueFeatureCode.VENUE_MULTI_BRANCH);
            }
            entitlementService.assertQuota(request.getOrganizationUuid(), "MAX_VENUES", 1);
        }

        Venue venue = new Venue();
        venue.setVenueUuid(UUID.randomUUID());
        venue.setOrganizationId(request.getOrganizationId());
        venue.setOrganizationUuid(request.getOrganizationUuid());
        venue.setName(request.getName());
        venue.setDescription(request.getDescription());
        venue.setVenueType(request.getVenueType());
        venue.setAddressLine1(request.getAddressLine1());
        venue.setAddressLine2(request.getAddressLine2());
        venue.setCity(request.getCity());
        venue.setDistrict(request.getDistrict());
        venue.setState(request.getState());
        venue.setCountry(request.getCountry());
        venue.setPostalCode(request.getPostalCode());
        venue.setLatitude(request.getLatitude());
        venue.setLongitude(request.getLongitude());
        venue.setContactNumber(request.getContactNumber());
        venue.setEmail(request.getEmail());
        venue.setBookingEnabled(request.getBookingEnabled() != null ? request.getBookingEnabled() : false);
        venue.setStatus(request.getStatus() != null ? request.getStatus() : VenueStatus.DRAFT);
        venue.setRulesAndRegulations(request.getRulesAndRegulations());
        venue.setCancellationPolicy(request.getCancellationPolicy());
        venue.setCreatedBy(performedByUserId);

        Venue saved = venueRepository.save(venue);

        // Save Operating Hours
        if (request.getOperatingHours() != null) {
            for (VenueCreateRequest.OperatingHourInput h : request.getOperatingHours()) {
                DayOfWeek dow = parseDayOfWeek(h.getDayOfWeek());
                VenueOperatingHour hour = new VenueOperatingHour(
                        saved.getVenueId(), dow, h.getOpeningTime(), h.getClosingTime(), h.getIsClosed());
                operatingHourRepository.save(hour);
            }
        }

        // Save Amenities
        if (request.getAmenities() != null) {
            for (VenueCreateRequest.AmenityInput a : request.getAmenities()) {
                VenueAmenity amenity = new VenueAmenity(
                        saved.getVenueId(), a.getAmenityName(), a.getIconName(), a.getDescription());
                amenityRepository.save(amenity);
            }
        }

        // Save Images
        if (request.getImages() != null) {
            for (VenueCreateRequest.ImageInput img : request.getImages()) {
                VenueImage image = new VenueImage(
                        saved.getVenueId(), img.getImageUrl(), img.getCaption(), img.getDisplayOrder(),
                        img.getIsCover());
                imageRepository.save(image);
            }
        }

        return getVenueByUuid(saved.getVenueUuid());
    }

    @Transactional
    public VenueDto updateVenue(UUID venueUuid, VenueCreateRequest request, Long performedByUserId) {
        Venue venue = venueRepository.findByVenueUuid(venueUuid)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found with UUID: " + venueUuid));

        venue.setName(request.getName());
        venue.setDescription(request.getDescription());
        venue.setVenueType(request.getVenueType());
        venue.setAddressLine1(request.getAddressLine1());
        venue.setAddressLine2(request.getAddressLine2());
        venue.setCity(request.getCity());
        venue.setDistrict(request.getDistrict());
        venue.setState(request.getState());
        venue.setCountry(request.getCountry());
        venue.setPostalCode(request.getPostalCode());
        venue.setLatitude(request.getLatitude());
        venue.setLongitude(request.getLongitude());
        venue.setContactNumber(request.getContactNumber());
        venue.setEmail(request.getEmail());
        if (request.getBookingEnabled() != null)
            venue.setBookingEnabled(request.getBookingEnabled());
        if (request.getStatus() != null)
            venue.setStatus(request.getStatus());
        venue.setRulesAndRegulations(request.getRulesAndRegulations());
        venue.setCancellationPolicy(request.getCancellationPolicy());
        venue.setUpdatedBy(performedByUserId);

        venueRepository.save(venue);

        // Update Operating Hours if provided
        if (request.getOperatingHours() != null) {
            operatingHourRepository.deleteByVenueId(venue.getVenueId());
            for (VenueCreateRequest.OperatingHourInput h : request.getOperatingHours()) {
                DayOfWeek dow = parseDayOfWeek(h.getDayOfWeek());
                operatingHourRepository.save(new VenueOperatingHour(
                        venue.getVenueId(), dow, h.getOpeningTime(), h.getClosingTime(), h.getIsClosed()));
            }
        }

        // Update Amenities if provided
        if (request.getAmenities() != null) {
            amenityRepository.deleteByVenueId(venue.getVenueId());
            for (VenueCreateRequest.AmenityInput a : request.getAmenities()) {
                amenityRepository.save(new VenueAmenity(
                        venue.getVenueId(), a.getAmenityName(), a.getIconName(), a.getDescription()));
            }
        }

        // Update Images if provided
        if (request.getImages() != null) {
            imageRepository.deleteByVenueId(venue.getVenueId());
            for (VenueCreateRequest.ImageInput img : request.getImages()) {
                imageRepository.save(new VenueImage(
                        venue.getVenueId(), img.getImageUrl(), img.getCaption(), img.getDisplayOrder(),
                        img.getIsCover()));
            }
        }

        return getVenueByUuid(venue.getVenueUuid());
    }

    @Transactional(readOnly = true)
    public VenueDto getVenueByUuid(UUID venueUuid) {
        Venue venue = venueRepository.findByVenueUuid(venueUuid)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found with UUID: " + venueUuid));
        return mapToDto(venue);
    }

    @Transactional(readOnly = true)
    public VenueDto getVenueById(Long venueId) {
        Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found with ID: " + venueId));
        return mapToDto(venue);
    }

    @Transactional
    public List<VenueDto> getVenuesByOrganization(UUID orgUuid) {
        List<Venue> venues = venueRepository.findByOrganizationUuid(orgUuid);
        if (venues.isEmpty()) {
            organizationRepository.findByOrganizationUuid(orgUuid).ifPresent(org -> {
                Venue autoVenue = new Venue();
                UUID newUuid = UUID.randomUUID();
                autoVenue.setVenueUuid(newUuid);
                autoVenue.setOrganizationId(org.getOrganizationId());
                autoVenue.setOrganizationUuid(org.getOrganizationUuid());
                autoVenue.setName(
                        org.getName() != null && !org.getName().trim().isEmpty() ? org.getName() : "Main Arena");
                autoVenue
                        .setDescription(org.getDescription() != null ? org.getDescription() : "Sports Complex & Venue");
                autoVenue.setVenueType(com.athlon.identityservice.venue.enums.VenueType.MIXED);
                autoVenue.setBookingEnabled(false);
                autoVenue.setStatus(VenueStatus.DRAFT);
                autoVenue.setCreatedBy(org.getCreatedBy());
                venueRepository.save(autoVenue);
            });
            venues = venueRepository.findByOrganizationUuid(orgUuid);
        }
        return venues.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional
    public java.util.Map<String, Object> getPublishReadiness(UUID orgUuid) {
        List<Venue> venues = venueRepository.findByOrganizationUuid(orgUuid);
        if (venues.isEmpty()) {
            getVenuesByOrganization(orgUuid);
            venues = venueRepository.findByOrganizationUuid(orgUuid);
        }
        Venue venue = venues.isEmpty() ? null : venues.get(0);

        com.athlon.identityservice.organization.entity.Organization org = organizationRepository
                .findByOrganizationUuid(orgUuid)
                .orElse(null);
        com.athlon.identityservice.organization.entity.OrganizationProfile profile = organizationProfileRepository
                .findByOrganizationUuid(orgUuid)
                .orElse(null);

        List<String> missingProfileFields = new java.util.ArrayList<>();
        String orgName = org != null ? org.getName() : (venue != null ? venue.getName() : null);
        if (orgName == null || orgName.trim().isEmpty()) missingProfileFields.add("Venue Name");
        if (profile == null || profile.getAddress() == null || profile.getAddress().trim().isEmpty())
            missingProfileFields.add("Street Address");
        if (profile == null || profile.getState() == null || profile.getState().trim().isEmpty())
            missingProfileFields.add("State");
        if (profile == null || profile.getDistrict() == null || profile.getDistrict().trim().isEmpty())
            missingProfileFields.add("District");
        if (profile == null || profile.getCity() == null || profile.getCity().trim().isEmpty())
            missingProfileFields.add("City / Town");
        if (profile == null || profile.getContactPhone() == null || profile.getContactPhone().replaceAll("\\D", "").length() < 10)
            missingProfileFields.add("Contact Phone");
        if (profile == null || profile.getSportsOffered() == null || profile.getSportsOffered().trim().isEmpty())
            missingProfileFields.add("Sport Selection");

        boolean profileComplete = missingProfileFields.isEmpty();

        List<com.athlon.identityservice.venue.entity.VenueFacility> activeFacilities = venue != null
                ? facilityRepository.findByVenueIdAndStatus(venue.getVenueId(),
                        com.athlon.identityservice.venue.enums.FacilityStatus.ACTIVE)
                : java.util.Collections.emptyList();
        boolean hasFacilities = !activeFacilities.isEmpty();

        int openDaysCount = 0;
        boolean hasFacilitySlotRules = false;
        if (venue != null) {
            List<VenueOperatingHour> hours = operatingHourRepository.findByVenueId(venue.getVenueId());
            openDaysCount = (int) hours.stream()
                    .filter(h -> !Boolean.TRUE.equals(h.getIsClosed())
                            && h.getOpeningTime() != null
                            && h.getClosingTime() != null
                            && h.getOpeningTime().isBefore(h.getClosingTime()))
                    .count();
            for (com.athlon.identityservice.venue.entity.VenueFacility f : activeFacilities) {
                boolean anyActiveRule = availabilityRuleRepository.findByFacilityId(f.getFacilityId()).stream()
                        .anyMatch(r -> Boolean.TRUE.equals(r.getIsActive())
                                && r.getAvailableFrom() != null
                                && r.getAvailableTo() != null);
                if (anyActiveRule) {
                    hasFacilitySlotRules = true;
                    break;
                }
            }
        }
        boolean hasSlotTimes = openDaysCount > 0 || hasFacilitySlotRules;

        List<String> missingRequirements = new java.util.ArrayList<>();
        if (!profileComplete) {
            missingRequirements.add("Complete profile details: " + String.join(", ", missingProfileFields));
        }
        if (!hasFacilities) {
            missingRequirements.add("Add at least 1 bookable facility / court");
        }
        if (!hasSlotTimes) {
            missingRequirements.add("Configure venue operating hours / slot timings");
        }

        boolean isPublished = venue != null
                && venue.getStatus() == VenueStatus.ACTIVE
                && Boolean.TRUE.equals(venue.getBookingEnabled())
                && (profile == null || Integer.valueOf(1).equals(profile.getIsPublic()));
        boolean canPublish = profileComplete && hasFacilities && hasSlotTimes;

        java.util.Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("isPublished", isPublished);
        result.put("canPublish", canPublish);
        result.put("profileComplete", profileComplete);
        result.put("missingProfileFields", missingProfileFields);
        result.put("hasFacilities", hasFacilities);
        result.put("facilitiesCount", activeFacilities.size());
        result.put("hasSlotTimes", hasSlotTimes);
        result.put("openDaysCount", openDaysCount);
        result.put("missingRequirements", missingRequirements);
        result.put("venueUuid", venue != null ? venue.getVenueUuid() : null);
        result.put("status", venue != null ? venue.getStatus() : VenueStatus.DRAFT);
        return result;
    }

    @Transactional
    public java.util.Map<String, Object> publishVenueByOrganization(UUID orgUuid, Long performedByUserId) {
        java.util.Map<String, Object> readiness = getPublishReadiness(orgUuid);
        if (!Boolean.TRUE.equals(readiness.get("canPublish"))) {
            @SuppressWarnings("unchecked")
            List<String> missing = (List<String>) readiness.get("missingRequirements");
            throw new IllegalStateException("Cannot publish venue yet. Missing: " + String.join("; ", missing));
        }

        List<Venue> venues = venueRepository.findByOrganizationUuid(orgUuid);
        Venue venue = venues.get(0);
        com.athlon.identityservice.organization.entity.Organization org = organizationRepository
                .findByOrganizationUuid(orgUuid).orElse(null);
        com.athlon.identityservice.organization.entity.OrganizationProfile profile = organizationProfileRepository
                .findByOrganizationUuid(orgUuid).orElse(null);

        if (org != null && org.getName() != null && !org.getName().trim().isEmpty()) {
            venue.setName(org.getName().trim());
        }
        if (org != null && org.getDescription() != null) {
            venue.setDescription(org.getDescription());
        }
        if (profile != null) {
            if (profile.getAddress() != null) venue.setAddressLine1(profile.getAddress());
            if (profile.getCity() != null) venue.setCity(profile.getCity());
            if (profile.getDistrict() != null) venue.setDistrict(profile.getDistrict());
            if (profile.getState() != null) venue.setState(profile.getState());
            if (profile.getCountry() != null) venue.setCountry(profile.getCountry());
            if (profile.getPostalCode() != null) venue.setPostalCode(profile.getPostalCode());
            if (profile.getContactPhone() != null) venue.setContactNumber(profile.getContactPhone());
            if (profile.getContactEmail() != null) venue.setEmail(profile.getContactEmail());
            profile.setIsPublic(1);
            profile.setUpdatedBy(performedByUserId);
            organizationProfileRepository.save(profile);
        }

        venue.setStatus(VenueStatus.ACTIVE);
        venue.setBookingEnabled(true);
        venue.setUpdatedBy(performedByUserId);
        venueRepository.save(venue);

        return getPublishReadiness(orgUuid);
    }

    @Transactional
    public java.util.Map<String, Object> unpublishVenueByOrganization(UUID orgUuid, Long performedByUserId) {
        List<Venue> venues = venueRepository.findByOrganizationUuid(orgUuid);
        for (Venue venue : venues) {
            venue.setStatus(VenueStatus.DRAFT);
            venue.setBookingEnabled(false);
            venue.setUpdatedBy(performedByUserId);
            venueRepository.save(venue);
        }
        organizationProfileRepository.findByOrganizationUuid(orgUuid).ifPresent(profile -> {
            profile.setIsPublic(0);
            profile.setUpdatedBy(performedByUserId);
            organizationProfileRepository.save(profile);
        });
        return getPublishReadiness(orgUuid);
    }

    private boolean hasConfiguredSlotTimes(Venue venue) {
        List<VenueOperatingHour> hours = operatingHourRepository.findByVenueId(venue.getVenueId());
        boolean hasOpenHour = hours.stream()
                .anyMatch(h -> !Boolean.TRUE.equals(h.getIsClosed())
                        && h.getOpeningTime() != null
                        && h.getClosingTime() != null
                        && h.getOpeningTime().isBefore(h.getClosingTime()));
        if (hasOpenHour) return true;

        List<com.athlon.identityservice.venue.entity.VenueFacility> activeFacilities =
                facilityRepository.findByVenueIdAndStatus(venue.getVenueId(),
                        com.athlon.identityservice.venue.enums.FacilityStatus.ACTIVE);
        for (com.athlon.identityservice.venue.entity.VenueFacility f : activeFacilities) {
            boolean anyActiveRule = availabilityRuleRepository.findByFacilityId(f.getFacilityId()).stream()
                    .anyMatch(r -> Boolean.TRUE.equals(r.getIsActive())
                            && r.getAvailableFrom() != null
                            && r.getAvailableTo() != null);
            if (anyActiveRule) return true;
        }
        return false;
    }

    @Transactional(readOnly = true)
    public List<VenueDto> getPublicVenues(String city) {
        List<Venue> venues;
        if (city != null && !city.trim().isEmpty()) {
            venues = venueRepository.findByCityIgnoreCase(city);
        } else {
            venues = venueRepository.findByStatus(VenueStatus.ACTIVE);
        }
        return venues.stream()
                .filter(v -> v.getStatus() == VenueStatus.ACTIVE && Boolean.TRUE.equals(v.getBookingEnabled()))
                .filter(v -> {
                    if (v.getOrganizationUuid() == null) return true;
                    return organizationProfileRepository.findByOrganizationUuid(v.getOrganizationUuid())
                            .map(p -> Integer.valueOf(1).equals(p.getIsPublic()))
                            .orElse(true);
                })
                .filter(this::hasConfiguredSlotTimes)
                .map(this::mapToDto)
                .filter(dto -> dto.getTotalFacilities() != null && dto.getTotalFacilities() > 0)
                .collect(Collectors.toList());
    }

    private DayOfWeek parseDayOfWeek(String dow) {
        if (dow == null || dow.trim().isEmpty())
            return DayOfWeek.MONDAY;
        try {
            return DayOfWeek.valueOf(dow.toUpperCase().trim());
        } catch (Exception e) {
            return DayOfWeek.MONDAY;
        }
    }

    private VenueDto mapToDto(Venue v) {
        VenueDto dto = new VenueDto();
        dto.setVenueId(v.getVenueId());
        dto.setVenueUuid(v.getVenueUuid());
        dto.setOrganizationId(v.getOrganizationId());
        dto.setOrganizationUuid(v.getOrganizationUuid());
        dto.setName(v.getName());
        dto.setDescription(v.getDescription());
        dto.setVenueType(v.getVenueType());
        dto.setAddressLine1(v.getAddressLine1());
        dto.setAddressLine2(v.getAddressLine2());
        dto.setCity(v.getCity());
        dto.setDistrict(v.getDistrict());
        dto.setState(v.getState());
        dto.setCountry(v.getCountry());
        dto.setPostalCode(v.getPostalCode());
        dto.setLatitude(v.getLatitude());
        dto.setLongitude(v.getLongitude());
        dto.setContactNumber(v.getContactNumber());
        dto.setEmail(v.getEmail());
        dto.setOpeningStatus(v.getOpeningStatus());
        dto.setBookingEnabled(v.getBookingEnabled());
        dto.setStatus(v.getStatus());
        dto.setRulesAndRegulations(v.getRulesAndRegulations());
        dto.setCancellationPolicy(v.getCancellationPolicy());
        dto.setCreatedAt(v.getCreatedAt());
        dto.setUpdatedAt(v.getUpdatedAt());

        // Count facilities
        int totalFacs = facilityRepository.findByVenueId(v.getVenueId()).size();
        dto.setTotalFacilities(totalFacs);

        // Operating hours
        List<VenueOperatingHour> hours = operatingHourRepository.findByVenueId(v.getVenueId());
        dto.setOperatingHours(hours.stream().map(h -> new VenueDto.OperatingHourDto(
                h.getId(), h.getDayOfWeek() != null ? h.getDayOfWeek().name() : "MONDAY", h.getOpeningTime(),
                h.getClosingTime(), h.getIsClosed())).collect(Collectors.toList()));

        // Amenities
        List<VenueAmenity> amenities = amenityRepository.findByVenueId(v.getVenueId());
        dto.setAmenities(amenities.stream().map(a -> new VenueDto.AmenityDto(
                a.getId(), a.getAmenityName(), a.getIconName(), a.getDescription())).collect(Collectors.toList()));

        // Images
        List<VenueImage> images = imageRepository.findByVenueIdOrderByDisplayOrderAsc(v.getVenueId());
        dto.setImages(images.stream().map(img -> new VenueDto.ImageDto(
                img.getId(), img.getImageUrl(), img.getCaption(), img.getDisplayOrder(), img.getIsCover()))
                .collect(Collectors.toList()));

        return dto;
    }
}
