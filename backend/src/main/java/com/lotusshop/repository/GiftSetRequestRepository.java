package com.lotusshop.repository;

import com.lotusshop.model.GiftSetRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GiftSetRequestRepository extends JpaRepository<GiftSetRequest, Long> {

    List<GiftSetRequest> findAllByOrderByCreatedAtDesc();

    List<GiftSetRequest> findByAmbassadorCodeIgnoreCaseOrderByCreatedAtDesc(String ambassadorCode);

    List<GiftSetRequest> findByOwnerUsernameOrderByCreatedAtDesc(String ownerUsername);

    List<GiftSetRequest> findByRequesterPhoneOrderByCreatedAtDesc(String requesterPhone);

    boolean existsByRequestCode(String requestCode);
}
