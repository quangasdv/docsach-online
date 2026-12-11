package com.docquang.docsach.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
public class HomeController {

    @GetMapping("/")
    public Map<String, Object> home() {
        Map<String, Object> res = new HashMap<>();
        res.put("status", "UP");
        res.put("message", "Website Đọc Sách Online - Spring Boot REST API Server");
        res.put("version", "1.0.0");
        return res;
    }
}
