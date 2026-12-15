package com.Project.Devpulse.Services;

import com.Project.Devpulse.DTOs.Monitor.CheckResult;
import com.Project.Devpulse.Exceptions.BadRequestException;
import com.Project.Devpulse.Exceptions.ResourceNotFoundException;
import com.Project.Devpulse.Models.Monitoring.Incident;
import com.Project.Devpulse.Models.Monitoring.Monitor;
import com.Project.Devpulse.Models.Monitoring.MonitorCheck;
import com.Project.Devpulse.Models.Monitoring.Types.IncidentStatus;
import com.Project.Devpulse.Models.User;
import com.Project.Devpulse.Repositories.IncidentRepository;
import com.Project.Devpulse.Repositories.MonitorCheckRepository;
import com.Project.Devpulse.Repositories.MonitorRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.protocol.HttpClientContext;
import org.apache.hc.core5.http.ClassicHttpResponse;
import org.apache.hc.core5.io.CloseMode;
import org.apache.hc.core5.io.ModalCloseable;
import org.apache.hc.core5.net.InetAddressUtils;
import java.io.IOException;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.security.cert.X509Certificate;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
@RequiredArgsConstructor
// This service is responsible for executing checks on monitors, including making HTTP requests and updating SSL information.
public class MonitorExecutorService {
    private final MonitorRepository monitorRepository;
    private final MonitorCheckRepository monitorCheckRepository;
    private final CloseableHttpClient monitorHttpClient;
    private final IncidentRepository incidentRepository;
    private final EmailService emailService;

    private static final int TIMEOUT_MS = 5000;
    private static final long MAX_RESPONSE_BYTES = 1024 * 1024;

