package com.docquang.docsach.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "OriginalPublishers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OriginalPublisher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "publisher_id")
    private Integer publisherId;

    @Column(name = "name", nullable = false, unique = true, length = 200)
    private String name;

    @Column(name = "description", length = 500)
    private String description;
}
