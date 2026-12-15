package com.Project.Devpulse.Repositories;

import com.Project.Devpulse.Models.Monitoring.Incident;
import com.Project.Devpulse.Models.Monitoring.Types.IncidentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface IncidentRepository extends JpaRepository<Incident, UUID> {
    Optional<Incident> findFirstByMonitorIdAndStatusOrderByStartedAtAsc(UUID monitorId, IncidentStatus status);

    @Modifying
    @Query("""
            UPDATE Incident i SET i.status = :resolved, i.resolvedAt = :resolvedAt
            WHERE i.monitor.id = :monitorId AND i.status = :open
            """)
    void resolveOpenIncidents(@Param("monitorId") UUID monitorId, @Param("open") IncidentStatus open,
                              @Param("resolved") IncidentStatus resolved, @Param("resolvedAt") Instant resolvedAt);
    long countByStatus(IncidentStatus status);
    long countByMonitorUserIdAndStatus(UUID userId, IncidentStatus status);
    int countByMonitorId(UUID monitorId);
    @Query("""
            SELECT i.monitor.id AS monitorId, COUNT(i.id) AS incidents,
                   SUM(CASE WHEN i.status = :open THEN 1 ELSE 0 END) AS openIncidents
            FROM Incident i
            WHERE i.monitor.user.id = :userId
            GROUP BY i.monitor.id
            """)
    List<IncidentTotals> summarizeByUserId(@Param("userId") UUID userId, @Param("open") IncidentStatus open);

    interface IncidentTotals {
        UUID getMonitorId();
        long getIncidents();
        long getOpenIncidents();
    }

    @EntityGraph(attributePaths = "monitor")
    List<Incident> findByMonitorUserId(UUID userId);
    boolean existsByMonitorIdAndStatus(UUID monitorId, IncidentStatus status);


}

