# Spec: Refactor MVC — Tách biệt View/Controller/Model

## 1. Tổng quan

### Bối cảnh

Dự án **Book Library** sử dụng Next.js App Router + Supabase. Build thành công nhưng kiến trúc chưa tuân thủ MVC nghiêm ngặt: **10 pages** đang gọi Supabase queries trực tiếp (View chứa logic Controller), vi phạm nguyên tắc tách biệt tầng. Ngoài ra, nhiều chức năng trong specs (FR-005, FR-013→020, FR-023, FR-029, FR-033, FR-034) chưa được triển khai.

### Mục tiêu

1. **Tách biệt MVC rõ ràng**: Mọi data fetching phải qua `server/actions/` (Controller), pages chỉ render (View)
2. **Bổ sung features thiếu**: Author module, Reviews, Subscribe, Profile, Reading history
3. **Loại bỏ `any` cast**: Regenerate Supabase types, dùng generics đúng cách

### Phạm vi

- ✅ Trong phạm vi: Refactor data queries, thêm server actions mới, tạo pages/components thiếu
- ❌ Ngoài phạm vi: Tích hợp cổng thanh toán, real-time features, Supabase Storage migration

---

## 2. Các vai trò người dùng (Actors)

| Actor | Mô tả | Quyền |
|---|---|---|
| **Guest** | Khách chưa đăng nhập | Xem sách/chapter công khai, đăng ký |
| **Reader** | Người đọc đã đăng nhập | Mua sách, đọc premium, review, subscribe, xem thư viện |
| **Author** | Tác giả đã xác minh | Quản lý sách/chapter cá nhân, xem thống kê |
| **Admin** | Quản trị viên | Toàn quyền CRUD, quản lý users, duyệt nội dung |

---

## 3. Yêu cầu chức năng (Functional Requirements)

### 3.1 Nhóm A: Refactor MVC — Di chuyển data queries (10 pages)

#### FR-R01: Homepage data fetching

- **Hiện tại**: `(main)/page.tsx` gọi Supabase trực tiếp để lấy featured books + categories
- **Yêu cầu**: Tạo `getFeaturedBooks()` và `getPopularCategories()` trong `books.actions.ts` / `categories.actions.ts`
- **Acceptance**: Page chỉ import và gọi server action, không import `createSupabaseServer`

#### FR-R02: Books listing data fetching

- **Hiện tại**: `books/page.tsx` build query phức tạp (filter, search, pagination) trực tiếp
- **Yêu cầu**: Tạo `getPublishedBooks(filters: BookFilters)` trong `books.actions.ts` trả về `PaginationResult`
- **Acceptance**: Toàn bộ logic filter/search/pagination nằm trong server action

#### FR-R03: Book detail data fetching

- **Hiện tại**: `books/[slug]/page.tsx` query book với chapters + reviews + author trực tiếp
- **Yêu cầu**: Tạo `getBookBySlug(slug: string)` trả về `BookWithChapters` kèm reviews
- **Acceptance**: Page nhận dữ liệu đã typed, không dùng `as any`

#### FR-R04: Library page data fetching

- **Hiện tại**: `library/page.tsx` query purchases + reading_progress trực tiếp
- **Yêu cầu**: Tạo `getUserPurchases()` và `getUserReadingProgress()` trong actions mới
- **Acceptance**: Page không import Supabase client, sử dụng typed responses

#### FR-R05: Author detail data fetching

- **Hiện tại**: `authors/[authorId]/page.tsx` query author_profiles + books trực tiếp
- **Yêu cầu**: Tạo `getAuthorProfile(authorId)` và `getAuthorBooks(authorId)` trong actions mới
- **Acceptance**: Page chỉ render, không chứa Supabase queries

#### FR-R06: Admin dashboard data fetching

- **Hiện tại**: `admin/page.tsx` gọi 6 queries đồng thời trực tiếp
- **Yêu cầu**: Tạo `getDashboardStats()` trả về object chứa counts + latest items
- **Acceptance**: Tất cả logic aggregation nằm trong server action

