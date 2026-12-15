package com.Project.Devpulse;

import com.Project.Devpulse.DTOs.Monitor.CreateMonitorRequest;
import com.Project.Devpulse.Exceptions.BadRequestException;
import com.Project.Devpulse.Exceptions.ResourceNotFoundException;
import com.Project.Devpulse.Models.AIInsight;
import com.Project.Devpulse.Models.Monitoring.Incident;
import com.Project.Devpulse.Models.Monitoring.MonitorCheck;
import com.Project.Devpulse.Models.Monitoring.Types.IncidentStatus;
import com.Project.Devpulse.Models.Monitoring.Types.MonitorType;
import com.Project.Devpulse.Models.Provider;
import com.Project.Devpulse.Models.User;
import com.Project.Devpulse.Repositories.AIInsightRepository;
import com.Project.Devpulse.Repositories.IncidentRepository;
import com.Project.Devpulse.Repositories.MonitorCheckRepository;
import com.Project.Devpulse.Repositories.MonitorRepository;
import com.Project.Devpulse.Repositories.UserRepository;
import com.Project.Devpulse.Services.AIInsightService;
import com.Project.Devpulse.Services.DashboardService;
import com.Project.Devpulse.Services.MonitorExecutorService;
import com.Project.Devpulse.Services.MonitorService;
import com.Project.Devpulse.Services.CookieService;
import com.Project.Devpulse.Services.OAuth2SuccessHandler;
import com.Project.Devpulse.Services.OAuthAccountService;
import com.Project.Devpulse.Services.RefreshTokenService;
import com.Project.Devpulse.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.web.util.UriUtils;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:devpulse-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=false",
        "spring.mail.username=test@example.com",
        "spring.mail.password=unused",
        "spring.security.jwt.secret=test-only-key-with-at-least-32-bytes",
        "spring.security.jwt.refresh-token-cookie-name=test-refresh",
        "spring.ai.google.genai.api-key=test-only",
        "spring.auth.app.cors.frontend.url=http://localhost:5173",
        "spring.app.auth.frontend.success-url=http://localhost:5173/auth/success",
        "spring.app.auth.frontend.failure-url=http://localhost:5173/auth/failure",
        "spring.security.oauth2.client.registration.google.client-id=test-id",
        "spring.security.oauth2.client.registration.google.client-secret=test-secret",
        "spring.security.oauth2.client.registration.github.client-id=test-id",
        "spring.security.oauth2.client.registration.github.client-secret=test-secret"
})
@Transactional
@AutoConfigureMockMvc
@Import(DevpulseApplicationTests.FailureController.class)
class DevpulseApplicationTests {

    @Autowired private MockMvc mvc;
    @Autowired private JwtService jwt;
    @Autowired private UserRepository users;
    @Autowired private MonitorRepository monitors;
    @Autowired private MonitorCheckRepository checks;
    @Autowired private IncidentRepository incidents;
    @Autowired private AIInsightRepository insights;
    @Autowired private MonitorService monitorService;
    @Autowired private DashboardService dashboardService;
    @Autowired private AIInsightService aiInsightService;
    @Autowired private OAuth2SuccessHandler oauthHandler;
    @Autowired private OAuthAccountService oauthAccounts;
    @Autowired private RefreshTokenService refreshTokens;
    @Autowired private CookieService cookieService;
    @Autowired private OAuth2AuthorizedClientService authorizedClients;
    @Autowired private ClientRegistrationRepository registrations;

    @Test
    void providerAuthorizationRequestsUseTheBackendCallbackAndRequireState() throws Exception {
        for (String provider : List.of("google", "github")) {
            var response = mvc.perform(get("http://localhost:8080/oauth2/authorization/" + provider))
                    .andExpect(status().isFound()).andReturn().getResponse();
            var query = UriComponentsBuilder.fromUriString(response.getRedirectedUrl()).build().getQueryParams();
            assertThat(UriUtils.decode(query.getFirst("redirect_uri"), StandardCharsets.UTF_8))
                    .isEqualTo("http://localhost:8080/login/oauth2/code/" + provider);
            assertThat(query.getFirst("state")).isNotBlank();

            mvc.perform(get("/login/oauth2/code/" + provider).param("code", "unused").param("state", "expired"))
                    .andExpect(redirectedUrl("http://localhost:5173/auth/failure?reason=session_expired"));
        }
    }

    @Test
    void googleLinksAnExistingAccountAndKeepsItWhenEmailChanges() throws Exception {
        var original = users.saveAndFlush(User.builder().email("original-google@example.com").fullName("Google User")
                .password("!").provider(Provider.GOOGLE).build());

        assertOAuthSessionFinishes(oauthHandler, googleLogin("google-123", original.getEmail(), "true"));
        assertOAuthSessionFinishes(oauthHandler, googleLogin("google-123", "new-google@example.com", true));

        assertThat(users.findByProviderAndProviderSubject(Provider.GOOGLE, "google-123").orElseThrow().getId())
                .isEqualTo(original.getId());
        assertThat(users.findByEmail("new-google@example.com")).isEmpty();
        assertOAuthRejected(googleLogin("other-google-id", original.getEmail(), true), "account_conflict");
    }

