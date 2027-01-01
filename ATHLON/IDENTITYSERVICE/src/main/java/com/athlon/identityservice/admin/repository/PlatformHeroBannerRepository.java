package com.athlon.identityservice.admin.repository;

import com.athlon.identityservice.admin.entity.PlatformHeroBanner;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlatformHeroBannerRepository extends JpaRepository<PlatformHeroBanner, Long> {

    Optional<PlatformHeroBanner> findByBannerUuid(UUID bannerUuid);

    List<PlatformHeroBanner> findAllByOrderByDisplayOrderAscCreatedAtDesc();

    List<PlatformHeroBanner> findByIsActiveTrueOrderByDisplayOrderAscCreatedAtDesc();

    @Modifying
    @Query("UPDATE PlatformHeroBanner b SET b.clicksCount = b.clicksCount + 1 WHERE b.bannerUuid = :uuid")
    void incrementClicks(@Param("uuid") UUID uuid);

    @Modifying
    @Query("UPDATE PlatformHeroBanner b SET b.impressionsCount = b.impressionsCount + 1 WHERE b.bannerUuid = :uuid")
    void incrementImpressions(@Param("uuid") UUID uuid);
}