#### FR-R07: Admin book edit data fetching

- **Hiện tại**: `admin/books/[bookId]/edit/page.tsx` query book trực tiếp
- **Yêu cầu**: Tạo `getBookById(bookId)` trong `books.actions.ts`
- **Acceptance**: Page không import `createSupabaseServer`

#### FR-R08: Admin chapters list data fetching

- **Hiện tại**: `admin/books/[bookId]/chapters/page.tsx` query book + chapters trực tiếp
- **Yêu cầu**: Tạo `getBookWithChaptersList(bookId)` trong `chapters.actions.ts`
- **Acceptance**: Page không tạo Supabase client instance

#### FR-R09: Admin chapter edit data fetching

- **Hiện tại**: `admin/books/[bookId]/chapters/[chapterId]/edit/page.tsx` query chapter trực tiếp
- **Yêu cầu**: Tạo `getChapterById(bookId, chapterId)` trong `chapters.actions.ts`
- **Acceptance**: Page không chứa logic data access

#### FR-R10: Reader page data fetching

- **Hiện tại**: `read/[bookSlug]/[chapterSlug]/page.tsx` query chapter + book trực tiếp
- **Yêu cầu**: Tạo `getChapterForReading(bookSlug, chapterSlug)` trong `chapters.actions.ts`
- **Acceptance**: Page nhận typed chapter object, không dùng `as any`

---

### 3.2 Nhóm B: Features mới — Author Module (FR-013→020)

#### FR-B01: Đăng ký hồ sơ tác giả

- **Mô tả**: Reader có thể tạo hồ sơ tác giả (pen_name, bio, social_links)
- **Acceptance**: Form tạo author_profile liên kết user_id, chuyển role thành AUTHOR

#### FR-B02: Cập nhật hồ sơ tác giả

- **Mô tả**: Author cập nhật pen_name, bio, avatar, social links
- **Acceptance**: Form edit với validation, cập nhật thành công hiển thị thông báo

#### FR-B03: Trang "Sách của tôi" cho Author

- **Mô tả**: Danh sách sách của tác giả đang đăng nhập (published + draft)
- **Acceptance**: Hiển thị đúng sách của author, có nút thêm/sửa/xóa

#### FR-B04: Author Dashboard thống kê

- **Mô tả**: Hiển thị số sách, lượt đọc, doanh thu cá nhân
- **Acceptance**: Chỉ hiển thị data của author hiện tại, số liệu chính xác

---

### 3.3 Nhóm C: Features mới — Reader

#### FR-C01: Trang hồ sơ cá nhân

- **Mô tả**: Reader xem/sửa name, email, avatar
- **Acceptance**: Form edit profile, cập nhật profiles table qua server action

#### FR-C02: Đánh giá sách (Reviews)

- **Mô tả**: Reader đã đọc sách có thể tạo review (1-5 sao + nội dung)
- **Acceptance**: Mỗi user 1 review/sách, hiển thị trên book detail, có thể sửa/xóa review

#### FR-C03: Subscribe tác giả

- **Mô tả**: Reader follow/unfollow tác giả
- **Acceptance**: Toggle button trên author page, lưu vào subscriptions table

#### FR-C04: Lịch sử đọc

- **Mô tả**: Trang hiển thị reading_progress với thông tin sách/chapter, phần trăm, thời gian đọc gần nhất
- **Acceptance**: Sắp xếp theo `last_read_at` desc, pagination, link tới tiếp tục đọc

---

### 3.4 Nhóm D: Type Safety

#### FR-D01: Regenerate Supabase types

- **Mô tả**: Dùng `npx supabase gen types typescript` để tạo types tự động
- **Acceptance**: `Database` generic hoạt động đúng, loại bỏ mọi `as any` cast

---

## 4. User Scenarios & Testing

### Scenario 1: Guest duyệt Homepage