    @Test
    void googleRejectsUnverifiedEmailAndPreservesTheOriginalSignInMethod() throws Exception {
        var local = createUser();

        assertOAuthRejected(googleLogin("unverified-google-id", "unverified@example.com", false),
                "google_email_unverified");
        assertOAuthRejected(googleLogin("conflicting-google-id", local.getEmail(), true), "account_conflict");
        assertThat(users.findByEmail(local.getEmail()).orElseThrow().getProvider()).isEqualTo(Provider.LOCAL);
    }

    @Test
    void githubUsesVerifiedPrivateEmailOnlyWhenLinkingTheAccount() throws Exception {
        var restClient = RestClient.builder().baseUrl("https://api.github.com");
        var github = MockRestServiceServer.bindTo(restClient).build();
        github.expect(requestTo("https://api.github.com/user/emails?per_page=100"))
                .andExpect(header("Authorization", "Bearer github-test-token"))
                .andRespond(withSuccess("""
                        [
                          {"email":"secondary@example.com","primary":false,"verified":true},
                          {"email":"private-github@example.com","primary":true,"verified":true}
                        ]
                        """, MediaType.APPLICATION_JSON));
        var handler = new OAuth2SuccessHandler(oauthAccounts, refreshTokens, cookieService, jwt,
                authorizedClients, restClient.build());
        ReflectionTestUtils.setField(handler, "frontendSuccessUrl", "http://localhost:5173/auth/success");
        var principal = new DefaultOAuth2User(List.of(new SimpleGrantedAuthority("ROLE_USER")),
                Map.of("id", 1234, "login", "github-user"), "id");
        var auth = new OAuth2AuthenticationToken(principal, principal.getAuthorities(), "github");
        var accessToken = new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "github-test-token",
                Instant.now(), Instant.now().plusSeconds(60));
        authorizedClients.saveAuthorizedClient(new OAuth2AuthorizedClient(
                registrations.findByRegistrationId("github"), auth.getName(), accessToken), auth);
        try {
            assertOAuthSessionFinishes(handler, auth);
            github.verify();
        } finally {
            authorizedClients.removeAuthorizedClient("github", auth.getName());
        }

