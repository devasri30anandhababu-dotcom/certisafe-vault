package com.certisafe;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "spring.profiles.active=h2",
    "spring.datasource.url=jdbc:h2:mem:certisafe_account_lifecycle_test;DB_CLOSE_DELAY=-1"
})
class AccountLifecycleIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    private String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }

    private String registerAndGetToken(String name, String email, String password) throws Exception {
        String response = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "name", name,
                    "email", email,
                    "password", password
                ))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }

    @Test
    void profileUpdateSavesFieldsAndRejectsEmailCollision() throws Exception {
        String emailA = uniqueEmail("profA");
        String emailB = uniqueEmail("profB");
        String tokenA = registerAndGetToken("User A", emailA, "StrongPass1");
        registerAndGetToken("User B", emailB, "StrongPass1");

        mockMvc.perform(put("/api/users/me")
                .header("Authorization", "Bearer " + tokenA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "name", "User A Updated",
                    "email", emailA,
                    "phone", "+91 9876543210",
                    "location", "Chennai",
                    "about", "IT Student"
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("User A Updated"))
            .andExpect(jsonPath("$.phone").value("+91 9876543210"))
            .andExpect(jsonPath("$.location").value("Chennai"))
            .andExpect(jsonPath("$.about").value("IT Student"));

        // Trying to take User B's email returns 409 Conflict
        mockMvc.perform(put("/api/users/me")
                .header("Authorization", "Bearer " + tokenA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "name", "User A Updated",
                    "email", emailB,
                    "phone", "",
                    "location", "",
                    "about", ""
                ))))
            .andExpect(status().isConflict());
    }

    @Test
    void passwordChangeValidatesCurrentPasswordAndAllowsNewLogin() throws Exception {
        String email = uniqueEmail("pwd");
        String token = registerAndGetToken("Password User", email, "OldPass123");

        // Wrong current password rejected
        mockMvc.perform(put("/api/users/me/password")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "current", "WrongPass1",
                    "next", "NewPass456"
                ))))
            .andExpect(status().isBadRequest());

        // Valid change succeeds
        mockMvc.perform(put("/api/users/me/password")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "current", "OldPass123",
                    "next", "NewPass456"
                ))))
            .andExpect(status().isOk());

        // Old password fails, new password succeeds
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "OldPass123"))))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "NewPass456"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void deleteAccountRemovesUserAndAssociatedData() throws Exception {
        String email = uniqueEmail("del");
        String token = registerAndGetToken("Delete Me", email, "StrongPass1");

        mockMvc.perform(post("/api/certificates")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "name", "Temp Cert",
                    "holder", "Delete Me",
                    "issuer", "Org",
                    "category", "Course",
                    "issueDate", "2025-01-10",
                    "certificateId", "DEL-001",
                    "description", "",
                    "noExpiry", true
                ))))
            .andExpect(status().isOk());

        mockMvc.perform(delete("/api/users/me").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());

        // Existing JWT no longer resolves to a user
        mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized());

        // Login with deleted credentials fails
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "StrongPass1"))))
            .andExpect(status().isUnauthorized());
    }
}
