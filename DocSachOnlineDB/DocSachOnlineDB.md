# THIẾT KẾ CƠ SỞ DỮ LIỆU (DATABASE DESIGN)
## ĐỀ TÀI: XÂY DỰNG WEBSITE ĐỌC SÁCH ONLINE
*Hệ Quản trị Cơ sở Dữ liệu mục tiêu: **Microsoft SQL Server***
*Cơ sở đặc tả: Bám sát toàn bộ nghiệp vụ từ tài liệu **rules.md***

---

## 1. TỔNG QUAN VÀ DANH SÁCH BẢNG (TABLE LIST)

Hệ thống cơ sở dữ liệu được chuẩn hóa đạt chuẩn **3NF (Third Normal Form)**, bảo đảm tính toàn vẹn dữ liệu, hiệu năng truy vấn cao và phục vụ toàn bộ các luồng nghiệp vụ của 4 Actor:

| STT | Tên bảng (Table Name) | Ý nghĩa nghiệp vụ | Ghi chú quan hệ / Nghiệp vụ |
| :---: | :--- | :--- | :--- |
| 1 | **Users** | Lưu trữ thông tin tài khoản người dùng | Quản lý Độc giả, Tác giả, Admin; mã hóa BCrypt |
| 2 | **AuthorRequests** | Đơn đăng ký nâng quyền Tác giả | Quy trình Độc giả $\rightarrow$ Tác giả chờ Admin duyệt |
| 3 | **Categories** | Danh mục thể loại sách | Tiểu thuyết, Trinh thám, Khoa học,... |
| 4 | **OriginalPublishers** | Nhà xuất bản gốc | Khai báo bản quyền sách scan / đăng lại |
| 5 | **OriginalAuthors** | Tác giả gốc | Khai báo bản quyền tác giả thật của sách scan |
| 6 | **Books** | Thông tin đầu sách / tác phẩm | Phân loại Sách chữ / Sách giấy; Tủ cá nhân / Sách công khai |
| 7 | **BookCategories** | Bảng liên kết nhiều - nhiều (Books - Categories) | Một sách thuộc nhiều thể loại |
| 8 | **Chapters** | Nội dung các chương sách | Chứa text (Sách chữ) hoặc link PDF (Sách giấy); số thứ tự tăng dần |
| 9 | **Favorites** | Tủ sách yêu thích của độc giả | Theo dõi sách công khai, kích hoạt nhận thông báo |
| 10 | **ReadingHistory** | Lịch sử đọc dở của người dùng | Ghi nhớ chương/trang đang đọc dở cho nút "Đọc tiếp" |
| 11 | **Reviews** | Đánh giá sao (1-5 sao) và nhận xét sách | Mỗi độc giả đánh giá 1 lần duy nhất trên 1 đầu sách |
| 12 | **Comments** | Bình luận của độc giả ở sách hoặc chương | Hỗ trợ phản hồi đa cấp (Parent-Child comment) |
| 13 | **Reports** | Khiếu nại, báo cáo vi phạm | Báo cáo sách sai bản quyền, bình luận xấu gửi Admin |
| 14 | **Notifications** | Chuông thông báo gửi tới người dùng | Báo chương mới phát hành, kết quả duyệt đơn tác giả |
| 15 | **SystemConfigs** | Cấu hình tham số hệ thống | Cờ bật/tắt chế độ bảo trì (`maintenance_mode`), tham số AI |

---

## 2. CHI TIẾT CẤU TRÚC TỪNG BẢNG (DATA DICTIONARY)

---

### 2.1. Bảng `Users` (Người dùng)
Lưu thông tin xác thực, phân quyền và trạng thái của toàn bộ người dùng trong hệ sinh thái.

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `user_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã định danh người dùng duy nhất |
| `username` | `VARCHAR(50)` | **UQ** | Không | Duy nhất | Tên đăng nhập (viết liền, không dấu) |
| `email` | `VARCHAR(100)` | **UQ** | Không | Duy nhất | Địa chỉ email để xác thực, nhận thông báo |
| `password_hash` | `VARCHAR(255)` | | Không | | Mật khẩu đã băm bằng BCrypt |
| `full_name` | `NVARCHAR(100)` | | Không | | Họ và tên hiển thị của người dùng |
| `avatar_url` | `VARCHAR(500)` | | Có | NULL | Đường dẫn ảnh đại diện |
| `role` | `VARCHAR(20)` | | Không | `'ROLE_READER'`<br>`CHECK (role IN ('ROLE_READER', 'ROLE_AUTHOR', 'ROLE_ADMIN'))` | Vai trò tài khoản (Độc giả, Tác giả, Admin) |
| `status` | `VARCHAR(20)` | | Không | `'ACTIVE'`<br>`CHECK (status IN ('ACTIVE', 'BANNED'))` | Trạng thái tài khoản |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời gian tạo tài khoản |
| `updated_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời gian cập nhật thông tin gần nhất |

