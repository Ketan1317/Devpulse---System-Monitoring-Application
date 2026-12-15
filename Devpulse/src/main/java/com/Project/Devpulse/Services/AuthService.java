package com.Project.Devpulse.Services;

import com.Project.Devpulse.DTOs.User.LoginResponse;
import com.Project.Devpulse.DTOs.User.RegisterRequest;
import com.Project.Devpulse.Exceptions.ApiRequestException;
import com.Project.Devpulse.Exceptions.BadRequestException;
import com.Project.Devpulse.Exceptions.UnauthorizedException;
import com.Project.Devpulse.Models.Provider;
import com.Project.Devpulse.Models.RefreshToken;
import com.Project.Devpulse.Models.User;
import com.Project.Devpulse.Repositories.RefreshTokenRepository;
import com.Project.Devpulse.Repositories.UserRepository;
import com.Project.Devpulse.security.JwtService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final CookieService cookieService;

    @Value("${spring.security.jwt.refresh-token-cookie-name}")
    private String refreshCookieName;

    public void register(RegisterRequest req) {

        if (req.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BadRequestException("Password must be at most 72 bytes");
        }

        if (userRepository.existsByEmail(req.email())) {
            throw new ApiRequestException(HttpStatus.CONFLICT, "An account already exists for this email.");
        }

        User user = User.builder()
                .fullName(req.fullName())
                .email(req.email())
                .password(passwordEncoder.encode(req.password()))
                .active(true)
                .build();

        userRepository.save(user);
    }

    public LoginResponse login(String email, String password, HttpServletResponse response) {

        User user = userRepository.findByEmail(email).orElseThrow(() -> new UnauthorizedException("Incorrect email or password."));

        if (!user.isActive() || (user.getProvider() != null && user.getProvider() != Provider.LOCAL)
                || password.getBytes(StandardCharsets.UTF_8).length > 72
                || !passwordEncoder.matches(password, user.getPassword())) {
            throw new UnauthorizedException("Incorrect email or password.");
        }

        String accessToken = jwtService.generateJwtToken(user);

        RefreshToken refreshToken = refreshTokenService.create(user);

        cookieService.attachRefreshTokenToCookie(
                refreshToken.getJti(),
                response,
                (int) jwtService.getRefreshExpirationTime()
        );
        return new LoginResponse(
                accessToken,
                jwtService.getExpirationTime(),
                "Bearer"
        );
    }

    @Transactional
    public LoginResponse refresh(HttpServletRequest request, HttpServletResponse response) {

        String refreshTokenValue = extractRefreshToken(request);

        RefreshToken refreshToken = refreshTokenRepository.findByJti(refreshTokenValue).orElseThrow(UnauthorizedException::new);

        if (refreshToken.isRevoked()) {
            throw new UnauthorizedException();
        }

        if (refreshToken.getExpiresAt().isBefore(Instant.now())) {
            throw new UnauthorizedException();
        }

        User user = refreshToken.getUser();
        if (!user.isActive()) {
            throw new UnauthorizedException();
        }

        refreshToken.setRevoked(true);
        refreshTokenRepository.save(refreshToken);

        RefreshToken newRefreshToken = refreshTokenService.create(user);

        cookieService.attachRefreshTokenToCookie(
                newRefreshToken.getJti(),
                response,
                (int) jwtService.getRefreshExpirationTime()
        );

        String accessToken = jwtService.generateJwtToken(user);

        return new LoginResponse(accessToken, jwtService.getExpirationTime(), "Bearer");
    }

    @Transactional
    public void logout(HttpServletRequest request, HttpServletResponse response) {

        try {
            String refreshTokenValue = extractRefreshToken(request);

            refreshTokenRepository.findByJti(refreshTokenValue).ifPresent(token -> {token.setRevoked(true);
                refreshTokenRepository.save(token);});

        } catch (UnauthorizedException ignored) {

        }

        cookieService.clearRefreshCookie(response);
    }

    private String extractRefreshToken(
            HttpServletRequest request
    ) {

        if (request.getCookies() == null) {
            throw new UnauthorizedException();
        }

        for (Cookie cookie : request.getCookies()) {

            if (cookie.getName().equals(refreshCookieName)) {
                return cookie.getValue();
            }
        }

        throw new UnauthorizedException();
    }
}
