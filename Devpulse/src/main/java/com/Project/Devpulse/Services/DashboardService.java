package com.Project.Devpulse.Services;

import com.Project.Devpulse.DTOs.Analytics.DashboardResponse;
import com.Project.Devpulse.DTOs.Analytics.MonitorSummaryDTO;
import com.Project.Devpulse.Models.Monitoring.Monitor;
import com.Project.Devpulse.Models.Monitoring.Types.IncidentStatus;
import com.Project.Devpulse.Models.User;
import com.Project.Devpulse.Repositories.IncidentRepository;
import com.Project.Devpulse.Repositories.MonitorCheckRepository;
import com.Project.Devpulse.Repositories.MonitorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final MonitorRepository monitorRepository;
    private final IncidentRepository incidentRepository;
    private final MonitorCheckRepository monitorCheckRepository;

    public DashboardResponse getDashboard(User user) {

        var checkTotals = monitorCheckRepository.summarizeByUserId(user.getId());
        var incidentTotals = incidentRepository.summarizeByUserId(user.getId(), IncidentStatus.OPEN);
        var checksByMonitor = checkTotals.stream()
                .collect(Collectors.toMap(MonitorCheckRepository.CheckTotals::getMonitorId, Function.identity()));
        var incidentsByMonitor = incidentTotals.stream()
                .collect(Collectors.toMap(IncidentRepository.IncidentTotals::getMonitorId, Function.identity()));

        List<MonitorSummaryDTO> monitors = monitorRepository.findByUserId(user.getId()).stream()
                .map(monitor -> buildMonitorSummary(monitor, checksByMonitor.get(monitor.getId()),
                        incidentsByMonitor.get(monitor.getId())))
                .toList();
        long totalMonitors = monitors.size();
        long downMonitors = monitors.stream().filter(monitor -> "DOWN".equals(monitor.getStatus())).count();
        long activeIncidents = incidentTotals.stream().mapToLong(IncidentRepository.IncidentTotals::getOpenIncidents).sum();
        long totalChecks = checkTotals.stream().mapToLong(MonitorCheckRepository.CheckTotals::getChecks).sum();
        long successfulChecks = checkTotals.stream().mapToLong(MonitorCheckRepository.CheckTotals::getSuccesses).sum();
        long latencyTotal = checkTotals.stream().mapToLong(MonitorCheckRepository.CheckTotals::getLatencyTotal).sum();
        double uptime = totalChecks == 0 ? 100 : 100.0 * successfulChecks / totalChecks;
        double averageLatency = totalChecks == 0 ? 0 : (double) latencyTotal / totalChecks;

        return DashboardResponse.builder()
                .totalMonitors(totalMonitors)
                .healthyMonitors(totalMonitors - downMonitors)
                .downMonitors(downMonitors)
                .activeIncidents(activeIncidents)
                .overallUptime(uptime)
                .averageLatency(averageLatency)
                .monitors(monitors)
                .build();
    }

    private MonitorSummaryDTO buildMonitorSummary(Monitor monitor, MonitorCheckRepository.CheckTotals checks,
                                                  IncidentRepository.IncidentTotals incidents) {
        double uptime = checks == null ? 100 : 100.0 * checks.getSuccesses() / checks.getChecks();
        double avgLatency = checks == null ? 0 : (double) checks.getLatencyTotal() / checks.getChecks();

        return MonitorSummaryDTO.builder()
                .id(monitor.getId())
                .name(monitor.getName())
                .url(monitor.getUrl())
                .status(incidents != null && incidents.getOpenIncidents() > 0 ? "DOWN" : "UP")
                .uptime(uptime)
                .avgLatency(avgLatency)
                .lastCheckedAt(monitor.getLastCheckedAt())
                .incidentsCount(incidents == null ? 0 : incidents.getIncidents())
                .build();
    }
}
