package com.certisafe;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.certisafe.Models.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AccountSettingsValidationTest {

    private Repos.Users users;
    private AccountController controller;
    private ObjectMapper mapper;
    private Jwt token;
    private User user;

    @BeforeEach
    void setUp() {
        users = mock(Repos.Users.class);

        controller = new AccountController(
                users,
                mock(Repos.Certificates.class),
                mock(Repos.Checklist.class),
                mock(Repos.Activities.class),
                mock(PasswordEncoder.class),
                mock(JwtEncoder.class),
                new ObjectMapper()
        );

        mapper = new ObjectMapper();
        token = Jwt.withTokenValue("test-token")
                .header("alg", "HS256")
                .subject("1")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();

        user = new User();
        user.id = 1L;
        user.settings = null;

        when(users.findById(1L)).thenReturn(Optional.of(user));
    }

    private JsonNode validSettings() throws Exception {
        return mapper.readTree("""
            {
              "privacy": {
                "publicVerification": false,
                "showIssuerPublicly": true,
                "hideCertificateId": false
              },
              "reminders": {
                "enabled": true,
                "windows": [30, 15, 7],
                "inApp": true,
                "email": false,
                "digest": "weekly"
              },
              "preferences": {
                "defaultView": "grid"
              }
            }
            """);
    }

    @Test
    void shouldSaveValidSettings() throws Exception {
        JsonNode settings = validSettings();

        JsonNode result = controller.saveSettings(token, settings);

        assertEquals(settings, result);
        assertEquals(settings.toString(), user.settings);
        verify(users).save(user);
    }

    @Test
    void shouldRejectInvalidSettingsStructure() throws Exception {
        JsonNode settings = mapper.readTree("{}");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.saveSettings(token, settings)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(users, never()).save(any());
    }

    @Test
    void shouldRejectInvalidPrivacyBoolean() throws Exception {
        JsonNode settings = validSettings();
        ((com.fasterxml.jackson.databind.node.ObjectNode) settings
                .path("privacy")).put("publicVerification", "yes");

        assertThrows(
                ResponseStatusException.class,
                () -> controller.saveSettings(token, settings)
        );

        verify(users, never()).save(any());
    }

    @Test
    void shouldRejectDuplicateReminderWindows() throws Exception {
        JsonNode settings = validSettings();
        ((com.fasterxml.jackson.databind.node.ObjectNode) settings
                .path("reminders")).putArray("windows")
                .add(30).add(30);

        assertThrows(
                ResponseStatusException.class,
                () -> controller.saveSettings(token, settings)
        );

        verify(users, never()).save(any());
    }

    @Test
    void shouldRejectUnsupportedReminderWindow() throws Exception {
        JsonNode settings = validSettings();
        ((com.fasterxml.jackson.databind.node.ObjectNode) settings
                .path("reminders")).putArray("windows")
                .add(10);

        assertThrows(
                ResponseStatusException.class,
                () -> controller.saveSettings(token, settings)
        );

        verify(users, never()).save(any());
    }

    @Test
    void shouldRejectInvalidDigest() throws Exception {
        JsonNode settings = validSettings();
        ((com.fasterxml.jackson.databind.node.ObjectNode) settings
                .path("reminders")).put("digest", "monthly");

        assertThrows(
                ResponseStatusException.class,
                () -> controller.saveSettings(token, settings)
        );

        verify(users, never()).save(any());
    }

    @Test
    void shouldRejectInvalidDefaultView() throws Exception {
        JsonNode settings = validSettings();
        ((com.fasterxml.jackson.databind.node.ObjectNode) settings
                .path("preferences")).put("defaultView", "table");

        assertThrows(
                ResponseStatusException.class,
                () -> controller.saveSettings(token, settings)
        );

        verify(users, never()).save(any());
    }
}
