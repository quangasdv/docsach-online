-- =====================================================================
-- HỆ CƠ SỞ DỮ LIỆU: MICROSOFT SQL SERVER
-- ĐỀ TÀI: XÂY DỰNG WEBSITE ĐỌC SÁCH ONLINE
-- BÁM SÁT ĐẶC TẢ NGHIỆP VỤ TỪ FILE RULES.MD
-- =====================================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'DocSachOnlineDB')
BEGIN
    CREATE DATABASE DocSachOnlineDB;
END
GO

USE DocSachOnlineDB;
GO

-- 1. BẢNG NGƯỜI DÙNG (USERS)
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        user_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name NVARCHAR(100) NOT NULL,
        avatar_url VARCHAR(500) NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'ROLE_READER',
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        bio NVARCHAR(500) NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        updated_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT CK_Users_Role CHECK (role IN ('ROLE_READER', 'ROLE_AUTHOR', 'ROLE_ADMIN')),
        CONSTRAINT CK_Users_Status CHECK (status IN ('ACTIVE', 'BANNED'))
    );
END
GO

-- 2. BẢNG ĐƠN ĐĂNG KÝ NÂNG QUYỀN TÁC GIẢ (AUTHOR_REQUESTS)
IF OBJECT_ID(N'dbo.AuthorRequests', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuthorRequests (
        request_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        user_id BIGINT NOT NULL,
        pen_name NVARCHAR(100) NOT NULL,
        genres NVARCHAR(255) NULL,
        introduction NVARCHAR(MAX) NULL,
        copyright_agreed BIT NOT NULL DEFAULT 1,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        admin_note NVARCHAR(500) NULL,
        reviewed_by BIGINT NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        reviewed_at DATETIME2 NULL,
        CONSTRAINT FK_AuthorRequests_User FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id) ON DELETE CASCADE,
        CONSTRAINT FK_AuthorRequests_Admin FOREIGN KEY (reviewed_by) REFERENCES dbo.Users(user_id),
        CONSTRAINT CK_AuthorRequests_Status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
        CONSTRAINT CK_AuthorRequests_Copyright CHECK (copyright_agreed = 1)
    );
END
GO

-- 3. BẢNG THỂ LOẠI SÁCH (CATEGORIES)
IF OBJECT_ID(N'dbo.Categories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Categories (
        category_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL UNIQUE,
        slug VARCHAR(120) NOT NULL UNIQUE,
        description NVARCHAR(500) NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
    );
END
GO

