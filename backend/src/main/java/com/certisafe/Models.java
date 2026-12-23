package com.certisafe;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;

public class Models {
    @Entity(name = "User") @Table(name = "users")
    public static class User {
        @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
        @Column(unique = true, nullable = false) public String email;
        public String name, phone = "", location = "", about = "";
        @JsonIgnore public String passwordHash, role = "user";
        @JsonIgnore @Column(length = 4000) public String settings;
        public Instant createdAt = Instant.now();
    }
    @Entity(name = "Certificate")
    public static class Certificate {
        @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
        @JsonIgnore public Long userId;
        public String name, holder, issuer, category, issueDate, expiryDate, certificateId;
        @Column(length = 2000) public String description;
        public boolean noExpiry;
        // Legacy columns kept in schema so existing MySQL records are never dropped or altered destructively.
        @JsonIgnore public String verifyCode;
        @JsonIgnore public String status = "saved", note = "", fileName, fileType;
        @JsonIgnore public long fileSize;
        @JsonIgnore @Lob @Basic(fetch = FetchType.LAZY) @Column(columnDefinition = "LONGBLOB") public byte[] fileData;
        @JsonIgnore public Instant submittedAt, verifiedAt;
        public Instant createdAt = Instant.now(), updatedAt = Instant.now();

        public Map<String, Object> getFile() {
            return fileName == null ? null : Map.of("name", fileName, "type", fileType, "size", fileSize, "persisted", true);
        }
    }
    @Entity(name = "ChecklistItem")
    public static class ChecklistItem {
        @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
        @JsonIgnore public Long userId;
        public String label;
        public boolean custom, available;
    }
    @Entity(name = "Activity")
    public static class Activity {
        @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
        @JsonIgnore public Long userId;
        public String type, message;
        public Instant at = Instant.now();
    }
}
