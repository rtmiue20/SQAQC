package com.lotusshop.config;

import com.lotusshop.dto.SeedResetResponse;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.DiscountType;
import com.lotusshop.model.GiftRequestStatus;
import com.lotusshop.model.GiftSetRequest;
import com.lotusshop.model.Order;
import com.lotusshop.model.OrderItem;
import com.lotusshop.model.OrderStatus;
import com.lotusshop.model.Product;
import com.lotusshop.model.UserRole;
import com.lotusshop.model.Voucher;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.repository.GiftSetRequestRepository;
import com.lotusshop.repository.OrderRepository;
import com.lotusshop.repository.ProductRepository;
import com.lotusshop.repository.VoucherRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class DataSeeder implements CommandLineRunner {

    private final ProductRepository productRepository;
    private final VoucherRepository voucherRepository;
    private final OrderRepository orderRepository;
    private final AmbassadorRepository ambassadorRepository;
    private final GiftSetRequestRepository giftSetRequestRepository;
    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            ProductRepository productRepository,
            VoucherRepository voucherRepository,
            OrderRepository orderRepository,
            AmbassadorRepository ambassadorRepository,
            GiftSetRequestRepository giftSetRequestRepository,
            AppUserRepository appUserRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.productRepository = productRepository;
        this.voucherRepository = voucherRepository;
        this.orderRepository = orderRepository;
        this.ambassadorRepository = ambassadorRepository;
        this.giftSetRequestRepository = giftSetRequestRepository;
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (productRepository.count() == 0 && voucherRepository.count() == 0 && orderRepository.count() == 0) {
            seedInitialData();
        } else {
            if (appUserRepository.count() == 0) {
                seedUsers();
            }
            if (ambassadorRepository.count() == 0) {
                List<Product> existingProducts = productRepository.findAll().stream()
                        .sorted(Comparator.comparing(Product::getId))
                        .toList();
                seedAmbassadors(existingProducts);
                if (giftSetRequestRepository.count() == 0) {
                    seedGiftRequests(LocalDateTime.now());
                }
            }
        }
        normalizeExistingData();
    }

    @Transactional
    public SeedResetResponse resetSeedData() {
        giftSetRequestRepository.deleteAll();
        orderRepository.deleteAll();
        ambassadorRepository.deleteAll();
        productRepository.deleteAll();
        voucherRepository.deleteAll();
        appUserRepository.deleteAll();

        giftSetRequestRepository.flush();
        orderRepository.flush();
        ambassadorRepository.flush();
        productRepository.flush();
        voucherRepository.flush();
        appUserRepository.flush();

        seedInitialData();

        return new SeedResetResponse(
                true,
                "Đã khôi phục dữ liệu chuẩn LotusShop v2.0 (8 sản phẩm Sen, 2 voucher, 3 Đại sứ, 4 đơn hàng, 2 dự án set quà, 6 tài khoản)",
                productRepository.count(),
                voucherRepository.count(),
                orderRepository.count(),
                ambassadorRepository.count(),
                giftSetRequestRepository.count()
        );
    }

    private void seedInitialData() {
        if (appUserRepository.count() == 0) {
            seedUsers();
        }

        if (voucherRepository.count() == 0) {
            voucherRepository.saveAll(List.of(
                    new Voucher("UEH10", DiscountType.PERCENT, new BigDecimal("10"), new BigDecimal("50000"),
                            new BigDecimal("200000"), "Ưu đãi sinh viên & cộng đồng UEH: Giảm 10% tối đa 50.000đ cho đơn từ 200.000đ", true),
                    new Voucher("FREESHIP", DiscountType.FIXED, new BigDecimal("30000"), new BigDecimal("30000"),
                            BigDecimal.ZERO, "Miễn phí vận chuyển xanh 30.000đ cho mọi đơn hàng Sen", true)
            ));
        }

        List<Product> products = productRepository.saveAll(List.of(
                buildProduct("Trà Búp Sen Tây Hồ Thượng Hạng (Hộp Sơn Mài)", "Trà & Dưỡng sinh", "690000", 18,
                        "photo-1544787219-7f47ccb76574",
                        "Trà xanh Tân Cương ướp gạo sen bách diệp tự nhiên 7 lần, hương thanh tao sâu lắng."),
                buildProduct("Trà Tâm Sen An Thần Đồng Tháp Organic", "Trà & Dưỡng sinh", "290000", 35,
                        "photo-1564890369478-c89ca6d9cde9",
                        "Tâm sen hồng Đồng Tháp Mười sao vàng hạ thổ theo phương pháp cổ truyền, hỗ trợ giấc ngủ tự nhiên."),
                buildProduct("Hạt Sen Sấy Mộc & Mật Ong Hoa Rừng", "Trà & Dưỡng sinh", "450000", 3,
                        "photo-1587049352846-4a222e784d38",
                        "Hạt sen bở sấy lạnh giữ trọn dưỡng chất kết hợp mật ong rừng nguyên bản không đường tinh luyện."),
                buildProduct("Tinh Dầu Liên Hoa Thiên Nhiên Nguyên Chất 30ml", "Chăm sóc & Hương trị liệu", "580000", 14,
                        "photo-1608571423902-eed4a5ad8108",
                        "Chiết xuất cánh sen hồng thu hoạch sớm tinh sương, thanh lọc không gian và thư giãn tinh thần."),
                buildProduct("Nến Thơm Sáp Đậu Nành Bạch Liên & Gỗ Đàn Hương", "Chăm sóc & Hương trị liệu", "750000", 1,
                        "photo-1602874801007-bd458bb1b8b6",
                        "Sáp đậu nành 100% tự nhiên, bấc gỗ mộc tỏa hương sen trắng dịu nhẹ hòa quyện đàn hương ấm áp."),
                buildProduct("Bộ Khuếch Tán Hương Sen & Đá Thạch Anh Tự Nhiên", "Chăm sóc & Hương trị liệu", "1890000", 0,
                        "photo-1603006905003-be475563bc59",
                        "Đá thạch anh hồng khuếch tán tinh dầu liên hoa tự nhiên không dùng điện, chế tác giới hạn."),
                buildProduct("Set Quà Tặng Lụa Tơ Sen Thủ Công & Trà Liên Hoa VIP", "Thiết kế & Quà tặng Sen", "2450000", 9,
                        "photo-1549465220-1a8b9238cd48",
                        "Khăn choàng dệt từ sợi tơ cuống sen thủ công kèm hộp trà búp sen, quà tặng ngoại giao & đối tác."),
                buildProduct("Hộp Quà Sinh Thái Tre & Gốm Men Sen Đại Sứ UEH", "Thiết kế & Quà tặng Sen", "890000", 12,
                        "photo-1513519245088-0e12902e5a38",
                        "Set ly gốm men ngọc họa tiết lá sen kèm trà dưỡng sinh trong hộp tre đan thân thiện môi trường.")
        ));

        List<Ambassador> ambassadors = ambassadorRepository.count() == 0
                ? seedAmbassadors(products)
                : ambassadorRepository.findAllByOrderByCodeAsc();
        Ambassador uehGreen = ambassadors.stream()
                .filter(a -> "AMB-UEHGREEN".equalsIgnoreCase(a.getCode()))
                .findFirst().orElse(ambassadors.get(0));
        Ambassador lotusLife = ambassadors.stream()
                .filter(a -> "AMB-LOTUSLIFE".equalsIgnoreCase(a.getCode()))
                .findFirst().orElse(ambassadors.get(Math.min(1, ambassadors.size() - 1)));

        LocalDateTime now = LocalDateTime.now();

        Order o1 = buildOrder("ORD-1001", "Nguyễn Minh Anh", "0901234567", "minhanh",
                "279 Nguyễn Tri Phương, P.5, Q.10, TP.HCM", OrderStatus.COMPLETED,
                "FREESHIP", "30000", uehGreen, now.minusDays(3), now.minusDays(2),
                List.of(toItem(products.get(6), 1), toItem(products.get(1), 1)));

        Order o2 = buildOrder("ORD-1002", "Trần Gia Huy", "0912345678", null,
                "59C Nguyễn Đình Chiểu, Q.3, TP.HCM", OrderStatus.SHIPPING,
                "UEH10", "50000", lotusLife, now.minusDays(2), now.minusDays(1),
                List.of(toItem(products.get(0), 1), toItem(products.get(3), 1)));

        Order o3 = buildOrder("ORD-1003", "Phạm Quốc Bảo", "0938112233", "quocbao",
                "208 Nguyễn Hữu Cảnh, Q. Bình Thạnh, TP.HCM", OrderStatus.PENDING,
                "FREESHIP", "30000", uehGreen, now.minusHours(2), now.minusHours(2),
                List.of(toItem(products.get(2), 2), toItem(products.get(7), 1)));

        Order o4 = buildOrder("ORD-1004", "Lê Thảo Vy", "0987654321", null,
                "1A Hoàng Diệu, Q. Phú Nhuận, TP.HCM", OrderStatus.CANCELLED,
                null, "0", uehGreen, now.minusDays(1), now.minusDays(1),
                List.of(toItem(products.get(1), 1)));

        orderRepository.saveAll(List.of(o1, o2, o3, o4));
        if (giftSetRequestRepository.count() == 0) {
            seedGiftRequests(now);
        }
    }

    private void seedUsers() {
        String defaultHash = passwordEncoder.encode("Lotus@2026");
        AppUser admin = new AppUser("admin", defaultHash, "Quản trị viên LotusShop", UserRole.ADMIN, "0900000001", null);
        admin.setEmail("admin@lotusshop.vn");
        admin.setDefaultAddress("59C Nguyễn Đình Chiểu, Q.3, TP.HCM");

        AppUser ueh = new AppUser("uehgreen", defaultHash, "CLB Môi Trường Xanh UEH", UserRole.AMBASSADOR, "0905556666", "AMB-UEHGREEN");
        ueh.setEmail("uehgreen.club@st.ueh.edu.vn");
        ueh.setDefaultAddress("279 Nguyễn Tri Phương, P.5, Q.10, TP.HCM");

        AppUser thaolien = new AppUser("thaolien", defaultHash, "KOC Thảo Liên – Sống Thuần Tự Nhiên", UserRole.AMBASSADOR, "0918889999", "AMB-LOTUSLIFE");
        thaolien.setEmail("thaolien.lotus@gmail.com");

        AppUser minhkhoa = new AppUser("minhkhoa", defaultHash, "Trần Minh Khoa – Đại Sứ Quà Tặng Doanh Nghiệp", UserRole.AMBASSADOR, "0934445555", "AMB-SENVIET");
        minhkhoa.setEmail("minhkhoa.b2a@lotusshop.vn");

        AppUser minhanh = new AppUser("minhanh", defaultHash, "Nguyễn Minh Anh", UserRole.CUSTOMER, "0901234567", null);
        minhanh.setEmail("minhanh@lotusshop.vn");
        minhanh.setDefaultAddress("279 Nguyễn Tri Phương, P.5, Q.10, TP.HCM");

        AppUser quocbao = new AppUser("quocbao", defaultHash, "Phạm Quốc Bảo", UserRole.CUSTOMER, "0938112233", null);
        quocbao.setEmail("quocbao@lotusshop.vn");
        quocbao.setDefaultAddress("208 Nguyễn Hữu Cảnh, Q. Bình Thạnh, TP.HCM");

        appUserRepository.saveAll(List.of(admin, ueh, thaolien, minhkhoa, minhanh, quocbao));
    }

    private List<Ambassador> seedAmbassadors(List<Product> products) {
        Ambassador a1 = new Ambassador(
                "AMB-UEHGREEN",
                "CLB Môi Trường Xanh UEH",
                "Đại sứ CLB Sinh viên UEH",
                "0905556666",
                "uehgreen.club@st.ueh.edu.vn",
                "Lan tỏa lối sống xanh bền vững tại giảng đường UEH; trích quỹ hoa hồng tài trợ chiến dịch Trồng Sen & Giảm Nhựa.",
                "/images/ambassadors/amb-uehgreen.jpg",
                new BigDecimal("12.00"),
                new BigDecimal("5.00"),
                "0,2,6,7",
                true
        );
        a1.setCuratedProductIds(resolveIdsFromIndexes(products, "0,2,6,7"));

        Ambassador a2 = new Ambassador(
                "AMB-LOTUSLIFE",
                "KOC Thảo Liên – Sống Thuần Tự Nhiên",
                "KOC Hương Trị Liệu & Thiền Trà",
                "0918889999",
                "thaolien.lotus@gmail.com",
                "Review & tuyển chọn các dòng trà dưỡng sinh, nến sáp đậu nành và tinh dầu liên hoa cho góc làm việc an tĩnh.",
                "/images/ambassadors/amb-lotuslife.jpg",
                new BigDecimal("15.00"),
                new BigDecimal("5.00"),
                "0,1,3,4",
                true
        );
        a2.setCuratedProductIds(resolveIdsFromIndexes(products, "0,1,3,4"));

        Ambassador a3 = new Ambassador(
                "AMB-SENVIET",
                "Trần Minh Khoa – Đại Sứ Quà Tặng Doanh Nghiệp",
                "Đại sứ Kết nối Đối tác & Cựu SV",
                "0934445555",
                "minhkhoa.b2a@lotusshop.vn",
                "Tư vấn giải pháp thương mại hóa set quà tặng Sen khắc logo riêng cho hội thảo khoa, sự kiện CLB và doanh nghiệp.",
                "/images/ambassadors/amb-senviet.jpg",
                new BigDecimal("10.00"),
                new BigDecimal("5.00"),
                "0,6,7",
                true
        );
        a3.setCuratedProductIds(resolveIdsFromIndexes(products, "0,6,7"));

        return ambassadorRepository.saveAll(List.of(a1, a2, a3));
    }

    private void normalizeExistingData() {
        Map<String, String> defaultEmails = Map.of(
                "admin", "admin@lotusshop.vn",
                "uehgreen", "uehgreen.club@st.ueh.edu.vn",
                "thaolien", "thaolien.lotus@gmail.com",
                "minhkhoa", "minhkhoa.b2a@lotusshop.vn",
                "minhanh", "minhanh@lotusshop.vn",
                "quocbao", "quocbao@lotusshop.vn"
        );
        Map<String, String> defaultAddresses = Map.of(
                "admin", "59C Nguyễn Đình Chiểu, Q.3, TP.HCM",
                "uehgreen", "279 Nguyễn Tri Phương, P.5, Q.10, TP.HCM",
                "minhanh", "279 Nguyễn Tri Phương, P.5, Q.10, TP.HCM",
                "quocbao", "208 Nguyễn Hữu Cảnh, Q. Bình Thạnh, TP.HCM"
        );
        for (AppUser u : appUserRepository.findAll()) {
            boolean dirty = false;
            String uname = u.getUsername().toLowerCase();
            if (u.getEmail() == null || u.getEmail().isBlank()) {
                u.setEmail(defaultEmails.getOrDefault(uname, uname + "@lotusshop.vn"));
                dirty = true;
            }
            if ((u.getDefaultAddress() == null || u.getDefaultAddress().isBlank())
                    && defaultAddresses.containsKey(uname)) {
                u.setDefaultAddress(defaultAddresses.get(uname));
                dirty = true;
            }
            if ("minhkhoa".equals(uname) && "Trần Minh Khoa – Đại Sứ Quà Tặng".equals(u.getFullName())) {
                u.setFullName("Trần Minh Khoa – Đại Sứ Quà Tặng Doanh Nghiệp");
                dirty = true;
            }
            if (dirty) {
                appUserRepository.save(u);
            }
        }

        List<Product> sortedProducts = productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();
        for (Ambassador amb : ambassadorRepository.findAll()) {
            boolean dirty = false;
            if (amb.getCuratedProductIds() == null && amb.getCuratedProductIndexes() != null) {
                amb.setCuratedProductIds(resolveIdsFromIndexes(sortedProducts, amb.getCuratedProductIndexes()));
                dirty = true;
            }
            String avatar = amb.getAvatarUrl() == null ? "" : amb.getAvatarUrl();
            if ("AMB-UEHGREEN".equalsIgnoreCase(amb.getCode()) && avatar.contains("photo-1529156069898-49953e39b3ac")) {
                amb.setAvatarUrl("/images/ambassadors/amb-uehgreen.jpg");
                dirty = true;
            } else if ("AMB-LOTUSLIFE".equalsIgnoreCase(amb.getCode()) && avatar.contains("photo-1544005313-94ddf0286df2")) {
                amb.setAvatarUrl("/images/ambassadors/amb-lotuslife.jpg");
                dirty = true;
            } else if ("AMB-SENVIET".equalsIgnoreCase(amb.getCode()) && avatar.contains("photo-1507003211169-0a1dd7228f2d")) {
                amb.setAvatarUrl("/images/ambassadors/amb-senviet.jpg");
                dirty = true;
            }
            if (dirty) {
                ambassadorRepository.save(amb);
            }
        }
    }

    private String resolveIdsFromIndexes(List<Product> sortedProducts, String indexesCsv) {
        if (sortedProducts.isEmpty() || indexesCsv == null || indexesCsv.isBlank()) {
            return "";
        }
        List<String> ids = new ArrayList<>();
        for (String token : indexesCsv.split(",")) {
            try {
                int idx = Integer.parseInt(token.trim());
                if (idx >= 0 && idx < sortedProducts.size()) {
                    ids.add(String.valueOf(sortedProducts.get(idx).getId()));
                }
            } catch (NumberFormatException ignored) {
            }
        }
        return String.join(",", ids);
    }

    private void seedGiftRequests(LocalDateTime now) {
        GiftSetRequest g1 = new GiftSetRequest();
        g1.setRequestCode("GIFT-2001");
        g1.setRequesterName("Đoàn Khoa Công nghệ & Thiết kế UEH");
        g1.setRequesterPhone("0903112233");
        g1.setOrganizationName("Khoa Công nghệ & Thiết kế - UEH");
        g1.setOccasion("Quà tri ân diễn giả Hội thảo Chuyển đổi Xanh & Công nghệ Số");
        g1.setQuantity(30);
        g1.setBudgetPerSet(new BigDecimal("650000"));
        g1.setEstimatedTotal(new BigDecimal("19500000"));
        g1.setCustomEngraving("Khắc laser logo UEH CTD & thiệp giấy hạt giống hoa sen");
        g1.setAmbassadorCode("AMB-UEHGREEN");
        g1.setEstimatedCommission(new BigDecimal("1560000"));
        g1.setStatus(GiftRequestStatus.QUOTED);
        g1.setNotes("Cần giao mẫu thử trước 5 ngày tại Cơ sở B Nguyễn Tri Phương.");
        g1.setCreatedAt(now.minusDays(2));

        GiftSetRequest g2 = new GiftSetRequest();
        g2.setRequestCode("GIFT-2002");
        g2.setRequesterName("Công ty TNHH Giải pháp Sinh thái Eco Mekong");
        g2.setRequesterPhone("0919778899");
        g2.setOrganizationName("Eco Mekong Solutions");
        g2.setOccasion("Set Quà Đối Tác Cuối Năm - Bộ Trà & Khăn Lụa Tơ Sen");
        g2.setQuantity(50);
        g2.setBudgetPerSet(new BigDecimal("1200000"));
        g2.setEstimatedTotal(new BigDecimal("60000000"));
        g2.setCustomEngraving("In ép kim thương hiệu Eco Mekong lên hộp tre thủ công");
        g2.setAmbassadorCode("AMB-SENVIET");
        g2.setEstimatedCommission(new BigDecimal("4800000"));
        g2.setStatus(GiftRequestStatus.COMPLETED);
        g2.setNotes("Đã nghiệm thu đủ 50 set quà kèm chứng nhận nguồn gốc Đồng Tháp.");
        g2.setCreatedAt(now.minusDays(5));

        giftSetRequestRepository.saveAll(List.of(g1, g2));
    }

    private Product buildProduct(String name, String category, String price, int stock, String photoId, String desc) {
        String url = "https://images.unsplash.com/" + photoId + "?auto=format&fit=crop&w=800&q=80";
        return new Product(name, category, new BigDecimal(price), stock, url, desc);
    }

    private OrderItem toItem(Product product, int qty) {
        return new OrderItem(
                product.getId(),
                product.getName(),
                product.getCategory(),
                product.getImageUrl(),
                product.getPrice(),
                qty,
                product.getPrice().multiply(BigDecimal.valueOf(qty))
        );
    }

    private Order buildOrder(
            String orderCode, String customerName, String phone, String ownerUsername, String address,
            OrderStatus status, String voucherCode, String discountAmount, Ambassador ambassador,
            LocalDateTime createdAt, LocalDateTime updatedAt, List<OrderItem> items
    ) {
        BigDecimal subtotal = items.stream()
                .map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discount = new BigDecimal(discountAmount);
        BigDecimal finalTotal = subtotal.subtract(discount).max(BigDecimal.ZERO);

        Order order = new Order();
        order.setOrderCode(orderCode);
        order.setCustomerName(customerName);
        order.setCustomerPhone(phone);
        order.setOwnerUsername(ownerUsername);
        order.setCustomerAddress(address);
        order.setStatus(status);
        order.setSubtotal(subtotal);
        order.setVoucherCode(voucherCode);
        order.setDiscountAmount(discount);
        order.setFinalTotal(finalTotal);
        if (ambassador != null) {
            order.setAmbassadorCode(ambassador.getCode());
            order.setAmbassadorName(ambassador.getName());
            // [FIX SQA-BUG-05] CANCELLED orders earn 0 commission; active/completed orders compute on finalTotal
            if (status == OrderStatus.CANCELLED) {
                order.setCommissionAmount(BigDecimal.ZERO);
            } else {
                order.setCommissionAmount(
                        finalTotal.multiply(ambassador.getCommissionRate())
                                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                );
            }
        }
        order.setCreatedAt(createdAt);
        order.setUpdatedAt(updatedAt);
        items.forEach(order::addItem);
        return order;
    }
}
