package com.Project.Devpulse.Repositories;

import com.Project.Devpulse.Models.Monitoring.MonitorCheck;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MonitorCheckRepository extends JpaRepository<MonitorCheck, UUID> {
    // Latest check for a monitor
    Optional<MonitorCheck> findFirstByMonitorIdOrderByCheckedAtDesc(UUID monitorId);

    // Last 100 checks (for charts)
    List<MonitorCheck> findTop100ByMonitorIdOrderByCheckedAtDesc(UUID monitorId);

    // Entire history
    List<MonitorCheck> findByMonitorIdOrderByCheckedAtDesc(UUID monitorId);

    // Recent failures
    List<MonitorCheck> findByMonitorIdAndHealthyFalseOrderByCheckedAtDesc(UUID monitorId);

    // Count successful checks
    long countByMonitorIdAndHealthyTrue(UUID monitorId);

    // Count all checks
    long countByMonitorId(UUID monitorId);
    long countByMonitorUserId(UUID userId);

    @Query("""
            SELECT AVG(mc.latencyMs)
            FROM MonitorCheck mc
            WHERE mc.monitor.id = :monitorId
            """)
    Double getAverageLatency(
            @Param("monitorId") UUID monitorId
    );

    @Query("""
            SELECT mc.monitor.id AS monitorId, COUNT(mc.id) AS checks,
                   SUM(CASE WHEN mc.healthy = true THEN 1 ELSE 0 END) AS successes,
                   SUM(mc.latencyMs) AS latencyTotal
            FROM MonitorCheck mc
            WHERE mc.monitor.user.id = :userId
            GROUP BY mc.monitor.id
            """)
    List<CheckTotals> summarizeByUserId(@Param("userId") UUID userId);

    interface CheckTotals {
        UUID getMonitorId();
        long getChecks();
        long getSuccesses();
        long getLatencyTotal();
    }

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM MonitorCheck mc WHERE mc.monitor.id = :monitorId")
    void deleteByMonitorId(@Param("monitorId") UUID monitorId);

    long countByMonitorIdAndHealthyFalse(UUID monitorId);
    long countByMonitorUserIdAndHealthyTrue(UUID userId);
}
