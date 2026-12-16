package com.lotusshop.repository;

import com.lotusshop.model.Voucher;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VoucherRepository extends JpaRepository<Voucher, Long> {

    Optional<Voucher> findByCodeIgnoreCase(String code);

    List<Voucher> findByActiveTrueOrderByCodeAsc();

    List<Voucher> findAllByOrderByIdDesc();
}
