package com.lotusshop.repository;

import com.lotusshop.model.Ambassador;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AmbassadorRepository extends JpaRepository<Ambassador, Long> {

    List<Ambassador> findByActiveTrueOrderByCodeAsc();

    List<Ambassador> findAllByOrderByCodeAsc();

    Optional<Ambassador> findByCodeIgnoreCase(String code);

    Optional<Ambassador> findByEmailIgnoreCase(String email);
}
