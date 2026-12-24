package com.certisafe;
 
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.certisafe.Models.*;
import com.certisafe.Models.ChecklistItem;
import com.certisafe.Models.User;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

@RestController @RequestMapping("/api")
public class AccountController {
    static final String STRONG = "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}";
    static final String DEFAULTS = """
        {"privacy":{"publicVerification":false,"showIssuerPublicly":true,"hideCertificateId":false},
         "reminders":{"enabled":true,"windows":[30,15,7],"inApp":true,"email":false,"digest":"weekly"},
         "preferences":{"defaultView":"grid"}}""";
    record Register(@NotBlank String name, @NotBlank @Email String email, @NotNull @Pattern(regexp = STRONG) String password) {}
    record Login(@NotBlank String email, @NotBlank String password) {}
    record Profile(@NotBlank String name, @NotBlank @Email String email, String phone, String location, String about) {}
    record Password(@NotBlank String current, @NotNull @Pattern(regexp = STRONG) String next) {}

    private final Repos.Users users; private final Repos.Certificates certs; private final Repos.Checklist checklist;
    private final Repos.Activities activity; private final PasswordEncoder passwords; private final JwtEncoder jwt;
    private final ObjectMapper json;
    AccountController(Repos.Users u, Repos.Certificates c, Repos.Checklist l, Repos.Activities a,
                      PasswordEncoder p, JwtEncoder j, ObjectMapper m) {
        users = u; certs = c; checklist = l; activity = a; passwords = p; jwt = j; json = m;
    }
    private static ResponseStatusException error(HttpStatus s, String m) { return new ResponseStatusException(s, m); }
    private User me(Jwt t) { return users.findById(Long.valueOf(t.getSubject())).orElseThrow(() -> error(HttpStatus.UNAUTHORIZED, "Account not found")); }

    @PostMapping("/auth/register") @Transactional Map<String, Object> register(@Valid @RequestBody Register r) {
        String email = r.email().trim().toLowerCase();
        if (users.findByEmail(email).isPresent()) throw error(HttpStatus.CONFLICT, "An account with this email already exists.");
        var u = new User();
        u.name = r.name().trim(); u.email = email; u.passwordHash = passwords.encode(r.password()); u.settings = DEFAULTS;
        users.save(u);
        for (String label : List.of("Secondary school certificate (10th)", "Higher secondary certificate (12th)",
                "Degree or provisional certificate", "Semester mark sheets", "Transfer certificate", "Community certificate",
                "Government ID proof", "Internship completion letter", "Professional certification", "Resume or CV")) {
            var i = new ChecklistItem();
            i.userId = u.id; i.label = label;
            checklist.save(i);
        }
        return session(u);
    }
    @PostMapping("/auth/login") Map<String, Object> login(@Valid @RequestBody Login l) {
        var u = users.findByEmail(l.email().trim().toLowerCase())
            .filter(x -> passwords.matches(l.password(), x.passwordHash))
            .orElseThrow(() -> error(HttpStatus.UNAUTHORIZED, "Email or password is incorrect."));
        return session(u);
    }
    private Map<String, Object> session(User u) {
        var claims = JwtClaimsSet.builder().subject(u.id.toString()).claim("role", u.role)
            .issuedAt(Instant.now()).expiresAt(Instant.now().plus(Duration.ofHours(8))).build();
        var t = jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims));
        return Map.of("token", t.getTokenValue(), "user", u);
    }
    @GetMapping("/users/me") User profile(@AuthenticationPrincipal Jwt t) { return me(t); }
    @PutMapping("/users/me") User update(@AuthenticationPrincipal Jwt t, @Valid @RequestBody Profile p) {
        var u = me(t);
        String email = p.email().trim().toLowerCase();
        if (users.findByEmail(email).filter(x -> !x.id.equals(u.id)).isPresent())
            throw error(HttpStatus.CONFLICT, "Another account already uses this email.");
        u.name = p.name(); u.email = email; u.phone = p.phone(); u.location = p.location(); u.about = p.about();
        return users.save(u);
    }
    @PutMapping("/users/me/password") void password(@AuthenticationPrincipal Jwt t, @Valid @RequestBody Password p) {
        var u = me(t);
        if (!passwords.matches(p.current(), u.passwordHash)) throw error(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        u.passwordHash = passwords.encode(p.next());
        users.save(u);
    }
    @DeleteMapping("/users/me") @Transactional void delete(@AuthenticationPrincipal Jwt t) {
        var u = me(t);
        certs.deleteAll(certs.findByUserIdOrderByCreatedAtDesc(u.id));
        checklist.deleteAll(checklist.findByUserId(u.id));
        activity.deleteAll(activity.findByUserId(u.id));
        users.delete(u);
    }
    @GetMapping("/settings")
JsonNode settings(@AuthenticationPrincipal Jwt t) throws Exception {
    var u = me(t);
    return json.readTree(u.settings == null ? DEFAULTS : u.settings);
}

@PutMapping("/settings")
JsonNode saveSettings(@AuthenticationPrincipal Jwt t, @RequestBody JsonNode body) {
    var u = me(t);

    if (!body.isObject()
            || !body.path("privacy").isObject()
            || !body.path("reminders").isObject()
            || !body.path("preferences").isObject()) {
        throw error(HttpStatus.BAD_REQUEST, "Invalid settings structure.");
    }

    JsonNode privacy = body.path("privacy");
    for (String key : List.of("publicVerification", "showIssuerPublicly", "hideCertificateId")) {
        if (!privacy.path(key).isBoolean()) {
            throw error(HttpStatus.BAD_REQUEST, "Invalid privacy setting: " + key);
        }
    }

    JsonNode reminders = body.path("reminders");
    for (String key : List.of("enabled", "inApp", "email")) {
        if (!reminders.path(key).isBoolean()) {
            throw error(HttpStatus.BAD_REQUEST, "Invalid reminder setting: " + key);
        }
    }

    JsonNode windows = reminders.path("windows");
    if (!windows.isArray()) {
        throw error(HttpStatus.BAD_REQUEST, "Reminder windows must be an array.");
    }

    Set<Integer> allowedWindows = Set.of(7, 15, 30);
    Set<Integer> selectedWindows = new HashSet<>();

    for (JsonNode window : windows) {
        if (!window.canConvertToInt()
                || !allowedWindows.contains(window.intValue())
                || !selectedWindows.add(window.intValue())) {
            throw error(HttpStatus.BAD_REQUEST, "Reminder windows must contain unique values from 7, 15 and 30.");
        }
    }

    String digest = reminders.path("digest").asText("");
    if (!Set.of("daily", "weekly", "expiry").contains(digest)) {
        throw error(HttpStatus.BAD_REQUEST, "Invalid reminder digest.");
    }

    String defaultView = body.path("preferences").path("defaultView").asText("");
    if (!Set.of("grid", "list").contains(defaultView)) {
        throw error(HttpStatus.BAD_REQUEST, "Default view must be grid or list.");
    }

    u.settings = body.toString();
    users.save(u);
    return body;
}
}
