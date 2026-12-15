package com.Project.Devpulse.Services;

import com.Project.Devpulse.Models.Provider;
import com.Project.Devpulse.Models.RefreshToken;
import com.Project.Devpulse.Models.User;
import com.Project.Devpulse.security.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.TransactionException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Arrays;

@Component
@RequiredArgsConstructor
@Slf4j
public class OAuth2SuccessHandler implements AuthenticationSuccessHandler {

    private final OAuthAccountService accounts;
    private final RefreshTokenService refreshTokenService;
    private final CookieService cookieService;
    private final JwtService jwtService;
    private final OAuth2AuthorizedClientService authorizedClientService;
    private final RestClient githubRestClient;

    @Value("${spring.app.auth.frontend.success-url}")
    private String frontendSuccessUrl;

    @Value("${spring.app.auth.frontend.failure-url}")
    private String frontendFailureUrl;

    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException exception) throws IOException {
        String reason = exception instanceof OAuth2AuthenticationException oauth
                ? switch (oauth.getError().getErrorCode()) {
                    case "access_denied" -> "access_denied";
                    case "authorization_request_not_found", "invalid_state_parameter",
                         "invalid_grant", "bad_verification_code" -> "session_expired";
                    case "invalid_client", "incorrect_client_credentials", "redirect_uri_mismatch" -> "provider_configuration";
                    default -> "provider_error";
                } : "provider_error";
        reject(response, reason);
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        if (!(authentication instanceof OAuth2AuthenticationToken token)) {
            reject(response, "provider_error");
            return;
        }

        RefreshToken refreshToken;
        try {
            User user = resolveAccount(token);
            if (!user.isActive()) {
                reject(response, "account_inactive");
                return;
            }
            refreshToken = refreshTokenService.create(user);
        } catch (OAuth2AuthenticationException ex) {
            reject(response, ex.getError().getErrorCode());
            return;
        } catch (RestClientException ex) {
            reject(response, "github_email_unavailable");
            return;
        } catch (DataIntegrityViolationException ex) {
            reject(response, "account_retry");
            return;
        } catch (DataAccessException | TransactionException ex) {
            log.warn("Could not establish OAuth session ({})", ex.getClass().getSimpleName());
            reject(response, "service_unavailable");
            return;
        }

        cookieService.attachRefreshTokenToCookie(
                refreshToken.getJti(), response, (int) jwtService.getRefreshExpirationTime());
        response.sendRedirect(frontendSuccessUrl);
    }

    private User resolveAccount(OAuth2AuthenticationToken token) {
        Provider provider = switch (token.getAuthorizedClientRegistrationId()) {
            case "google" -> Provider.GOOGLE;
            case "github" -> Provider.GITHUB;
            default -> throw new OAuth2AuthenticationException("provider_error");
        };
        OAuth2User principal = token.getPrincipal();
        String subject = provider == Provider.GOOGLE
                ? (principal instanceof OidcUser oidc ? oidc.getSubject() : null)
                : principal.getName();
        if (subject == null || subject.isBlank() || subject.length() > 255) {
            throw new OAuth2AuthenticationException("provider_error");
        }

        return accounts.findLinked(provider, subject).orElseGet(() -> {
            String email = provider == Provider.GOOGLE
                    ? verifiedGoogleEmail(principal) : verifiedGithubEmail(token);
            if (email == null || email.isBlank() || email.length() > 255) {
                throw new OAuth2AuthenticationException(provider == Provider.GOOGLE
                        ? "google_email_unverified" : "github_email_unverified");
            }
            String name = principal.getAttribute("name");
            if (provider == Provider.GITHUB && (name == null || name.isBlank())) {
                name = principal.getAttribute("login");
            }
            String avatar = principal.getAttribute(provider == Provider.GOOGLE ? "picture" : "avatar_url");
            return accounts.registerOrLink(provider, subject, email, name, avatar);
        });
    }

    private String verifiedGoogleEmail(OAuth2User principal) {
        Object verified = principal.getAttribute("email_verified");
        return Boolean.TRUE.equals(verified) || "true".equals(verified) ? principal.getAttribute("email") : null;
    }

    private String verifiedGithubEmail(OAuth2AuthenticationToken authentication) {
        var client = authorizedClientService.loadAuthorizedClient("github", authentication.getName());
        if (client == null) {
            throw new OAuth2AuthenticationException("github_email_unavailable");
        }

        GithubEmail[] emails = githubRestClient.get().uri("/user/emails?per_page=100")
                .headers(headers -> headers.setBearerAuth(client.getAccessToken().getTokenValue()))
                .retrieve().body(GithubEmail[].class);
        if (emails == null) {
            return null;
        }
        return Arrays.stream(emails)
                .filter(email -> email.primary() && email.verified() && email.email() != null)
                .map(GithubEmail::email)
                .findFirst().orElse(null);
    }

    private void reject(HttpServletResponse response, String reason) throws IOException {
        log.info("OAuth sign-in rejected ({})", reason);
        response.sendRedirect(UriComponentsBuilder.fromUriString(frontendFailureUrl)
                .replaceQueryParam("reason", reason).build().toUriString());
    }

    private record GithubEmail(String email, boolean primary, boolean verified) {
    }
}
