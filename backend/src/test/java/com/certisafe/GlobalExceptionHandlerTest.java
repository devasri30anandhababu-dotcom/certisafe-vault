package com.certisafe;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "spring.profiles.active=h2",
    "spring.datasource.url=jdbc:h2:mem:certisafe_exc_test;DB_CLOSE_DELAY=-1"
})
class GlobalExceptionHandlerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    @RestController
    static class FailingTestController {
        @GetMapping("/test/too-large")
        void tooLarge() { throw new MaxUploadSizeExceededException(5L * 1024 * 1024); }

        @GetMapping("/test/boom")
        void boom() { throw new RuntimeException("sensitive internal detail"); }
    }

    @Test
    void validationErrorReturnsStructured400() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"\",\"email\":\"not-an-email\",\"password\":\"weak\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(jsonPath("$.error").value("Bad Request"))
            .andExpect(jsonPath("$.timestamp").exists())
            .andExpect(jsonPath("$.message").isNotEmpty())
            .andExpect(jsonPath("$.fieldErrors.name").exists())
            .andExpect(jsonPath("$.fieldErrors.email").exists())
            .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void malformedJsonReturnsStructured400() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{bad-json"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(jsonPath("$.error").value("Bad Request"))
            .andExpect(jsonPath("$.message").value("Malformed JSON request body."));
    }

    @Test
    void responseStatusExceptionPreservesStatusAndMessage() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"nobody@example.com\",\"password\":\"WrongPass1\"}"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.status").value(401))
            .andExpect(jsonPath("$.error").value("Unauthorized"))
            .andExpect(jsonPath("$.message").value("Email or password is incorrect."));
    }

    @Test
    void oversizedUploadReturnsStructured413() throws Exception {
        MockMvc standalone = MockMvcBuilders.standaloneSetup(new FailingTestController())
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();
        standalone.perform(get("/test/too-large"))
            .andExpect(status().isPayloadTooLarge())
            .andExpect(jsonPath("$.status").value(413))
            .andExpect(jsonPath("$.error").value("Payload Too Large"))
            .andExpect(jsonPath("$.message").value("File size exceeds the 5 MB upload limit."));
    }

    @Test
    void unexpectedExceptionReturnsSafeStructured500() throws Exception {
        MockMvc standalone = MockMvcBuilders.standaloneSetup(new FailingTestController())
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();
        standalone.perform(get("/test/boom"))
            .andExpect(status().isInternalServerError())
            .andExpect(jsonPath("$.status").value(500))
            .andExpect(jsonPath("$.error").value("Internal Server Error"))
            .andExpect(jsonPath("$.message").value("An unexpected server error occurred. Please try again later."));
    }

    @Test
    void registerLoginAndAuthGuardStillWork() throws Exception {
        String registerRes = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Dhivya Test\",\"email\":\"dhivya.test@example.com\",\"password\":\"StrongPass1\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andReturn().getResponse().getContentAsString();

        String token = objectMapper.readValue(registerRes, Map.class).get("token").toString();

        // Duplicate email returns structured 409
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Dhivya Dup\",\"email\":\"dhivya.test@example.com\",\"password\":\"StrongPass1\"}"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.status").value(409));

        // Protected endpoint without JWT stays 401
        mockMvc.perform(get("/api/certificates"))
            .andExpect(status().isUnauthorized());

        // Protected endpoint with JWT succeeds
        mockMvc.perform(get("/api/certificates").header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());
    }
}
