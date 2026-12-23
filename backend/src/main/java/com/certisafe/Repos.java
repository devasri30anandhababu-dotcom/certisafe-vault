package com.certisafe;

import com.certisafe.Models.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public class Repos {
    public interface Users extends JpaRepository<User, Long> { Optional<User> findByEmail(String email); }
    public interface Certificates extends JpaRepository<Certificate, Long> {
        List<Certificate> findByUserIdOrderByCreatedAtDesc(Long userId);
        Optional<Certificate> findByIdAndUserId(Long id, Long userId);
    }
    public interface Checklist extends JpaRepository<ChecklistItem, Long> {
        List<ChecklistItem> findByUserId(Long userId);
        Optional<ChecklistItem> findByIdAndUserId(Long id, Long userId);
    }
    public interface Activities extends JpaRepository<Activity, Long> {
        List<Activity> findTop40ByUserIdOrderByAtDesc(Long userId);
        List<Activity> findByUserId(Long userId);
    }
}
