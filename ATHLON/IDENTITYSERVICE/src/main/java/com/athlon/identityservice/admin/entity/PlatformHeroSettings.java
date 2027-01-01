package com.athlon.identityservice.admin.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "platform_hero_settings")
public class PlatformHeroSettings {

    @Id
    private Long id = 1L;

    @Column(name = "show_intro_video", nullable = false)
    private Boolean showIntroVideo = true;

    @Column(name = "intro_video_seconds")
    private Integer introVideoSeconds = 0; // 0 = play full video

    @Column(name = "show_3d_sports_animation", nullable = false)
    private Boolean show3DSportsAnimation = true;

    @Column(name = "sports_3d_seconds")
    private Integer sports3DSeconds = 12;

    @Column(name = "show_athlon_card", nullable = false)
    private Boolean showAthlonCard = true;

    @Column(name = "athlon_card_seconds", nullable = false)
    private Integer athlonCardSeconds = 7;

    @Column(name = "updated_by")
    private Long updatedBy;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Boolean getShowIntroVideo() { return showIntroVideo; }
    public void setShowIntroVideo(Boolean showIntroVideo) { this.showIntroVideo = showIntroVideo; }

    public Integer getIntroVideoSeconds() { return introVideoSeconds; }
    public void setIntroVideoSeconds(Integer introVideoSeconds) { this.introVideoSeconds = introVideoSeconds; }

    public Boolean getShow3DSportsAnimation() { return show3DSportsAnimation; }
    public void setShow3DSportsAnimation(Boolean show3DSportsAnimation) { this.show3DSportsAnimation = show3DSportsAnimation; }

    public Integer getSports3DSeconds() { return sports3DSeconds; }
    public void setSports3DSeconds(Integer sports3DSeconds) { this.sports3DSeconds = sports3DSeconds; }

    public Boolean getShowAthlonCard() { return showAthlonCard; }
    public void setShowAthlonCard(Boolean showAthlonCard) { this.showAthlonCard = showAthlonCard; }

    public Integer getAthlonCardSeconds() { return athlonCardSeconds; }
    public void setAthlonCardSeconds(Integer athlonCardSeconds) { this.athlonCardSeconds = athlonCardSeconds; }

    public Long getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(Long updatedBy) { this.updatedBy = updatedBy; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
