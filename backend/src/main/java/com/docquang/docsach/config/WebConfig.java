package com.docquang.docsach.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path uploadDir = Paths.get("uploads");
        if (!uploadDir.toFile().exists()) {
            uploadDir = Paths.get("DocSachOnlineProject", "backend", "uploads");
        }
        String uploadPath = uploadDir.toFile().getAbsolutePath();

        registry.addResourceHandler("/covers/**")
                .addResourceLocations("file:" + uploadPath + "/covers/");

        registry.addResourceHandler("/pdfs/**")
                .addResourceLocations("file:" + uploadPath + "/pdfs/");
    }
}
