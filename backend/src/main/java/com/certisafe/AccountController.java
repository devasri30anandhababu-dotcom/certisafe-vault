package com.certisafe;
 
import com.certisafe.Models.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;  
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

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
        u.name = p.name().trim(); u.email = email; u.phone = p.phone() == null ? "" : p.phone().trim(); u.location = p.location() == null ? "" : p.location().trim(); u.about = p.about() == null ? "" : p.about().trim();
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
    @GetMapping("/settings") JsonNode settings(@AuthenticationPrincipal Jwt t) throws Exception { return json.readTree(me(t).settings == null ? DEFAULTS : me(t).settings); }
    @PutMapping("/settings") JsonNode saveSettings(@AuthenticationPrincipal Jwt t, @RequestBody JsonNode body) {
        var u = me(t);
        u.settings = body.toString();
        users.save(u);
        return body;
    }
}