---

### 2.2. Bảng `AuthorRequests` (Đơn đăng ký nâng quyền Tác giả)
Quản lý quy trình Độc giả gửi hồ sơ xin cấp quyền Tác giả để Admin xét duyệt (theo quy tắc BR03, BR08).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `request_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã định danh đơn đăng ký |
| `user_id` | `BIGINT` | **FK** | Không | Tham chiếu `Users(user_id)` | Mã độc giả nộp đơn |
| `pen_name` | `NVARCHAR(100)` | | Không | | Bút danh tác giả đăng ký |
| `genres` | `NVARCHAR(255)` | | Có | | Thể loại sáng tác chủ đạo |
| `introduction` | `NVARCHAR(MAX)`| | Có | | Giới thiệu bản thân, tác phẩm mẫu |
| `copyright_agreed`| `BIT` | | Không | `1`<br>`CHECK (copyright_agreed = 1)` | Cam kết tuân thủ bản quyền |
| `status` | `VARCHAR(20)` | | Không | `'PENDING'`<br>`CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))` | Trạng thái xét duyệt |
| `admin_note` | `NVARCHAR(500)` | | Có | | Ghi chú phản hồi / lý do từ chối từ Admin |
| `reviewed_by` | `BIGINT` | **FK** | Có | Tham chiếu `Users(user_id)` | Admin thực hiện duyệt |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời gian gửi đơn |
| `reviewed_at` | `DATETIME2` | | Có | | Thời gian Admin xét duyệt |

---

### 2.3. Bảng `Categories` (Thể loại sách)
| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `category_id` | `INT` | **PK** | Không | `IDENTITY(1,1)` | Mã thể loại |
| `name` | `NVARCHAR(100)` | **UQ** | Không | | Tên thể loại (Tiểu thuyết, Trinh thám,...) |
| `slug` | `VARCHAR(120)` | **UQ** | Không | | Đường dẫn thân thiện SEO (`tieu-thuyet`) |
| `description` | `NVARCHAR(500)` | | Có | | Mô tả ngắn về thể loại |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Ngày tạo |

---

### 2.4. Bảng `OriginalPublishers` (Nhà xuất bản gốc)
Bắt buộc khai báo khi Tác giả đăng sách scan từ sách giấy hoặc sách có bản quyền (theo BR14).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `publisher_id` | `INT` | **PK** | Không | `IDENTITY(1,1)` | Mã nhà xuất bản gốc |
| `name` | `NVARCHAR(200)` | **UQ** | Không | | Tên NXB gốc (NXB Trẻ, NXB Kim Đồng,...) |
| `description` | `NVARCHAR(500)` | | Có | | Thông tin địa chỉ / ghi chú NXB |

---

### 2.5. Bảng `OriginalAuthors` (Tác giả gốc)
Bắt buộc khai báo đối với sách scan hoặc sách sưu tầm/dịch thuật (theo BR14).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `original_author_id`| `INT` | **PK** | Không | `IDENTITY(1,1)` | Mã tác giả gốc |
| `name` | `NVARCHAR(150)` | | Không | | Tên tác giả gốc thực sự của tác phẩm |
| `bio` | `NVARCHAR(MAX)` | | Có | | Tiểu sử tóm tắt tác giả gốc |

---

### 2.6. Bảng `Books` (Đầu sách / Tác phẩm)
Thực thể trung tâm quản lý toàn bộ sách trong hệ sinh thái (bao gồm Sách chữ, Sách giấy, Sách cá nhân và Sách công khai).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `book_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã định danh đầu sách |
| `title` | `NVARCHAR(255)` | | Không | | Tựa đề sách |
| `slug` | `VARCHAR(280)` | **UQ** | Không | | Đường dẫn thân thiện SEO |
| `cover_image` | `VARCHAR(500)` | | Có | | URL ảnh bìa sách |
| `summary` | `NVARCHAR(MAX)`| | Có | | Tóm tắt nội dung cốt truyện |
| `book_type` | `VARCHAR(20)` | | Không | `CHECK (book_type IN ('TEXT_BOOK', 'PAPER_SCANNED'))` | Hình thức sách: Sách chữ hoặc Sách giấy |
| `status` | `VARCHAR(20)` | | Không | `'DRAFT'`<br>`CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'REJECTED', 'HIDDEN'))` | Trạng thái kiểm duyệt xuất bản |
| `is_personal` | `BIT` | | Không | `0` | `1`: Tủ sách cá nhân (riêng tư); `0`: Sách xuất bản công khai |
| `allow_download` | `BIT` | | Không | `1` | Cho phép độc giả tải file sách về đọc offline |
| `is_scanned_copyright`| `BIT` | | Không | `0` | `1`: Là sách scan giấy / có bản quyền gốc |
| `original_author_id`| `INT` | **FK** | Có | Tham chiếu `OriginalAuthors` | Khóa ngoại tác giả gốc (nếu có) |
| `original_author_name`| `NVARCHAR(150)`| | Có | | Lưu dự phòng tên tác giả gốc nhập tay |
| `original_publisher_id`| `INT` | **FK** | Có | Tham chiếu `OriginalPublishers` | Khóa ngoại NXB gốc (nếu có) |
| `original_publisher_name`| `NVARCHAR(200)`| | Có | | Lưu dự phòng tên NXB gốc nhập tay |
| `created_by` | `BIGINT` | **FK** | Không | Tham chiếu `Users(user_id)` | Tài khoản tạo sách (Độc giả, Tác giả, Admin) |
| `view_count` | `BIGINT` | | Không | `0` | Tổng lượt xem/đọc sách |
| `rating_avg` | `DECIMAL(3,2)` | | Không | `0.00`<br>`CHECK (rating_avg >= 0.0 AND rating_avg <= 5.0)` | Điểm đánh giá sao trung bình (1 - 5) |
| `rating_count` | `INT` | | Không | `0` | Tổng số lượt người dùng đã đánh giá sao |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Ngày tạo sách |
| `updated_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Ngày cập nhật |

---

### 2.7. Bảng `BookCategories` (Liên kết Sách - Thể loại)
Thể hiện mối quan hệ nhiều - nhiều giữa Sách và Danh mục Thể loại.

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `book_id` | `BIGINT` | **PK, FK** | Không | Tham chiếu `Books(book_id)` | Mã sách |
| `category_id` | `INT` | **PK, FK** | Không | Tham chiếu `Categories(category_id)` | Mã thể loại |

---

### 2.8. Bảng `Chapters` (Chương sách)
Lưu trữ nội dung chi tiết của từng chương sách (văn bản đối với Sách chữ hoặc đường dẫn file PDF đối với Sách giấy).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `chapter_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã định danh chương |
| `book_id` | `BIGINT` | **FK** | Không | Tham chiếu `Books(book_id)` | Thuộc về cuốn sách nào |
| `chapter_number`| `INT` | | Không | `CHECK (chapter_number > 0)` | Số thứ tự chương (1, 2, 3...) |
| `title` | `NVARCHAR(255)` | | Không | | Tên tiêu đề chương |
| `content_text` | `NVARCHAR(MAX)`| | Có | | Nội dung văn bản (dành cho **Sách chữ**) |
| `pdf_file_url` | `VARCHAR(500)` | | Có | | URL file PDF lưu trên server/cloud (dành cho **Sách giấy**) |
| `status` | `VARCHAR(20)` | | Không | `'PENDING_APPROVAL'`<br>`CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'PUBLISHED', 'REJECTED'))` | Trạng thái xuất bản chương |
| `word_count` | `INT` | | Không | `0` | Số lượng từ trong chương (thống kê) |
| `view_count` | `BIGINT` | | Không | `0` | Lượt đọc của riêng chương này |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời gian tạo chương |
| `updated_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời gian cập nhật gần nhất |

> 📌 **Ràng buộc duy nhất:** `UNIQUE (book_id, chapter_number)` để đảm bảo trong cùng một cuốn sách không thể có hai chương trùng số thứ tự (theo quy tắc BR12).

---

### 2.9. Bảng `Favorites` (Tủ sách yêu thích)
Lưu các cuốn sách công khai mà độc giả theo dõi để nhận thông báo tự động (theo BR10).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `user_id` | `BIGINT` | **PK, FK** | Không | Tham chiếu `Users(user_id)` | Mã độc giả |
| `book_id` | `BIGINT` | **PK, FK** | Không | Tham chiếu `Books(book_id)` | Mã sách công khai được yêu thích |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Ngày thêm vào tủ yêu thích |

---

### 2.10. Bảng `ReadingHistory` (Lịch sử đọc dở)
Lưu vị trí chương/trang người dùng đang đọc dở để phục vụ nút "Đọc tiếp" (theo BR09, UC02, UC03).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `history_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã định danh bản ghi lịch sử |
| `user_id` | `BIGINT` | **FK** | Không | Tham chiếu `Users(user_id)` | Mã độc giả |
| `book_id` | `BIGINT` | **FK** | Không | Tham chiếu `Books(book_id)` | Mã sách đang đọc |
| `last_chapter_id`| `BIGINT` | **FK** | Không | Tham chiếu `Chapters(chapter_id)` | Chương đang đọc dở gần nhất |
| `last_page_number`| `INT` | | Có | NULL | Trang đang đọc dở (nếu là Sách giấy) |
| `updated_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời điểm đọc dở gần nhất |

> 📌 **Ràng buộc duy nhất:** `UNIQUE (user_id, book_id)` – Mỗi người dùng đối với một cuốn sách chỉ lưu đúng 1 vị trí đọc dở mới nhất.

---

### 2.11. Bảng `Reviews` (Đánh giá sao & Nhận xét)
Lưu điểm sao (1 - 5) và bài nhận xét của độc giả đối với sách (theo BR17).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `review_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã đánh giá |
| `user_id` | `BIGINT` | **FK** | Không | Tham chiếu `Users(user_id)` | Người đánh giá |
| `book_id` | `BIGINT` | **FK** | Không | Tham chiếu `Books(book_id)` | Sách được đánh giá |
| `rating_star` | `TINYINT` | | Không | `CHECK (rating_star BETWEEN 1 AND 5)` | Điểm chấm từ 1 đến 5 sao |
| `content` | `NVARCHAR(MAX)`| | Có | | Bài viết nhận xét chi tiết |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Ngày đăng đánh giá |
| `updated_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Ngày sửa đổi đánh giá |

> 📌 **Ràng buộc duy nhất:** `UNIQUE (user_id, book_id)` – Một độc giả chỉ được chấm sao 1 lần duy nhất cho một cuốn sách (nhưng có quyền sửa lại số sao).

---

### 2.12. Bảng `Comments` (Bình luận tương tác)
Quản lý các thảo luận của độc giả ở cấp độ sách hoặc cấp độ từng chương (hỗ trợ thảo luận theo luồng Parent - Child).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `comment_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã bình luận |
| `user_id` | `BIGINT` | **FK** | Không | Tham chiếu `Users(user_id)` | Người viết bình luận |
| `book_id` | `BIGINT` | **FK** | Không | Tham chiếu `Books(book_id)` | Bình luận cho cuốn sách nào |
| `chapter_id` | `BIGINT` | **FK** | Có | Tham chiếu `Chapters(chapter_id)` | Bình luận ở chương cụ thể (nếu có) |
| `parent_comment_id`| `BIGINT` | **FK** | Có | Tham chiếu `Comments(comment_id)` | Trả lời bình luận gốc (reply) |
| `content` | `NVARCHAR(1000)`| | Không | | Nội dung văn bản bình luận |
| `is_hidden` | `BIT` | | Không | `0` | `1`: Bị Admin ẩn do vi phạm nội dung |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời gian bình luận |

