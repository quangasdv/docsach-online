package com.docquang.docsach.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "OriginalAuthors")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OriginalAuthor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "original_author_id")
    private Integer originalAuthorId;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "bio", columnDefinition = "NVARCHAR(MAX)")
    private String bio;
}
