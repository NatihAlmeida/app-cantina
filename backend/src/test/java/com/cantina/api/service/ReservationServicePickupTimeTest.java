package com.cantina.api.service;

import com.cantina.api.exception.BusinessRuleException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class ReservationServicePickupTimeTest {

    @Autowired
    ReservationService reservationService;

    @Test
    void aceitaSomenteOsSeteHorariosDeMeiaEmMeiaHora() {
        List<LocalTime> allowed = List.of(
            LocalTime.of(18, 0),
            LocalTime.of(18, 30),
            LocalTime.of(19, 0),
            LocalTime.of(19, 30),
            LocalTime.of(20, 0),
            LocalTime.of(20, 30),
            LocalTime.of(21, 0)
        );

        assertThat(reservationService.pickupSlots()).containsExactlyElementsOf(allowed);
        allowed.forEach(time ->
            assertThatCode(() -> reservationService.validatePickupWindow(time))
                .doesNotThrowAnyException());
    }

    @Test
    void permiteReservaAteAsQuatorzeHorasInclusive() {
        LocalDate pickupDate = LocalDate.of(2026, 11, 12);
        ZoneId zone = ZoneId.of("America/Sao_Paulo");

        ZonedDateTime beforeDeadline = pickupDate.atTime(13, 59).atZone(zone);
        ZonedDateTime exactlyAtDeadline = pickupDate.atTime(14, 0).atZone(zone);
        ZonedDateTime afterDeadline = pickupDate.atTime(14, 1).atZone(zone);

        assertThatCode(() -> reservationService.validateDeadline(pickupDate, beforeDeadline))
            .doesNotThrowAnyException();
        assertThatCode(() -> reservationService.validateDeadline(pickupDate, exactlyAtDeadline))
            .doesNotThrowAnyException();
        assertThatThrownBy(() -> reservationService.validateDeadline(pickupDate, afterDeadline))
            .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void rejeitaHorariosForaDaFaixaOuForaDosIntervalos() {
        List<LocalTime> rejected = List.of(
            LocalTime.of(17, 59),
            LocalTime.of(18, 15),
            LocalTime.of(19, 10),
            LocalTime.of(20, 45),
            LocalTime.of(21, 1),
            LocalTime.of(21, 30),
            LocalTime.of(18, 0, 1)
        );

        rejected.forEach(time ->
            assertThatThrownBy(() -> reservationService.validatePickupWindow(time))
                .isInstanceOf(BusinessRuleException.class));
    }
}
