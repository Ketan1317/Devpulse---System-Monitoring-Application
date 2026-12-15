package com.Project.Devpulse.DTOs.Monitor;

import com.Project.Devpulse.Models.Monitoring.Types.MonitorType;
import jakarta.validation.constraints.*;
import lombok.Builder;

@Builder
public record CreateMonitorRequest (
     @NotBlank(message = "Monitor name is required.") @Size(max = 100, message = "Monitor name must be at most 100 characters.") String name,
     @NotBlank(message = "Endpoint URL is required.") @Size(max = 500, message = "Endpoint URL must be at most 500 characters.") String url,
     @NotNull(message = "Select a monitor type.") MonitorType type,
     @NotNull(message = "Check interval is required.") @Min(value = 30, message = "Check interval must be at least 30 seconds.") Integer intervalSeconds
     ){}

