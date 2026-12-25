package com.batchbite.backend.controller;

import com.batchbite.backend.dto.PeriodRequest;
import com.batchbite.backend.entity.PoPeriod;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.PoPeriodRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/po-periods")
public class PoPeriodController {

    private final PoPeriodRepository repo;

    public PoPeriodController(PoPeriodRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<PoPeriod> list(){
        return repo.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @GetMapping("/{id}")
    public PoPeriod get(@PathVariable Long id) {
        return find(id);
    }

    @PostMapping
    public PoPeriod create(@Valid @RequestBody PeriodRequest in) {
        return save(new PoPeriod(), in);
    }

    @PutMapping("/{id}")
    public PoPeriod update(@PathVariable Long id, @Valid @RequestBody PeriodRequest in) {
        return save(find(id), in);
    }

    private PoPeriod save(PoPeriod period, PeriodRequest in) {
        if (in.closeDate().isBefore(in.openDate())) {
            throw new BusinessException("Tanggal tutup tidak boleh sebelum tanggal buka");
        }
        period.setName(in.name());
        period.setOpenDate(in.openDate());
        period.setCloseDate(in.closeDate());
        if (in.status() != null) {
            period.setStatus(in.status());
        }
        return repo.save(period);
    }

    private PoPeriod find(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Periode PO tidak ditemukan"));
    }
}