-- 4. BẢNG NHÀ XUẤT BẢN GỐC (ORIGINAL_PUBLISHERS - BẮT BUỘC NẾU SCAN BẢN QUYỀN)
IF OBJECT_ID(N'dbo.OriginalPublishers', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OriginalPublishers (
        publisher_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(200) NOT NULL UNIQUE,
        description NVARCHAR(500) NULL
    );
END
GO

-- 5. BẢNG TÁC GIẢ GỐC (ORIGINAL_AUTHORS - BẮT BUỘC NẾU SCAN BẢN QUYỀN)
IF OBJECT_ID(N'dbo.OriginalAuthors', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OriginalAuthors (
        original_author_id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(150) NOT NULL,
        bio NVARCHAR(MAX) NULL
    );
END
GO

-- 6. BẢNG ĐẦU SÁCH (BOOKS)
-- Quy tắc: 
-- + original_author_name: Tác giả gốc sáng tác tác phẩm (Original Author)
-- + created_by: Người đăng tải sách lên hệ thống (Uploader - FK đến Users: phân biệt sách Admin cào/số hóa vs sách User tự đăng)
IF OBJECT_ID(N'dbo.Books', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Books (
        book_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        title NVARCHAR(255) NOT NULL,
        slug VARCHAR(280) NOT NULL UNIQUE,
        cover_image VARCHAR(500) NULL,
        summary NVARCHAR(MAX) NULL,
        book_type VARCHAR(20) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        is_personal BIT NOT NULL DEFAULT 0,
        allow_download BIT NOT NULL DEFAULT 1,
        is_scanned_copyright BIT NOT NULL DEFAULT 0,
        original_author_id INT NULL,
        original_author_name NVARCHAR(150) NULL,           -- Tác giả gốc của tác phẩm
        original_publisher_id INT NULL,
        original_publisher_name NVARCHAR(200) NULL,        -- Nhà xuất bản gốc (nếu là sách scan/bản quyền)
        created_by BIGINT NOT NULL,                        -- Người đăng tải (Uploader ID: phân biệt Admin vs User)
        view_count BIGINT NOT NULL DEFAULT 0,
        rating_avg DECIMAL(3,2) NOT NULL DEFAULT 0.00,
        rating_count INT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        updated_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Books_User FOREIGN KEY (created_by) REFERENCES dbo.Users(user_id),
        CONSTRAINT FK_Books_OrigAuthor FOREIGN KEY (original_author_id) REFERENCES dbo.OriginalAuthors(original_author_id) ON DELETE SET NULL,
        CONSTRAINT FK_Books_OrigPublisher FOREIGN KEY (original_publisher_id) REFERENCES dbo.OriginalPublishers(publisher_id) ON DELETE SET NULL,
        CONSTRAINT CK_Books_Type CHECK (book_type IN ('TEXT_BOOK', 'PAPER_SCANNED')),
        CONSTRAINT CK_Books_Status CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'REJECTED', 'HIDDEN')),
        CONSTRAINT CK_Books_RatingAvg CHECK (rating_avg >= 0.0 AND rating_avg <= 5.0)
    );
END
GO

-- 7. BẢNG LIÊN KẾT NHIỀU - NHIỀU: SÁCH VÀ THỂ LOẠI (BOOK_CATEGORIES)
IF OBJECT_ID(N'dbo.BookCategories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.BookCategories (
        book_id BIGINT NOT NULL,
        category_id INT NOT NULL,
        PRIMARY KEY (book_id, category_id),
        CONSTRAINT FK_BookCategories_Book FOREIGN KEY (book_id) REFERENCES dbo.Books(book_id) ON DELETE CASCADE,
        CONSTRAINT FK_BookCategories_Category FOREIGN KEY (category_id) REFERENCES dbo.Categories(category_id) ON DELETE CASCADE
    );
END
GO

-- 8. BẢNG CHƯƠNG SÁCH (CHAPTERS)
IF OBJECT_ID(N'dbo.Chapters', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Chapters (
        chapter_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        book_id BIGINT NOT NULL,
        chapter_number INT NOT NULL,
        title NVARCHAR(255) NOT NULL,
        content_text NVARCHAR(MAX) NULL,     -- Dành cho Sách chữ
        pdf_file_url VARCHAR(500) NULL,      -- Dành cho Sách giấy file PDF
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING_APPROVAL',
        word_count INT NOT NULL DEFAULT 0,
        view_count BIGINT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        updated_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Chapters_Book FOREIGN KEY (book_id) REFERENCES dbo.Books(book_id) ON DELETE CASCADE,
        CONSTRAINT UQ_Chapters_Book_Number UNIQUE (book_id, chapter_number),
        CONSTRAINT CK_Chapters_Number CHECK (chapter_number > 0),
        CONSTRAINT CK_Chapters_Status CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'REJECTED'))
    );
END
GO

-- 9. BẢNG TỦ SÁCH YÊU THÍCH (FAVORITES)
IF OBJECT_ID(N'dbo.Favorites', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Favorites (
        user_id BIGINT NOT NULL,
        book_id BIGINT NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        PRIMARY KEY (user_id, book_id),
        CONSTRAINT FK_Favorites_User FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id) ON DELETE CASCADE,
        CONSTRAINT FK_Favorites_Book FOREIGN KEY (book_id) REFERENCES dbo.Books(book_id) ON DELETE CASCADE
    );
END
GO

-- 10. BẢNG LỊCH SỬ ĐỌC DỞ (READING_HISTORY)
IF OBJECT_ID(N'dbo.ReadingHistory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ReadingHistory (
        history_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        user_id BIGINT NOT NULL,
        book_id BIGINT NOT NULL,
        last_chapter_id BIGINT NOT NULL,
        last_page_number INT NULL,
        updated_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_ReadingHistory_User FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id) ON DELETE CASCADE,
        CONSTRAINT FK_ReadingHistory_Book FOREIGN KEY (book_id) REFERENCES dbo.Books(book_id) ON DELETE CASCADE,
        CONSTRAINT FK_ReadingHistory_Chapter FOREIGN KEY (last_chapter_id) REFERENCES dbo.Chapters(chapter_id),
        CONSTRAINT UQ_ReadingHistory_User_Book UNIQUE (user_id, book_id)
    );
