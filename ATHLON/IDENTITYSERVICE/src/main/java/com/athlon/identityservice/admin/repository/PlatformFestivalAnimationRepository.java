package com.athlon.identityservice.admin.repository;

import com.athlon.identityservice.admin.entity.PlatformFestivalAnimation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlatformFestivalAnimationRepository extends JpaRepository<PlatformFestivalAnimation, Long> {

    Optional<PlatformFestivalAnimation> findByFestivalUuid(UUID festivalUuid);

    Optional<PlatformFestivalAnimation> findByCodeIgnoreCase(String code);

    List<PlatformFestivalAnimation> findByIsActiveTrue();

    List<PlatformFestivalAnimation> findByScheduleEnabledTrue();

    List<PlatformFestivalAnimation> findAllByOrderByIsActiveDescScheduleEnabledDescNameAsc();
}
