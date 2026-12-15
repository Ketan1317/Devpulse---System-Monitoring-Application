package com.Project.Devpulse.Repositories;

import com.Project.Devpulse.Models.AIInsight;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface AIInsightRepository extends JpaRepository<AIInsight, UUID> {
    @Modifying
    @Query("DELETE FROM AIInsight insight WHERE insight.monitor.id = :monitorId")
    void deleteByMonitorId(@Param("monitorId") UUID monitorId);

    Optional<AIInsight> findTopByMonitorIdOrderByGeneratedAtDesc(UUID monitorId);
}

