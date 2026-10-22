package com.cantina.api.web;

import com.cantina.api.dto.ReservationDtos.DashboardStats;
import com.cantina.api.dto.ReservationDtos.ProductSalesReportItem;
import com.cantina.api.service.DashboardService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/dashboard")
@PreAuthorize("hasRole('ADMIN')")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    /** GET /api/v1/dashboard/stats - alimenta os cards do painel administrativo. */
    @GetMapping("/stats")
    public DashboardStats stats() {
        return dashboardService.stats();
    }

    /** GET /api/v1/dashboard/sales-by-product - vendas concluidas agrupadas por produto. */
    @GetMapping("/sales-by-product")
    public List<ProductSalesReportItem> salesByProduct() {
        return dashboardService.salesByProduct();
    }
}
