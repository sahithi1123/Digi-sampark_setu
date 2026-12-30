package com.example.pmajay.services;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FileStorageService {

    @Value("${app.upload.dir}")
    private String uploadDir;


    // Store supporting document

    public String storeFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Supporting document is required"
            );
        }

        if (file.getSize() > 5 * 1024 * 1024) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "File size must not exceed 5 MB"
            );
        }

        String extension = detectExtension(file);

        String fileName =
                UUID.randomUUID() + extension;

        try {

            Path directory = Paths.get(uploadDir)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(directory);

            Path filePath = directory.resolve(fileName);

            try (InputStream input = file.getInputStream()) {

                Files.copy(input, filePath);

            }

            return fileName;

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to store supporting document",
                    e
            );
        }
    }


    // Identify file type using file signature

    private String detectExtension(MultipartFile file) {

        try (InputStream input = file.getInputStream()) {

            byte[] header = input.readNBytes(8);

            // PDF

            if (header.length >= 5 &&
                    header[0] == '%' &&
                    header[1] == 'P' &&
                    header[2] == 'D' &&
                    header[3] == 'F' &&
                    header[4] == '-') {

                return ".pdf";
            }

            // JPEG

            if (header.length >= 3 &&
                    (header[0] & 0xFF) == 0xFF &&
                    (header[1] & 0xFF) == 0xD8 &&
                    (header[2] & 0xFF) == 0xFF) {

                return ".jpg";
            }

            // PNG

            if (header.length >= 8 &&
                    (header[0] & 0xFF) == 0x89 &&
                    header[1] == 'P' &&
                    header[2] == 'N' &&
                    header[3] == 'G' &&
                    header[4] == 13 &&
                    header[5] == 10 &&
                    header[6] == 26 &&
                    header[7] == 10) {

                return ".png";
            }

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PDF, JPG, JPEG and PNG files are allowed"
            );

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read uploaded document",
                    e
            );
        }
    }


    // Retrieve stored document

    public Resource loadFile(String fileName) {

        Path filePath = resolveFile(fileName);

        try {

            Resource resource =
                    new UrlResource(filePath.toUri());

            if (!Files.isRegularFile(filePath) ||
                    !resource.isReadable()) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Supporting document not found"
                );
            }

            return resource;

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to retrieve document",
                    e
            );
        }
    }


    // Delete file when required

    public void deleteFile(String fileName) {

        Path filePath = resolveFile(fileName);

        try {

            Files.deleteIfExists(filePath);

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to delete document",
                    e
            );
        }
    }


    // Validate storage path

    private Path resolveFile(String fileName) {

        if (fileName == null ||
                !fileName.matches(
                        "[a-f0-9-]{36}\\.(pdf|jpg|png)"
                )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid document name"
            );
        }

        Path directory = Paths.get(uploadDir)
                .toAbsolutePath()
                .normalize();

        Path filePath = directory
                .resolve(fileName)
                .normalize();

        if (!filePath.startsWith(directory)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid document path"
            );
        }

        return filePath;
    }

}