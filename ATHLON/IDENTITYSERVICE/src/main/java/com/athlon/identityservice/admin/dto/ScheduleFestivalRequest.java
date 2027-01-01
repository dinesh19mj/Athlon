package com.athlon.identityservice.admin.dto;

import java.time.LocalDateTime;

public class ScheduleFestivalRequest {

    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Boolean scheduleEnabled;

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public Boolean getScheduleEnabled() { return scheduleEnabled; }
    public void setScheduleEnabled(Boolean scheduleEnabled) { this.scheduleEnabled = scheduleEnabled; }
}