1. Guest mở trang chủ
2. Hệ thống gọi `getFeaturedBooks()` và `getPopularCategories()` (qua server actions)
3. Hiển thị 8 sách nổi bật + 8 danh mục
4. **Expected**: Không có lỗi, data hiển thị đúng, không có Supabase import trong page component

### Scenario 2: Reader xem thư viện cá nhân

1. Reader đăng nhập và mở `/library`
2. Hệ thống gọi `getUserPurchases()` và `getUserReadingProgress()`
3. Hiển thị danh sách mua hàng + tiến độ đọc
4. **Expected**: Dữ liệu typed đúng, không có `any` cast

### Scenario 3: Author tạo hồ sơ

1. Reader truy cập `/author/register`
2. Điền pen_name, bio, và submit
3. Hệ thống tạo `author_profiles` record, cập nhật role thành AUTHOR
4. **Expected**: Chuyển hướng về Author dashboard với role mới

### Scenario 4: Reader đánh giá sách

1. Reader mở detail sách đã đọc
2. Click "Viết đánh giá", điền 4 sao + nội dung
3. Submit → hiển thị review mới trên trang sách
4. **Expected**: Mỗi user chỉ 1 review/sách, rating 1-5

---

## 5. Key Entities

| Entity | Bảng DB | Đã có | Cần thêm |
|---|---|---|---|
| Book | `books` | ✅ | Read actions |
| Chapter | `chapters` | ✅ | Read actions |
| Author Profile | `author_profiles` | ✅ (DB) | CRUD actions + pages |
| Profile/User | `profiles` | ✅ (DB) | Edit action + profile page |
| Review | `reviews` | ✅ (DB) | CRUD actions + UI components |
| Subscription | `subscriptions` | ✅ (DB) | Toggle action + button |
| Reading Progress | `reading_progress` | ✅ (DB) | Read action + history page |
| Purchase | `purchases` | ✅ (DB) | Read action (refactor) |

---

## 6. Success Criteria

| # | Tiêu chí | Đo lường |
|---|---|---|
| SC-1 | Không có page nào import `createSupabaseServer` trực tiếp | `grep -r "createSupabaseServer" src/app/` trả về 0 kết quả |
| SC-2 | Tất cả data access qua `server/actions/` | Mỗi page chỉ import từ `@/server/actions/*` |
| SC-3 | Không có `as any` cast nào còn lại trong pages | `grep -r "as any" src/app/` trả về 0 kết quả |
| SC-4 | Build thành công không lỗi | `npm run build` exit code 0 |
| SC-5 | Author module có ≥ 4 trang + 4 server actions | Pages: register, edit, my-books, dashboard |
| SC-6 | Reviews hiển thị + tạo/sửa/xóa từ book detail | UI components + server actions hoàn chỉnh |
| SC-7 | FR coverage tăng từ 46% lên ≥ 75% | ≥ 29/39 FR đạt status ✅ |

---

## 7. Assumptions

1. Database schema hiện tại (`001_initial_schema.sql`) không cần thay đổi — tất cả bảng cần thiết đã tồn tại
2. RLS policies hiện có đủ cho các actions mới (profiles, reviews, subscriptions đã có policies)
3. Supabase project đã được thiết lập và có thể chạy `npx supabase gen types typescript`
4. Không cần tích hợp cổng thanh toán thực trong phase này — purchases tạo manual
5. File upload (PDF/images) giữ nguyên flow hiện tại qua `/api/upload`

---

## 8. Dependencies & Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Supabase types regeneration thay đổi structure | Cao | Chạy gen types trước, review diff |
| RLS policies thiếu cho admin read operations | Trung bình | Thêm policies cho admin role |
| Performance khi tách queries | Thấp | Server actions vẫn chạy server-side, không thêm latency |

---

## 9. Out of Scope

- Tích hợp cổng thanh toán (VNPay, Stripe) — chỉ tạo purchase records
- Notification system cho subscriptions
- Real-time updates (Supabase Realtime)
- Email xác thực / Magic Link
- Duyệt sách workflow (submit → review → approve)
- Danh sách yêu thích (Favorites/Bookmarks)
