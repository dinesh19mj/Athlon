package com.athlon.identityservice.admin.repository;

import com.athlon.identityservice.admin.entity.PlatformHeroSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PlatformHeroSettingsRepository extends JpaRepository<PlatformHeroSettings, Long> {
}
