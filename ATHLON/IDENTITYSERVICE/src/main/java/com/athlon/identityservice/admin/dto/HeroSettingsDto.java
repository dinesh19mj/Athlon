package com.athlon.identityservice.admin.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public class HeroSettingsDto {

    @JsonProperty("showIntroVideo")
    private Boolean showIntroVideo = true;

    @JsonProperty("introVideoSeconds")
    private Integer introVideoSeconds = 0;

    @JsonProperty("show3DSportsAnimation")
    private Boolean show3DSportsAnimation = true;

    @JsonProperty("sports3DSeconds")
    private Integer sports3DSeconds = 12;

    @JsonProperty("showAthlonCard")
    private Boolean showAthlonCard = true;

    @JsonProperty("athlonCardSeconds")
    private Integer athlonCardSeconds = 7;

    @JsonProperty("showIntroVideo")
    public Boolean getShowIntroVideo() { return showIntroVideo; }
    @JsonProperty("showIntroVideo")
    public void setShowIntroVideo(Boolean showIntroVideo) { this.showIntroVideo = showIntroVideo; }

    @JsonProperty("introVideoSeconds")
    public Integer getIntroVideoSeconds() { return introVideoSeconds; }
    @JsonProperty("introVideoSeconds")
    public void setIntroVideoSeconds(Integer introVideoSeconds) { this.introVideoSeconds = introVideoSeconds; }

    @JsonProperty("show3DSportsAnimation")
    public Boolean getShow3DSportsAnimation() { return show3DSportsAnimation; }
    @JsonProperty("show3DSportsAnimation")
    public void setShow3DSportsAnimation(Boolean show3DSportsAnimation) { this.show3DSportsAnimation = show3DSportsAnimation; }

    @JsonProperty("sports3DSeconds")
    public Integer getSports3DSeconds() { return sports3DSeconds; }
    @JsonProperty("sports3DSeconds")
    public void setSports3DSeconds(Integer sports3DSeconds) { this.sports3DSeconds = sports3DSeconds; }

    @JsonProperty("showAthlonCard")
    public Boolean getShowAthlonCard() { return showAthlonCard; }
    @JsonProperty("showAthlonCard")
    public void setShowAthlonCard(Boolean showAthlonCard) { this.showAthlonCard = showAthlonCard; }

    @JsonProperty("athlonCardSeconds")
    public Integer getAthlonCardSeconds() { return athlonCardSeconds; }
    @JsonProperty("athlonCardSeconds")
    public void setAthlonCardSeconds(Integer athlonCardSeconds) { this.athlonCardSeconds = athlonCardSeconds; }
}
