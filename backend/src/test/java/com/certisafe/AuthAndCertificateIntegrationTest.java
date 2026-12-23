package com.certisafe;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "spring.profiles.active=h2",
    "spring.datasource.url=jdbc:h2:mem:certisafe_auth_cert_test;DB_CLOSE_DELAY=-1"
})
class AuthAndCertificateIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    private String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }

    private String registerAndGetToken(String name, String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
            "name", name,
            "email", email,
            "password", password
        ));
        String response = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value(email.toLowerCase()))
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }

    private long createCertificate(String token, String name, String certId, String issuer) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
            "name", name,
            "holder", "Test Holder",
            "issuer", issuer,
            "category", "Course",
            "issueDate", "2025-01-15",
            "certificateId", certId,
            "description", "Integration test certificate",
            "noExpiry", true
        ));
        String response = mockMvc.perform(post("/api/certificates")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.name").value(name))
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asLong();
    }

    @Test
    void registerCreatesUserWithDefaultChecklistAndRejectsDuplicateEmail() throws Exception {
        String email = uniqueEmail("reg");
        String token = registerAndGetToken("Alice", email, "StrongPass1");

        // 10 default checklist items created on registration
        mockMvc.perform(get("/api/checklist").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(10)));

        // Duplicate email rejected with 409 Conflict (case-insensitive)
        String dupBody = objectMapper.writeValueAsString(Map.of(
            "name", "Alice Dup",
            "email", email.toUpperCase(),
            "password", "StrongPass1"
        ));
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(dupBody))
            .andExpect(status().isConflict());
    }

    @Test
    void loginSucceedsWithValidCredentialsAndRejectsInvalidCredentials() throws Exception {
        String email = uniqueEmail("login");
        registerAndGetToken("Bob", email, "StrongPass1");

        // Valid login
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "StrongPass1"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value(email));

        // Wrong password
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "WrongPass1"))))
            .andExpect(status().isUnauthorized());

        // Unknown email
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", uniqueEmail("missing"), "password", "StrongPass1"))))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointsReturn401WithoutValidJwt() throws Exception {
        String[] endpoints = {
            "/api/users/me",
            "/api/certificates",
            "/api/checklist",
            "/api/settings",
            "/api/activity"
        };
        for (String endpoint : endpoints) {
            mockMvc.perform(get(endpoint))
                .andExpect(status().isUnauthorized());
            mockMvc.perform(get(endpoint).header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());
        }
    }

    @Test
    void certificateCrudAndValidationWorkCorrectly() throws Exception {
        String token = registerAndGetToken("Carol", uniqueEmail("crud"), "StrongPass1");

        // Create
        long id = createCertificate(token, "Cloud Foundations", "CF-001", "Test Academy");

        // Read list & single
        mockMvc.perform(get("/api/certificates").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].certificateId").value("CF-001"));

        mockMvc.perform(get("/api/certificates/" + id).header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Cloud Foundations"));

        // Duplicate certificateId + issuer rejected with 409
        String dupBody = objectMapper.writeValueAsString(Map.of(
            "name", "Duplicate Cert",
            "holder", "Carol",
            "issuer", "Test Academy",
            "category", "Course",
            "issueDate", "2025-01-15",
            "certificateId", "cf-001",
            "description", "",
            "noExpiry", true
        ));
        mockMvc.perform(post("/api/certificates")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(dupBody))
            .andExpect(status().isConflict());

        // Expiry date before issue date rejected with 400
        String badDatesBody = objectMapper.writeValueAsString(Map.of(
            "name", "Bad Dates",
            "holder", "Carol",
            "issuer", "Other Org",
            "category", "Course",
            "issueDate", "2025-06-01",
            "expiryDate", "2025-01-01",
            "certificateId", "BD-001",
            "description", "",
            "noExpiry", false
        ));
        mockMvc.perform(post("/api/certificates")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(badDatesBody))
            .andExpect(status().isBadRequest());

        // Update
        String updateBody = objectMapper.writeValueAsString(Map.of(
            "name", "Cloud Foundations v2",
            "holder", "Carol",
            "issuer", "Test Academy",
            "category", "Professional",
            "issueDate", "2025-01-15",
            "certificateId", "CF-001",
            "description", "Updated notes",
            "noExpiry", true
        ));
        mockMvc.perform(put("/api/certificates/" + id)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateBody))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Cloud Foundations v2"))
            .andExpect(jsonPath("$.category").value("Professional"));

        // Delete
        mockMvc.perform(delete("/api/certificates/" + id).header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/certificates/" + id).header("Authorization", "Bearer " + token))
            .andExpect(status().isNotFound());
    }

    @Test
    void fileUploadValidatesMagicBytesAndSupportsPdfAndPngDownload() throws Exception {
        String token = registerAndGetToken("Dave", uniqueEmail("file"), "StrongPass1");
        long id = createCertificate(token, "Upload Test Cert", "UP-001", "Upload Org");

        // Spoofed content claiming to be PDF rejected with 400
        MockMultipartFile spoofed = new MockMultipartFile(
            "file", "fake.pdf", "application/pdf", "NOT A REAL PDF FILE".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/certificates/" + id + "/file")
                .file(spoofed)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isBadRequest());

        // Valid PDF accepted and downloaded with exact bytes
        byte[] pdfBytes = "%PDF-1.4\n%test\n%%EOF".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile validPdf = new MockMultipartFile("file", "cert.pdf", "application/pdf", pdfBytes);
        mockMvc.perform(multipart("/api/certificates/" + id + "/file")
                .file(validPdf)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.file.name").value("cert.pdf"))
            .andExpect(jsonPath("$.file.type").value("application/pdf"));

        mockMvc.perform(get("/api/certificates/" + id + "/file").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_PDF))
            .andExpect(content().bytes(pdfBytes));

        // Valid PNG replaces file cleanly
        byte[] pngBytes = new byte[] { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00 };
        MockMultipartFile validPng = new MockMultipartFile("file", "cert.png", "image/png", pngBytes);
        mockMvc.perform(multipart("/api/certificates/" + id + "/file")
                .file(validPng)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.file.type").value("image/png"));

        mockMvc.perform(get("/api/certificates/" + id + "/file").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.IMAGE_PNG))
            .andExpect(content().bytes(pngBytes));
    }

    @Test
    void usersCannotAccessModifyOrDeleteAnotherUsersCertificates() throws Exception {
        String tokenA = registerAndGetToken("User A", uniqueEmail("isoa"), "StrongPass1");
        String tokenB = registerAndGetToken("User B", uniqueEmail("isob"), "StrongPass1");

        long certIdA = createCertificate(tokenA, "Private Cert A", "ISO-001", "Org A");
        byte[] pdfBytes = "%PDF-1.4\n%private\n%%EOF".getBytes(StandardCharsets.US_ASCII);
        mockMvc.perform(multipart("/api/certificates/" + certIdA + "/file")
                .file(new MockMultipartFile("file", "private.pdf", "application/pdf", pdfBytes))
                .header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk());

        // User B list is empty
        mockMvc.perform(get("/api/certificates").header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(0)));

        // User B cannot GET, download, PUT, or DELETE User A's certificate
        mockMvc.perform(get("/api/certificates/" + certIdA).header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/certificates/" + certIdA + "/file").header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isNotFound());

        String updateBody = objectMapper.writeValueAsString(Map.of(
            "name", "Hacked",
            "holder", "User B",
            "issuer", "Org A",
            "category", "Course",
            "issueDate", "2025-01-15",
            "certificateId", "ISO-001",
            "description", "",
            "noExpiry", true
        ));
        mockMvc.perform(put("/api/certificates/" + certIdA)
                .header("Authorization", "Bearer " + tokenB)
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateBody))
            .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/certificates/" + certIdA).header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isNotFound());

        // User A's certificate is still intact
        mockMvc.perform(get("/api/certificates/" + certIdA).header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Private Cert A"));
    }
}