END
GO

-- 11. BẢNG ĐÁNH GIÁ SAO VÀ NHẬN XÉT (REVIEWS)
IF OBJECT_ID(N'dbo.Reviews', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Reviews (
        review_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        user_id BIGINT NOT NULL,
        book_id BIGINT NOT NULL,
        rating_star TINYINT NOT NULL,
        content NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        updated_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Reviews_User FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id),
        CONSTRAINT FK_Reviews_Book FOREIGN KEY (book_id) REFERENCES dbo.Books(book_id) ON DELETE CASCADE,
        CONSTRAINT UQ_Reviews_User_Book UNIQUE (user_id, book_id),
        CONSTRAINT CK_Reviews_Star CHECK (rating_star BETWEEN 1 AND 5)
    );
END
GO

-- 12. BẢNG BÌNH LUẬN (COMMENTS)
IF OBJECT_ID(N'dbo.Comments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Comments (
        comment_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        user_id BIGINT NOT NULL,
        book_id BIGINT NOT NULL,
        chapter_id BIGINT NULL,
        parent_comment_id BIGINT NULL,
        content NVARCHAR(1000) NOT NULL,
        is_hidden BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Comments_User FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id),
        CONSTRAINT FK_Comments_Book FOREIGN KEY (book_id) REFERENCES dbo.Books(book_id),
        CONSTRAINT FK_Comments_Chapter FOREIGN KEY (chapter_id) REFERENCES dbo.Chapters(chapter_id),
        CONSTRAINT FK_Comments_Parent FOREIGN KEY (parent_comment_id) REFERENCES dbo.Comments(comment_id)
    );
END
GO

