package com.cantina.api.util;

import com.cantina.api.domain.Product;
import java.util.regex.Pattern;

public final class ProductImageSupport {

    private static final Pattern IMAGE_PATTERN = Pattern.compile(
        "^data:image/(png|jpeg|jpg|webp|gif|avif|bmp);base64,",
        Pattern.CASE_INSENSITIVE
    );

    private ProductImageSupport() {}

    public static boolean isEmbedded(String image) {
        return image != null
            && IMAGE_PATTERN.matcher(image).find();
    }

    public static String reference(Product product) {
        String image = product.getImageUrl();

        if (!isEmbedded(image)) {
            return image;
        }

        return "/api/v1/products/" + product.getId()
            + "/image?v="
            + Integer.toUnsignedString(image.hashCode(), 16);
    }

    public static boolean isReferenceFor(Long id, String image) {
        return image != null && image.matches(
            "/api/v1/products/" + id
            + "/image\\?v=[0-9a-f]+"
        );
    }
}
