package com.agenthub.store.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@Data
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Jwt jwt = new Jwt();
    private final Cors cors = new Cors();
    private final RateLimit rateLimit = new RateLimit();
    private final Demo demo = new Demo();

    @Data
    public static class Jwt {
        private String secret;
        private long expirationMinutes = 120;
        private String issuer = "metax-agentscope";
    }

    @Data
    public static class Cors {
        private List<String> allowedOrigins = new ArrayList<>();
    }

    @Data
    public static class RateLimit {
        private boolean enabled = true;
        private int publicPerMinute = 6000;
        private int authPerMinute = 30;
    }

    @Data
    public static class Demo {
        private boolean seedEnabled = true;
        private String adminPassword = "Admin@123456";
        private String userPassword = "Demo@123456";
    }
}