        assertOAuthSessionFinishes(oauthHandler, auth);
        assertThat(users.findByProviderAndProviderSubject(Provider.GITHUB, "1234").orElseThrow().getEmail())
                .isEqualTo("private-github@example.com");
    }

    private OAuth2AuthenticationToken googleLogin(String subject, String email, Object verified) {
        var idToken = new OidcIdToken("google-test-token", Instant.now(), Instant.now().plusSeconds(60),
                Map.of("sub", subject, "email", email, "email_verified", verified));
        var principal = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), idToken);
        return new OAuth2AuthenticationToken(principal, principal.getAuthorities(), "google");
    }

    private void assertOAuthSessionFinishes(OAuth2SuccessHandler handler, OAuth2AuthenticationToken auth) throws Exception {
        var response = new MockHttpServletResponse();
        handler.onAuthenticationSuccess(new MockHttpServletRequest(), response, auth);
        assertThat(response.getRedirectedUrl()).isEqualTo("http://localhost:5173/auth/success");
        var refresh = response.getCookie("test-refresh");
        assertThat(refresh).isNotNull();
        assertThat(refresh.isHttpOnly()).isTrue();
        mvc.perform(post("/api/auth/refresh").cookie(refresh))
                .andExpect(status().isOk()).andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    private void assertOAuthRejected(OAuth2AuthenticationToken auth, String reason) throws Exception {
        var response = new MockHttpServletResponse();
        oauthHandler.onAuthenticationSuccess(new MockHttpServletRequest(), response, auth);
        assertThat(response.getRedirectedUrl()).isEqualTo("http://localhost:5173/auth/failure?reason=" + reason);
        assertThat(response.getCookie("test-refresh")).isNull();
    }

    @Test
    void publicHealthEndpointReturnsOnlyAggregateStatus() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist())
                .andExpect(jsonPath("$.details").doesNotExist());
        mvc.perform(get("/actuator/health/db")).andExpect(status().isUnauthorized());
    }

    @Test
    void monitorEndpointsRequireAuthenticationAndValidateRequests() throws Exception {
        mvc.perform(get("/api/monitors")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Please sign in to continue."));

        User owner = createUser();
        String token = "Bearer " + jwt.generateJwtToken(owner);
        mvc.perform(post("/api/monitors")
                        .header("Authorization", token)
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.url").exists());

        mvc.perform(get("/api/whoami").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void apiErrorsPreserveStatusAndHideInternalDetails() throws Exception {
        String authorization = "Bearer " + jwt.generateJwtToken(createUser());
        mvc.perform(get("/api/test/failure/database").header("Authorization", authorization))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value("The service is temporarily unavailable. Please try again shortly."));
        mvc.perform(get("/api/test/failure/denied").header("Authorization", authorization))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        mvc.perform(get("/api/test/failure/unexpected").header("Authorization", authorization))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message").value("Something went wrong. Please try again."))
                .andExpect(jsonPath("$.trace").doesNotExist());
        mvc.perform(post("/api/test/failure/unexpected").header("Authorization", authorization))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{broken"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Check the request and try again."));
    }

    @RestController
    static class FailureController {
        @GetMapping("/api/test/failure/database")
        void database() {
            throw new DataAccessResourceFailureException("private database detail");
        }

        @GetMapping("/api/test/failure/denied")
        void denied() {
            throw new AccessDeniedException("private access detail");
        }

        @GetMapping("/api/test/failure/unexpected")
        void unexpected() {
            throw new IllegalStateException("private application detail");
        }
    }

    @Test
    void refreshTokensRotateAndLogoutRevokesTheCurrentCookie() throws Exception {
        mvc.perform(post("/api/auth/register").contentType("application/json").content("""
                {"fullName":"Test User","email":"refresh@example.com","password":"test-password"}
                """)).andExpect(status().isOk());

        var originalCookie = mvc.perform(post("/api/auth/login").contentType("application/json").content("""
                {"email":"refresh@example.com","password":"test-password"}
                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("test-refresh");
        assertThat(originalCookie).isNotNull();

        var rotatedCookie = mvc.perform(post("/api/auth/refresh").cookie(originalCookie))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("test-refresh");
        assertThat(rotatedCookie).isNotNull();
        assertThat(rotatedCookie.getValue()).isNotEqualTo(originalCookie.getValue());

        mvc.perform(post("/api/auth/refresh").cookie(originalCookie)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/logout").cookie(rotatedCookie)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/refresh").cookie(rotatedCookie)).andExpect(status().isUnauthorized());
    }

    @Test
    void dashboardUsesChecksFromTheCurrentUser() {
        User owner = createUser();
        UUID monitorId = createMonitor(owner);
        addCheck(monitorId, 240L);
        addCheck(createMonitor(createUser()), 600L);

        var dashboard = dashboardService.getDashboard(owner);

        assertThat(dashboard.getAverageLatency()).isEqualTo(240.0);
        assertThat(dashboard.getMonitors()).hasSize(1);
    }

    @Test
    void deletingMonitorRemovesDependentRecords() {
        User owner = createUser();
        UUID monitorId = createMonitor(owner);
        var monitor = monitors.getReferenceById(monitorId);
        addCheck(monitorId, 100L);
        incidents.saveAndFlush(Incident.builder().monitor(monitor)
                .status(IncidentStatus.OPEN).startedAt(Instant.now()).build());
        insights.saveAndFlush(AIInsight.builder().monitor(monitor).summary("Health summary").build());

        monitorService.delete(monitorId, owner);
        monitors.flush();

        assertThat(monitors.existsById(monitorId)).isFalse();
        assertThat(checks.countByMonitorId(monitorId)).isZero();
        assertThat(incidents.countByMonitorId(monitorId)).isZero();
        assertThat(insights.findTopByMonitorIdOrderByGeneratedAtDesc(monitorId)).isEmpty();
    }

    @Test
    void aiAnalysisRequiresMonitorOwnership() {
        UUID monitorId = createMonitor(createUser());
        User otherUser = createUser();

        assertThatThrownBy(() -> aiInsightService.generateAndSave(monitorId, otherUser))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void resolverRejectsLocalAndPrivateAddresses() {
        for (String host : new String[]{"localhost", "127.0.0.1", "10.0.0.10", "169.254.1.1", "[::1]"}) {
            assertThatThrownBy(() -> MonitorExecutorService.publicAddresses(host))
                    .isInstanceOf(BadRequestException.class);
        }
    }

    private User createUser() {
        return users.save(User.builder().fullName("Test User")
                .email(UUID.randomUUID() + "@example.com").password("unused").build());
    }

    private UUID createMonitor(User owner) {
        return monitorService.create(new CreateMonitorRequest(
                "Test Monitor", "https://example.com/health", MonitorType.WEBSITE, 60
        ), owner).id();
    }

    private void addCheck(UUID monitorId, long latency) {
        checks.saveAndFlush(MonitorCheck.builder().monitor(monitors.getReferenceById(monitorId))
                .statusCode(200).healthy(true).latencyMs(latency).checkedAt(Instant.now()).build());
    }
}
