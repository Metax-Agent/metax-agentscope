package com.agenthub.store.common;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public final class DateTimeUtils {

    public static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    public static final DateTimeFormatter DATE_TIME =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private DateTimeUtils() {
    }

    public static String date(LocalDate value) {
        return value == null ? null : value.format(DATE);
    }

    public static String dateTime(LocalDateTime value) {
        return value == null ? null : value.format(DATE_TIME);
    }

    public static String instant(Instant value) {
        return value == null ? null : value.toString();
    }
}