-- 13. BẢNG KHIẾU NẠI & BÁO CÁO VI PHẠM (REPORTS)
IF OBJECT_ID(N'dbo.Reports', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Reports (
        report_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        reporter_id BIGINT NOT NULL,
        target_type VARCHAR(20) NOT NULL,
        target_id BIGINT NOT NULL,
        reason_type VARCHAR(50) NOT NULL,
        description NVARCHAR(1000) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING_REVIEW',
        admin_note NVARCHAR(500) NULL,
        resolved_by BIGINT NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        resolved_at DATETIME2 NULL,
        CONSTRAINT FK_Reports_Reporter FOREIGN KEY (reporter_id) REFERENCES dbo.Users(user_id),
        CONSTRAINT FK_Reports_Admin FOREIGN KEY (resolved_by) REFERENCES dbo.Users(user_id),
        CONSTRAINT CK_Reports_TargetType CHECK (target_type IN ('BOOK', 'CHAPTER', 'COMMENT', 'REVIEW')),
        CONSTRAINT CK_Reports_ReasonType CHECK (reason_type IN ('COPYRIGHT_VIOLATION', 'WRONG_ORIGINAL_INFO', 'OFFENSIVE_CONTENT', 'SPAM', 'OTHER')),
        CONSTRAINT CK_Reports_Status CHECK (status IN ('PENDING_REVIEW', 'RESOLVED', 'DISMISSED'))
    );
END
GO

-- 14. BẢNG THÔNG BÁO NGƯỜI DÙNG (NOTIFICATIONS)
IF OBJECT_ID(N'dbo.Notifications', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Notifications (
        notification_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        user_id BIGINT NOT NULL,
        title NVARCHAR(200) NOT NULL,
        content NVARCHAR(500) NOT NULL,
        link_url VARCHAR(255) NULL,
        is_read BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Notifications_User FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id) ON DELETE CASCADE
    );
END
GO

-- 15. BẢNG CẤU HÌNH HỆ THỐNG & BẢO TRÌ (SYSTEM_CONFIGS)
IF OBJECT_ID(N'dbo.SystemConfigs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SystemConfigs (
        config_key VARCHAR(50) PRIMARY KEY,
        config_value NVARCHAR(500) NOT NULL,
        description NVARCHAR(255) NULL,
        updated_at DATETIME2 NOT NULL DEFAULT SYSDATETIME()
    );
END
GO

-- =====================================================================
-- TRIGGER TỰ ĐỘNG CẬP NHẬT RATING TRUNG BÌNH CỦA ĐẦU SÁCH
-- =====================================================================
IF OBJECT_ID(N'dbo.trg_UpdateBookRating', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_UpdateBookRating;
GO

CREATE TRIGGER dbo.trg_UpdateBookRating
ON dbo.Reviews
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @AffectedBooks TABLE (book_id BIGINT);

    INSERT INTO @AffectedBooks (book_id)
    SELECT DISTINCT book_id FROM inserted
    UNION
    SELECT DISTINCT book_id FROM deleted;

    UPDATE B
    SET 
        rating_avg = ISNULL(R.AvgRating, 0.0),
        rating_count = ISNULL(R.TotalCount, 0),
        updated_at = SYSDATETIME()
    FROM dbo.Books B
    INNER JOIN @AffectedBooks A ON B.book_id = A.book_id
    OUTER APPLY (
        SELECT 
            CAST(AVG(CAST(rating_star AS DECIMAL(3,2))) AS DECIMAL(3,2)) AS AvgRating,
            COUNT(*) AS TotalCount
        FROM dbo.Reviews
        WHERE book_id = B.book_id
    ) R;
END
GO

-- =====================================================================
-- CHIẾN LƯỢC TẠO CHỈ MỤC TỐI ƯU HIỆU NĂNG (INDEXES)
-- =====================================================================
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Books_Status_Type_Personal' AND object_id = OBJECT_ID('dbo.Books'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Books_Status_Type_Personal ON dbo.Books (status, book_type, is_personal)
    INCLUDE (title, slug, cover_image, rating_avg, view_count);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Chapters_Book_Number' AND object_id = OBJECT_ID('dbo.Chapters'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Chapters_Book_Number ON dbo.Chapters (book_id, chapter_number, status);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ReadingHistory_User' AND object_id = OBJECT_ID('dbo.ReadingHistory'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_ReadingHistory_User ON dbo.ReadingHistory (user_id)
    INCLUDE (book_id, last_chapter_id, updated_at);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Notifications_User_Read' AND object_id = OBJECT_ID('dbo.Notifications'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Notifications_User_Read ON dbo.Notifications (user_id, is_read)
    INCLUDE (title, content, created_at);
END
GO

-- =====================================================================
-- DỮ LIỆU KHỞI TẠO BAN ĐẦU (SEED DATA)
-- =====================================================================

-- Thêm tài khoản Quản trị viên mặc định (Password: Admin@123)
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE username = 'admin')
BEGIN
    INSERT INTO dbo.Users (username, email, password_hash, full_name, role, status)
    VALUES ('admin', 'admin@docquang.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoO9yZkJdJtE0x1F2w8s9d6o9k7L1mN3.', N'Quản Trị Viên Hệ Thống', 'ROLE_ADMIN', 'ACTIVE');
END
GO

-- Khởi tạo danh mục Thể loại sách
IF NOT EXISTS (SELECT 1 FROM dbo.Categories)
BEGIN
    INSERT INTO dbo.Categories (name, slug, description) VALUES
    (N'Tiểu thuyết', 'tieu-thuyet', N'Các tác phẩm tiểu thuyết văn học đặc sắc trong và ngoài nước'),
    (N'Trinh thám', 'trinh-tham', N'Truyện trinh thám, phá án, điều tra ly kỳ và hồi hộp'),
    (N'Khoa học viễn tưởng', 'khoa-hoc-vien-tuong', N'Khoa học công nghệ tương lai, du hành vũ trụ và thời gian'),
    (N'Kỹ năng sống', 'ky-nang-song', N'Sách phát triển bản thân, kỹ năng tư duy và giao tiếp'),
    (N'Lịch sử - Triết học', 'lich-su-triet-hoc', N'Các tài liệu, sử thi và nghiên cứu lịch sử, tư tưởng triết học');
END
GO

-- Khởi tạo tham số cấu hình hệ thống
IF NOT EXISTS (SELECT 1 FROM dbo.SystemConfigs)
BEGIN
    INSERT INTO dbo.SystemConfigs (config_key, config_value, description) VALUES
    ('MAINTENANCE_MODE', 'false', N'Bật hoặc tắt chế độ bảo trì toàn trang (true/false)'),
    ('MAX_AI_SCAN_PAGES', '50', N'Số lượng trang ảnh tối đa cho một lượt xử lý ghép PDF bằng AI');
END
GO
