package com.certisafe;

import com.certisafe.Models.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.IOException;
import java.time.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController @RequestMapping("/api") @Transactional
public class VaultController {
    record Cert(@NotBlank String name, String holder, @NotBlank String issuer,
                @NotNull @Pattern(regexp = "Academic|Professional|Course|Government ID|Achievement|Other") String category,
                @NotNull @PastOrPresent LocalDate issueDate, LocalDate expiryDate, @NotBlank String certificateId,
                @Size(max = 2000) String description, boolean noExpiry) {}
    record Item(@NotBlank String label, boolean available) {}

    private final Repos.Certificates certs; private final Repos.Checklist checklist;
    private final Repos.Activities activity;
    VaultController(Repos.Certificates c, Repos.Checklist l, Repos.Activities a) {
        certs = c; checklist = l; activity = a;
    }
    private static ResponseStatusException error(HttpStatus s, String m) { return new ResponseStatusException(s, m); }
    private static Long uid(Jwt t) { return Long.valueOf(t.getSubject()); }
    private Certificate own(Jwt t, Long id) { return certs.findByIdAndUserId(id, uid(t)).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "This certificate no longer exists.")); }
    private void log(Long userId, String type, String message) {
        var a = new Activity();
        a.userId = userId; a.type = type; a.message = message;
        activity.save(a);
    }
    private Certificate fill(Certificate c, Cert v) {
        if (v.expiryDate() != null && v.expiryDate().isBefore(v.issueDate()))
            throw error(HttpStatus.BAD_REQUEST, "Expiry date must be after the issue date.");
        boolean duplicate = certs.findByUserIdOrderByCreatedAtDesc(c.userId).stream().anyMatch(x -> !x.id.equals(c.id)
            && x.certificateId.equalsIgnoreCase(v.certificateId().trim()) && x.issuer.equalsIgnoreCase(v.issuer().trim()));
        if (duplicate) throw error(HttpStatus.CONFLICT, "You already saved a certificate with this ID from this issuer.");
        c.name = v.name().trim(); c.holder = v.holder(); c.issuer = v.issuer().trim(); c.category = v.category();
        c.issueDate = v.issueDate().toString(); c.expiryDate = v.expiryDate() == null ? "" : v.expiryDate().toString();
        c.certificateId = v.certificateId().trim(); c.description = v.description();
        c.noExpiry = v.expiryDate() == null && v.noExpiry(); c.updatedAt = Instant.now();
        return c;
    }

    @GetMapping("/certificates/summary") Map<String, Object> summary(@AuthenticationPrincipal Jwt t) {
        List<Certificate> all = certs.findByUserIdOrderByCreatedAtDesc(uid(t));
        LocalDate today = LocalDate.now();
        long expired = 0;
        long expiringSoon = 0;
        Map<String, Long> byCategory = new TreeMap<>();
        for (Certificate c : all) {
            if (c.category != null && !c.category.isBlank()) {
                byCategory.merge(c.category, 1L, Long::sum);
            }
            if (c.expiryDate != null && !c.expiryDate.isBlank()) {
                try {
                    LocalDate exp = LocalDate.parse(c.expiryDate);
                    if (exp.isBefore(today)) expired++;
                    else if (!exp.isAfter(today.plusDays(30))) expiringSoon++;
                } catch (Exception ignored) { /* skip unparseable legacy date */ }
            }
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("total", all.size());
        res.put("categories", byCategory.size());
        res.put("byCategory", byCategory);
        res.put("expiringSoon", expiringSoon);
        res.put("expired", expired);
        return res;
    }

    @GetMapping("/certificates") List<Certificate> list(@AuthenticationPrincipal Jwt t) { return certs.findByUserIdOrderByCreatedAtDesc(uid(t)); }
    @GetMapping("/certificates/{id}") Certificate one(@AuthenticationPrincipal Jwt t, @PathVariable Long id) { return own(t, id); }
    @PostMapping("/certificates") Certificate create(@AuthenticationPrincipal Jwt t, @Valid @RequestBody Cert v) {
        var c = new Certificate();
        c.userId = uid(t);
        certs.save(fill(c, v));
        log(c.userId, "upload", "Saved " + c.name);
        return c;
    }
    @PutMapping("/certificates/{id}") Certificate update(@AuthenticationPrincipal Jwt t, @PathVariable Long id, @Valid @RequestBody Cert v) {
        var c = fill(own(t, id), v);
        log(c.userId, "edit", "Updated " + c.name);
        return c;
    }
    @DeleteMapping("/certificates/{id}") void delete(@AuthenticationPrincipal Jwt t, @PathVariable Long id) {
        var c = own(t, id);
        certs.delete(c);
        log(c.userId, "delete", "Deleted " + c.name);
    }
    @PostMapping("/certificates/{id}/file") Certificate upload(@AuthenticationPrincipal Jwt t, @PathVariable Long id,
                                                               @RequestParam("file") MultipartFile file) throws IOException {
        var c = own(t, id);
        byte[] data = file.getBytes();
        // Type is decided from the first bytes, not from what the client claims.
        String type = data.length < 4 ? null
            : data[0] == '%' && data[1] == 'P' && data[2] == 'D' && data[3] == 'F' ? "application/pdf"
            : data[0] == (byte) 0x89 && data[1] == 'P' && data[2] == 'N' && data[3] == 'G' ? "image/png"
            : data[0] == (byte) 0xFF && data[1] == (byte) 0xD8 ? "image/jpeg" : null;
        if (type == null) throw error(HttpStatus.BAD_REQUEST, "Attach a PDF, JPG or PNG file.");
        c.fileData = data; c.fileType = type; c.fileSize = data.length;
        c.fileName = Objects.requireNonNullElse(file.getOriginalFilename(), "certificate");
        c.updatedAt = Instant.now();
        return c;
    }
    @GetMapping("/certificates/{id}/file") ResponseEntity<byte[]> download(@AuthenticationPrincipal Jwt t, @PathVariable Long id) {
        var c = own(t, id);
        if (c.fileData == null) throw error(HttpStatus.NOT_FOUND, "No file attached.");
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(c.fileType)).body(c.fileData);
    }
    @GetMapping("/checklist") List<ChecklistItem> items(@AuthenticationPrincipal Jwt t) { return checklist.findByUserId(uid(t)); }
    @PostMapping("/checklist") ChecklistItem add(@AuthenticationPrincipal Jwt t, @Valid @RequestBody Item v) {
        var i = new ChecklistItem();
        i.userId = uid(t); i.label = v.label(); i.available = v.available(); i.custom = true;
        return checklist.save(i);
    }
    private ChecklistItem item(Jwt t, Long id) { return checklist.findByIdAndUserId(id, uid(t)).orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Item not found")); }
    @PutMapping("/checklist/{id}") ChecklistItem edit(@AuthenticationPrincipal Jwt t, @PathVariable Long id, @Valid @RequestBody Item v) {
        var i = item(t, id);
        i.label = v.label(); i.available = v.available();
        return i;
    }
    @DeleteMapping("/checklist/{id}") void remove(@AuthenticationPrincipal Jwt t, @PathVariable Long id) { checklist.delete(item(t, id)); }
    @GetMapping("/activity") List<Activity> history(@AuthenticationPrincipal Jwt t) { return activity.findTop40ByUserIdOrderByAtDesc(uid(t)); }
}
