package com.certisafe;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.*;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminSeeder {
    @Bean CommandLineRunner seed(Repos.Users users, PasswordEncoder enc, @Value("${app.admin-password}") String password) {
        return args -> {
            if (users.findByEmail("admin@certisafe.app").isPresent()) return;
            var u = new Models.User();
            u.name = "Admin"; u.email = "admin@certisafe.app"; u.role = "admin";
            u.passwordHash = enc.encode(password); u.settings = AccountController.DEFAULTS;
            users.save(u);
        };
    }
}
