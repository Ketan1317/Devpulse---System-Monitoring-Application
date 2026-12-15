package com.Project.Devpulse.Services;

import com.Project.Devpulse.Models.Provider;
import com.Project.Devpulse.Models.User;
import com.Project.Devpulse.Repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class OAuthAccountService {

    private final UserRepository users;

    public Optional<User> findLinked(Provider provider, String subject) {
        return users.findByProviderAndProviderSubject(provider, subject);
    }

    @Transactional
    public User registerOrLink(Provider provider, String subject, String verifiedEmail, String name, String avatar) {
        var existing = users.findByEmailForUpdate(verifiedEmail);
        if (existing.isPresent()) {
            User user = existing.get();
            if (user.getProvider() != provider
                    || (user.getProviderSubject() != null && !subject.equals(user.getProviderSubject()))) {
                throw new OAuth2AuthenticationException("account_conflict");
            }
            if (!user.isActive()) {
                throw new OAuth2AuthenticationException("account_inactive");
            }
            user.setProviderSubject(subject);
            return user;
        }

        String fullName = name == null || name.isBlank() ? verifiedEmail : name;
        return users.save(User.builder()
                .provider(provider)
                .providerSubject(subject)
                .email(verifiedEmail)
                .fullName(fullName.substring(0, Math.min(fullName.length(), 100)))
                .avatarUrl(avatar)
                .password("!")
                .build());
    }
}