---

### 2.13. Bảng `Reports` (Khiếu nại / Báo cáo vi phạm)
Hệ thống tiếp nhận phản ánh vi phạm bản quyền hoặc nội dung xấu từ cộng đồng (theo BR15, BR16).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `report_id` | `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã đơn khiếu nại |
| `reporter_id` | `BIGINT` | **FK** | Không | Tham chiếu `Users(user_id)` | Người gửi báo cáo |
| `target_type` | `VARCHAR(20)` | | Không | `CHECK (target_type IN ('BOOK', 'CHAPTER', 'COMMENT', 'REVIEW'))` | Đối tượng bị báo cáo |
| `target_id` | `BIGINT` | | Không | | ID của đối tượng bị báo cáo |
| `reason_type` | `VARCHAR(50)` | | Không | `CHECK (reason_type IN ('COPYRIGHT_VIOLATION', 'WRONG_ORIGINAL_INFO', 'OFFENSIVE_CONTENT', 'SPAM', 'OTHER'))` | Loại vi phạm |
| `description` | `NVARCHAR(1000)`| | Không | | Mô tả chi tiết bằng chứng vi phạm |
| `status` | `VARCHAR(20)` | | Không | `'PENDING_REVIEW'`<br>`CHECK (status IN ('PENDING_REVIEW', 'RESOLVED', 'DISMISSED'))` | Trạng thái xử lý của Admin |
| `admin_note` | `NVARCHAR(500)` | | Có | | Ghi chú quyết định xử lý của Admin |
| `resolved_by` | `BIGINT` | **FK** | Có | Tham chiếu `Users(user_id)` | Admin xử lý đơn |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời điểm gửi báo cáo |
| `resolved_at` | `DATETIME2` | | Có | | Thời điểm Admin giải quyết |

---

### 2.14. Bảng `Notifications` (Thông báo người dùng)
Gửi thông báo chương mới hoặc thông báo kết quả duyệt tác giả, xử lý báo cáo.

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Giá trị mặc định / Ràng buộc | Diễn giải |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `notification_id`| `BIGINT` | **PK** | Không | `IDENTITY(1,1)` | Mã thông báo |
| `user_id` | `BIGINT` | **FK** | Không | Tham chiếu `Users(user_id)` | Người nhận thông báo |
| `title` | `NVARCHAR(200)` | | Không | | Tiêu đề thông báo |
| `content` | `NVARCHAR(500)` | | Không | | Nội dung chi tiết thông báo |
| `link_url` | `VARCHAR(255)` | | Có | | Đường dẫn chuyển hướng khi bấm vào |
| `is_read` | `BIT` | | Không | `0` | `0`: Chưa đọc; `1`: Đã đọc |
| `created_at` | `DATETIME2` | | Không | `SYSDATETIME()` | Thời gian tạo thông báo |

---

### 2.15. Bảng `SystemConfigs` (Tham số & Cấu hình hệ thống)
Lưu cấu hình vận hành và chế độ bảo trì toàn trang (theo BR19).

| Tên cột | Kiểu dữ liệu | Khóa | Cho phép NULL | Diễn giải |
| :--- | :--- | :---: | :---: | :--- |
| `config_key` | `VARCHAR(50)` | **PK** | Không | Tên tham số (VD: `MAINTENANCE_MODE`, `AI_MAX_PAGES`) |
| `config_value`| `NVARCHAR(500)`| | Không | Giá trị cấu hình (`true`, `false`, `50`) |
| `description` | `NVARCHAR(255)` | | Có | Ý nghĩa của tham số |
| `updated_at` | `DATETIME2` | | Không | Ngày thay đổi tham số |

---

## 3. BẢNG TỔNG HỢP CÁC QUAN HỆ KHÓA NGOẠI (RELATIONSHIPS)

| Bảng nguồn (Foreign Table) | Cột khóa ngoại | Bảng đích (Primary Table) | Cột khóa chính | Ý nghĩa quan hệ | Quy tắc xóa (ON DELETE) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `AuthorRequests` | `user_id` | `Users` | `user_id` | Độc giả gửi đơn nâng quyền | `CASCADE` |
| `AuthorRequests` | `reviewed_by` | `Users` | `user_id` | Admin phê duyệt đơn | `NO ACTION` |
| `Books` | `created_by` | `Users` | `user_id` | Người đăng / tạo sách | `NO ACTION` |
| `Books` | `original_author_id` | `OriginalAuthors` | `original_author_id` | Tác giả gốc của sách | `SET NULL` |
| `Books` | `original_publisher_id`| `OriginalPublishers` | `publisher_id` | NXB gốc của sách | `SET NULL` |
| `BookCategories` | `book_id` | `Books` | `book_id` | Sách thuộc thể loại | `CASCADE` |
| `BookCategories` | `category_id` | `Categories` | `category_id` | Thể loại liên kết | `CASCADE` |
| `Chapters` | `book_id` | `Books` | `book_id` | Chương thuộc cuốn sách | `CASCADE` |
| `Favorites` | `user_id` | `Users` | `user_id` | Người dùng đánh dấu yêu thích | `CASCADE` |
| `Favorites` | `book_id` | `Books` | `book_id` | Sách được yêu thích | `CASCADE` |
| `ReadingHistory` | `user_id` | `Users` | `user_id` | Độc giả có lịch sử đọc | `CASCADE` |
| `ReadingHistory` | `book_id` | `Books` | `book_id` | Sách đang đọc dở | `CASCADE` |
| `ReadingHistory` | `last_chapter_id` | `Chapters` | `chapter_id` | Chương đọc dở gần nhất | `NO ACTION` |
| `Reviews` | `user_id` | `Users` | `user_id` | Độc giả đánh giá | `NO ACTION` |
| `Reviews` | `book_id` | `Books` | `book_id` | Sách nhận đánh giá | `CASCADE` |
| `Comments` | `user_id` | `Users` | `user_id` | Người viết bình luận | `NO ACTION` |
| `Comments` | `book_id` | `Books` | `book_id` | Sách nhận bình luận | `NO ACTION` |
| `Comments` | `chapter_id` | `Chapters` | `chapter_id` | Chương nhận bình luận | `NO ACTION` |
| `Comments` | `parent_comment_id` | `Comments` | `comment_id` | Bình luận cha (reply) | `NO ACTION` |
| `Reports` | `reporter_id` | `Users` | `user_id` | Người gửi khiếu nại | `NO ACTION` |
| `Reports` | `resolved_by` | `Users` | `user_id` | Admin giải quyết khiếu nại | `NO ACTION` |
| `Notifications` | `user_id` | `Users` | `user_id` | Người nhận thông báo | `CASCADE` |

---

## 4. BẢNG QUY TẮC RÀNG BUỘC TOÀN VẸN (INTEGRITY CONSTRAINTS & TRIGGERS)

1. **Ràng buộc số thứ tự chương (BR12):**
   * Trong cùng một cuốn sách (`book_id`), không được phép có hai chương trùng nhau về `chapter_number`.
   * Cài đặt bằng ràng buộc `UNIQUE (book_id, chapter_number)` trên bảng `Chapters`.
2. **Ràng buộc đánh giá duy nhất (BR17):**
   * Một người dùng chỉ được đánh giá 1 lần duy nhất cho mỗi cuốn sách (`UNIQUE (user_id, book_id)` trên bảng `Reviews`), nhưng được phép UPDATE lại số sao.
3. **Trigger tự động cập nhật Rating trung bình của sách:**
   * Khi có thao tác INSERT, UPDATE hoặc DELETE trên bảng `Reviews`, một Trigger tên `trg_UpdateBookRating` sẽ tự động tính toán lại `AVG(CAST(rating_star AS DECIMAL(3,2)))` và `COUNT(*)` rồi ghi ngược vào cột `rating_avg` và `rating_count` của bảng `Books`.
4. **Trigger kiểm soát bản quyền sách scan (BR14):**
   * Nếu sách có cờ `is_scanned_copyright = 1` hoặc `book_type = 'PAPER_SCANNED'`, bắt buộc trường `original_author_name` (hoặc `original_author_id`) và `original_publisher_name` (hoặc `original_publisher_id`) không được để trống khi gửi duyệt xuất bản (`status = 'PENDING_APPROVAL'`).

---

## 5. TỐI ƯU HÓA HIỆU NĂNG & CHỈ MỤC (INDEXING STRATEGY)

Để đảm bảo hệ thống phản hồi nhanh với lượng người đọc lớn:
1. `IX_Books_Status_Type`: Tạo chỉ mục trên `(status, book_type, is_personal)` phục vụ truy vấn trang chủ và danh sách sách công khai.
2. `IX_Books_Title_Slug`: Phục vụ tìm kiếm sách theo tên và truy cập nhanh qua URL slug.
3. `IX_Chapters_Book_Number`: Chỉ mục trên `(book_id, chapter_number, status)` phục vụ lấy nhanh nội dung chương kế tiếp / chương trước trong Trình đọc sách.
4. `IX_ReadingHistory_User`: Tăng tốc độ truy vấn danh sách sách đọc dở trên trang cá nhân.
5. `IX_Notifications_User_Read`: Phục vụ lấy nhanh số lượng thông báo chưa đọc hiển thị lên thanh Header.
