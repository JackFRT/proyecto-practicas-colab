package com.museocafe.backendmuseo.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Service
public class CloudinaryService {

    private final Cloudinary cloudinary;

    public CloudinaryService(Cloudinary cloudinary) {
        this.cloudinary = cloudinary;
    }

    public String subirImagen(MultipartFile archivo, String carpeta) throws IOException {
        if (archivo == null || archivo.isEmpty()) {
            return null;
        }
        String carpetaLimpia = (carpeta != null && !carpeta.isBlank()) ? carpeta.trim() : "general";
        Map<?, ?> resultado = cloudinary.uploader().upload(
                archivo.getBytes(),
                ObjectUtils.asMap(
                        "folder", "cafe_ayacuchano/" + carpetaLimpia,
                        "resource_type", "image"
                )
        );
        // Devuelve la URL pública HTTPS lista para guardar en PostgreSQL ("https://res.cloudinary.com/...")
        return resultado.get("secure_url").toString();
    }

    public void eliminarImagenPorUrl(String url) {
        if (url == null || !url.contains("res.cloudinary.com")) return;
        try {
            // Extrae el public_id después de "/upload/v12345678/" y quita la extensión (.jpg, .png, .webp, etc.)
            int uploadIndex = url.indexOf("/upload/");
            if (uploadIndex == -1) return;
            String rutaDespuesUpload = url.substring(uploadIndex + 8); // salta "/upload/"
            if (rutaDespuesUpload.startsWith("v") && rutaDespuesUpload.contains("/")) {
                String posibleVersion = rutaDespuesUpload.substring(1, rutaDespuesUpload.indexOf("/"));
                if (posibleVersion.chars().allMatch(Character::isDigit)) {
                    rutaDespuesUpload = rutaDespuesUpload.substring(rutaDespuesUpload.indexOf("/") + 1);
                }
            }
            int puntoIndex = rutaDespuesUpload.lastIndexOf(".");
            String publicId = (puntoIndex != -1) ? rutaDespuesUpload.substring(0, puntoIndex) : rutaDespuesUpload;

            if (!publicId.isBlank()) {
                cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
            }
        } catch (Exception e) {
            System.out.println("No se pudo eliminar en Cloudinary: " + e.getMessage());
        }
    }
}
