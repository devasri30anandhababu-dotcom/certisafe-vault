package com.certisafe;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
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
    "spring.datasource.url=jdbc:h2:mem:certisafe_checklist_activity_test;DB_CLOSE_DELAY=-1"
})
class ChecklistActivityIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    private String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }

    private String registerAndGetToken(String name, String email) throws Exception {
        String response = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "name", name,
                    "email", email,
                    "password", "StrongPass1"
                ))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }

    @Test
    void checklistCrudWorksAndIsolatesUsers() throws Exception {
        String tokenA = registerAndGetToken("Check A", uniqueEmail("chka"));
        String tokenB = registerAndGetToken("Check B", uniqueEmail("chkb"));

        String created = mockMvc.perform(post("/api/checklist")
                .header("Authorization", "Bearer " + tokenA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("label", "Passport Copy", "available", false))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.label").value("Passport Copy"))
            .andExpect(jsonPath("$.custom").value(true))
            .andExpect(jsonPath("$.available").value(false))
            .andReturn().getResponse().getContentAsString();

        long itemId = objectMapper.readTree(created).get("id").asLong();

        // User A toggles availability
        mockMvc.perform(put("/api/checklist/" + itemId)
                .header("Authorization", "Bearer " + tokenA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("label", "Passport Copy", "available", true))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.available").value(true));

        // User B cannot update or delete User A's checklist item
        mockMvc.perform(put("/api/checklist/" + itemId)
                .header("Authorization", "Bearer " + tokenB)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("label", "Tampered", "available", false))))
            .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/checklist/" + itemId)
                .header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isNotFound());

        // User A deletes item
        mockMvc.perform(delete("/api/checklist/" + itemId)
                .header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk());
    }

    @Test
    void activityRecordsCertificateLifecycleAndRemainsPrivate() throws Exception {
        String tokenA = registerAndGetToken("Act A", uniqueEmail("acta"));
        String tokenB = registerAndGetToken("Act B", uniqueEmail("actb"));

        String created = mockMvc.perform(post("/api/certificates")
                .header("Authorization", "Bearer " + tokenA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "name", "Activity Cert",
                    "holder", "Act A",
                    "issuer", "Test Org",
                    "category", "Course",
                    "issueDate", "2025-02-01",
                    "certificateId", "ACT-001",
                    "description", "",
                    "noExpiry", true
                ))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        long certId = objectMapper.readTree(created).get("id").asLong();

        mockMvc.perform(delete("/api/certificates/" + certId)
                .header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/activity").header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(2))));

        // User B sees no activity from User A
        mockMvc.perform(get("/api/activity").header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(0)));
    }
}