    static URI monitorUri(String value) {
        try {
            URI uri = URI.create(value);
            if (("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme()))
                    && uri.getHost() != null && uri.getRawUserInfo() == null
                    && uri.getPort() != 0 && uri.getPort() <= 65535) {
                return uri;
            }
        } catch (IllegalArgumentException ignored) {
        }
        throw new BadRequestException("Monitor URL must be an HTTP or HTTPS address without credentials");
    }

    public static InetAddress[] publicAddresses(String hostname) throws UnknownHostException {
        String host = hostname.toLowerCase(Locale.ROOT);
        if (host.endsWith(".") && !host.contains(":")) {
            host = host.substring(0, host.length() - 1);
        }
        if (host.equals("localhost") || host.endsWith(".localhost") || host.endsWith(".local")
                || (!host.contains(".") && !host.contains(":"))) {
            throw new BadRequestException("Monitor destination must be publicly routable");
        }
        InetAddress[] addresses = InetAddress.getAllByName(host);
        for (InetAddress address : addresses) {
            byte[] bytes = address.getAddress();
            int first = Byte.toUnsignedInt(bytes[0]);
            int second = Byte.toUnsignedInt(bytes[1]);
            boolean reserved = bytes.length == 4
                    ? first == 0 || first >= 224 || (first == 100 && second >= 64 && second <= 127)
                        || (first == 192 && second == 0) || (first == 198 && (second == 18 || second == 19))
                    : (first & 0xe0) != 0x20 || (first == 0x20 && second == 0x02)
                        || (first == 0x20 && second == 0x01 && bytes[2] == 0 && bytes[3] == 0);
            if (reserved || address.isAnyLocalAddress() || address.isLoopbackAddress()
                    || address.isLinkLocalAddress() || address.isSiteLocalAddress() || address.isMulticastAddress()) {
                throw new BadRequestException("Monitor destination must be publicly routable");
            }
        }
        return addresses;
    }

    public CheckResult execute(Monitor monitor) {
        long start = System.nanoTime();
        int statusCode = 0;
        ClassicHttpResponse response = null;
        monitor.setSslExpiryDate(null);
        monitor.setSslDaysRemaining(null);
        monitor.setSslIssuer(null);

        try {
            URI uri = monitorUri(monitor.getUrl());
            String host = uri.getHost();
            if (host.startsWith("[") || InetAddressUtils.isIPv4Address(host)) {
                publicAddresses(host);
            }

            HttpClientContext context = HttpClientContext.create();
            response = monitorHttpClient.executeOpen(null, new HttpGet(uri), context);
            statusCode = response.getCode();
            var sslSession = context.getSSLSession();
            if (sslSession != null && sslSession.getPeerCertificates()[0] instanceof X509Certificate cert) {
                Instant expiry = cert.getNotAfter().toInstant();
                String issuer = cert.getIssuerX500Principal().getName();
                monitor.setSslExpiryDate(expiry);
                monitor.setSslDaysRemaining(ChronoUnit.DAYS.between(Instant.now(), expiry));
                monitor.setSslIssuer(issuer.substring(0, Math.min(issuer.length(), 255)));
            }

            long size = 0;
            boolean healthy = statusCode >= 200 && statusCode < 300;
            if (healthy && response.getEntity() != null) {
                var body = response.getEntity().getContent();
                byte[] buffer = new byte[8192];
                int read;
                while (size < MAX_RESPONSE_BYTES
                        && (read = body.read(buffer, 0, (int) Math.min(buffer.length, MAX_RESPONSE_BYTES - size))) != -1) {
                    size += read;
                    if (TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start) > TIMEOUT_MS) {
                        throw new IOException("Monitor response timed out");
                    }
                }
            }

            return CheckResult.builder()
                    .statusCode(statusCode)
                    .latencyMs(TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start))
                    .responseSizeBytes(size)
                    .healthy(healthy)
                    .errorMessage(healthy ? null : "HTTP " + statusCode)
                    .build();
        } catch (IOException | BadRequestException e) {
            return CheckResult.builder()
                    .statusCode(Math.max(0, statusCode))
                    .latencyMs(TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start))
                    .healthy(false)
                    .errorMessage(e instanceof BadRequestException ? e.getMessage() : "Monitor request failed")
                    .build();
        } finally {
            if (response instanceof ModalCloseable closeable) {
                closeable.close(CloseMode.IMMEDIATE);
            }
        }
    }

    // This method runs a check on a monitor for a specific user. It retrieves the monitor by its ID and the user's ID, executes the check, and returns the result.
    @Transactional
    public MonitorCheck runCheck(UUID monitorId, User user) {

        Monitor monitor = monitorRepository.findLockedByIdAndUserId(monitorId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Monitor not found"));

        return executeMonitor(monitor);
    }

    // This method is for Scheduler, It runs a check on a monitor by its ID. It retrieves the monitor, executes the check, and returns the result. This method is transactional to ensure that all database operations are completed successfully or rolled back in case of an error.
    @Transactional
    public MonitorCheck runCheck(UUID monitorId) {
        Monitor monitor = monitorRepository.findLockedById(monitorId).orElseThrow(() -> new ResourceNotFoundException("Monitor not found"));
        if (!monitor.getActive() || (monitor.getLastCheckedAt() != null
                && Instant.now().isBefore(monitor.getLastCheckedAt().plusSeconds(monitor.getIntervalSeconds())))) {
            return null;
        }
        return executeMonitor(monitor);
    }

    private MonitorCheck executeMonitor(Monitor monitor) {

        CheckResult result = execute(monitor);

        MonitorCheck check = MonitorCheck.builder()
                .monitor(monitor)
                .statusCode(result.statusCode())
                .latencyMs(result.latencyMs())
                .healthy(result.healthy())
                .responseSizeBytes(result.responseSizeBytes())
                .errorMessage(result.errorMessage())
                .checkedAt(Instant.now())
                .build();

        MonitorCheck savedCheck = monitorCheckRepository.save(check);

        handleIncident(monitor, savedCheck);

        monitor.setLastCheckedAt(Instant.now());

        monitorRepository.save(monitor);

        return savedCheck;
    }

    // This method handles incidents based on the results of a monitor check. If the check is unhealthy and there is no open incident for the monitor, it creates a new incident. If the check is healthy and there is an open incident, it resolves the incident by updating its status and resolved timestamp.
    private void handleIncident(Monitor monitor, MonitorCheck check) {

        if (!check.getHealthy()) {

            boolean openIncidentExists = incidentRepository.existsByMonitorIdAndStatus(monitor.getId(), IncidentStatus.OPEN);

            if (!openIncidentExists) {

                Incident incident = Incident.builder()
                        .monitor(monitor)
                        .status(IncidentStatus.OPEN)
                        .startedAt(Instant.now())
                        .reason(check.getErrorMessage() == null ? "Health check failed" : check.getErrorMessage())
                        .build();

                incidentRepository.save(incident);

                // SEND DOWN ALERT
                emailService.sendAlert(monitor.getUser().getEmail(),
                        "🚨 Monitor Down - " + monitor.getName(),
                        """
                        Monitor: %s

                        URL:
                        %s

                        Reason:
                        %s

                        Time:
                        %s
                        """
                                .formatted(
                                        monitor.getName(),
                                        monitor.getUrl(),
                                        incident.getReason(),
                                        Instant.now()
                                )
                );
            }

        } else {

            incidentRepository.findFirstByMonitorIdAndStatusOrderByStartedAtAsc(monitor.getId(), IncidentStatus.OPEN).ifPresent(incident -> {
                        Instant resolvedAt = Instant.now();
                        incidentRepository.resolveOpenIncidents(monitor.getId(), IncidentStatus.OPEN, IncidentStatus.RESOLVED, resolvedAt);

                        // SEND RECOVERY ALERT
                        emailService.sendAlert(monitor.getUser().getEmail(),
                                "✅ Monitor Recovered - " + monitor.getName(),
                                """
                                Monitor: %s

                                URL:
                                %s

                                Service has recovered.

                                Downtime Started:
                                %s

                                Recovered At:
                                %s
                                """
                                        .formatted(
                                                monitor.getName(),
                                                monitor.getUrl(),
                                                incident.getStartedAt(),
                                                resolvedAt
                                        )
                        );
                    });
        }
    }

}
