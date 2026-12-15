package com.Project.Devpulse.DTOs.Monitor;

import com.Project.Devpulse.Models.Monitoring.Types.MonitorType;
import jakarta.validation.constraints.*;
import lombok.Builder;

@Builder
public record UpdateMonitorRequest(

        @NotBlank @Size(max = 100) String name,

        @NotBlank @Size(max = 500) String url,

        @NotNull MonitorType type,

        @NotNull @Min(30) Integer intervalSeconds,

        @NotNull Boolean active

) {
}

