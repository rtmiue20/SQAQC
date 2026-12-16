package com.lotusshop.service;

import com.lotusshop.dto.ProductRequest;
import com.lotusshop.dto.ProductResponse;
import com.lotusshop.dto.ProductUpdateRequest;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.Product;
import com.lotusshop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
public class ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductService.class);

    private static final String DEFAULT_IMAGE_URL =
            "https://images.unsplash.com/photo-1474557157379-8aa74a6ef541?auto=format&fit=crop&w=800&q=80";

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public List<ProductResponse> getProducts(String search, String category, String sort) {
        return getAdminProducts(search, category, null, sort);
    }

    public List<ProductResponse> getAdminProducts(String search, String category, String stockStatus, String sort) {
        List<Product> products = productRepository.findAllByOrderByIdDesc();

        String normalizedCategory = category == null ? "" : category.trim();
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String normalizedStock = stockStatus == null ? "" : stockStatus.trim().toUpperCase(Locale.ROOT);
        String normalizedSort = sort == null ? "default" : sort.trim().toLowerCase(Locale.ROOT);

        var stream = products.stream()
                .filter(p -> normalizedCategory.isEmpty()
                        || normalizedCategory.equalsIgnoreCase("Tất cả")
                        || normalizedCategory.equalsIgnoreCase("all")
                        || p.getCategory().equalsIgnoreCase(normalizedCategory))
                .filter(p -> switch (normalizedStock) {
                    case "IN_STOCK" -> p.getStock() >= 5;
                    case "LOW_STOCK" -> p.getStock() > 0 && p.getStock() < 5;
                    case "OUT_OF_STOCK" -> p.getStock() == 0;
                    default -> true;
                })
                .filter(p -> normalizedSearch.isEmpty()
                        || p.getName().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || p.getCategory().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || (p.getDescription() != null && p.getDescription().toLowerCase(Locale.ROOT).contains(normalizedSearch)));

        if ("price_asc".equals(normalizedSort)) {
            stream = stream.sorted(Comparator.comparing(Product::getPrice));
        } else if ("price_desc".equals(normalizedSort)) {
            stream = stream.sorted(Comparator.comparing(Product::getPrice).reversed());
        }

        return stream.map(ProductResponse::from).toList();
    }

    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        // [FIX SQA-BUG-01] Service-level defense-in-depth price > 0 check
        if (request.price() == null || request.price().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Giá bán sản phẩm phải lớn hơn 0");
        }

        String imageUrl = (request.imageUrl() == null || request.imageUrl().isBlank())
                ? DEFAULT_IMAGE_URL
                : request.imageUrl().trim();

        Product product = new Product(
                request.name().trim(),
                request.category().trim(),
                request.price(),
                request.stock(),
                imageUrl,
                request.description() == null ? "" : request.description().trim()
        );
        Product saved = productRepository.save(product);
        log.info("[AUDIT-PRODUCT] Created product id={} name='{}' price={}", saved.getId(), saved.getName(), saved.getPrice());
        return ProductResponse.from(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductUpdateRequest request) {
        if (request.price() == null || request.price().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Giá bán sản phẩm phải lớn hơn 0");
        }
        if (request.stock() == null || request.stock() < 0) {
            throw new BusinessException("Số lượng tồn kho không được âm");
        }

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));

        product.setName(request.name().trim());
        product.setCategory(request.category().trim());
        product.setPrice(request.price());
        product.setStock(request.stock());
        if (request.imageUrl() != null && !request.imageUrl().isBlank()) {
            product.setImageUrl(request.imageUrl().trim());
        } else if (product.getImageUrl() == null || product.getImageUrl().isBlank()) {
            product.setImageUrl(DEFAULT_IMAGE_URL);
        }
        if (request.description() != null) {
            product.setDescription(request.description().trim());
        }

        Product updated = productRepository.save(product);
        log.info("[AUDIT-PRODUCT] Updated product id={} price={} stock={}", updated.getId(), updated.getPrice(), updated.getStock());
        return ProductResponse.from(updated);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));
        productRepository.delete(product);
        log.warn("[AUDIT-PRODUCT-DELETE] Deleted product id={} name='{}'", id, product.getName());
    }
}
