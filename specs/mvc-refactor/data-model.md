# Data Model: MVC Refactor — Book Library

## Phase 1 Design Output

---

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS {
        uuid id PK
        text email
        text full_name
        user_role role "reader | author | admin"
        timestamptz created_at
    }

    AUTHOR_PROFILES {
        uuid id PK
        uuid user_id FK
        text pen_name
        text bio
        text avatar_url
        timestamptz created_at
    }

    CATEGORIES {
        uuid id PK
        text name
        text slug
        text description
    }

    BOOKS {
        uuid id PK
        text title
        text slug
        text description
        text cover_image_url
        uuid author_id FK
        uuid category_id FK
        numeric price
        boolean is_free
        book_status status "draft | published | archived"
        timestamptz created_at
        timestamptz updated_at
    }

    CHAPTERS {
        uuid id PK
        uuid book_id FK
        text title
        text slug
        text content
        integer order_index
        boolean is_free
        chapter_status status "draft | published"
        timestamptz created_at
    }

    REVIEWS {
        uuid id PK
        uuid book_id FK
        uuid user_id FK
        integer rating "1-5"
        text comment
        timestamptz created_at
    }

    PURCHASES {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        numeric amount
        purchase_status status "pending | completed | refunded"
        timestamptz created_at
    }

    READING_PROGRESS {
        uuid id PK
        uuid user_id FK
        uuid chapter_id FK
        uuid book_id FK
        integer progress_percent
        timestamptz last_read_at
    }

    SUBSCRIPTIONS {
        uuid id PK
        uuid subscriber_id FK
        uuid author_id FK
        timestamptz created_at
    }

    BOOK_CATEGORIES {
        uuid book_id FK
        uuid category_id FK
    }

    USERS ||--o| AUTHOR_PROFILES : "has"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ PURCHASES : "makes"
    USERS ||--o{ READING_PROGRESS : "tracks"
    USERS ||--o{ SUBSCRIPTIONS : "subscribes"

    AUTHOR_PROFILES ||--o{ BOOKS : "writes"
    AUTHOR_PROFILES ||--o{ SUBSCRIPTIONS : "receives"

    BOOKS ||--o{ CHAPTERS : "contains"
    BOOKS ||--o{ REVIEWS : "receives"
    BOOKS ||--o{ PURCHASES : "sold_via"
    BOOKS ||--o{ READING_PROGRESS : "tracked_in"
    BOOKS }o--o{ CATEGORIES : "belongs_to"
```

---

## Composite Types (Server Action Outputs)

> Đây là các types được return bởi server actions → pages nhận typed objects thay vì `as any`.

### Books Domain

```typescript
// Homepage featured
interface FeaturedBook {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  author: { pen_name: string } | null;
}

// Books listing page
interface BookListItem extends FeaturedBook {
  description: string | null;
  price: number;
  is_free: boolean;
  category: { name: string; slug: string } | null;
  avg_rating: number | null;
  review_count: number;
}

// Book detail page
interface BookDetail {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  price: number;
  is_free: boolean;
  status: BookStatus;
  created_at: string;
  author: {
    id: string;
    pen_name: string;
    bio: string | null;
    avatar_url: string | null;
    user_id: string;
  } | null;
  category: { name: string; slug: string } | null;
  chapters: ChapterListItem[];
  reviews: ReviewItem[];
}
```

### Chapters Domain

```typescript
interface ChapterListItem {
  id: string;
  title: string;
  slug: string;
  order_index: number;
  is_free: boolean;
  status: ChapterStatus;
}

interface ChapterContent extends ChapterListItem {
  content: string;
  book: {
    id: string;
    title: string;
    slug: string;
    author_id: string;
  };
}
```

### Reviews Domain

```typescript
interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user: { full_name: string } | null;
}
```

### Author Domain

```typescript
interface AuthorPublicProfile {
  id: string;
  pen_name: string;
  bio: string | null;
  avatar_url: string | null;
  user_id: string;
  subscriber_count: number;
  book_count: number;
}

interface AuthorDashboardStats {
  total_books: number;
  total_reviews: number;
  total_subscribers: number;
  avg_rating: number | null;
  recent_reviews: ReviewItem[];
}
```

### Library Domain

```typescript
interface UserPurchase {
  id: string;
  amount: number;
  created_at: string;
  book: FeaturedBook;
}

interface UserReadingProgress {
  book: FeaturedBook;
  chapter_title: string;
  progress_percent: number;
  last_read_at: string;
}
```

### Admin Domain

```typescript
interface AdminDashboardStats {
  total_books: number;
  total_users: number;
  total_categories: number;
  total_purchases: number;
  latest_books: FeaturedBook[];
  latest_users: { id: string; full_name: string; email: string; created_at: string }[];
}
```

---

## Server Action → Page Mapping

| Server Action | Return Type | Used By Page(s) |
|--------------|-------------|-----------------|
| `getFeaturedBooks()` | `ActionResult<FeaturedBook[]>` | Homepage |
| `getPublishedBooks(filters)` | `ActionResult<PaginationResult<BookListItem>>` | Books listing |
| `getBookDetailBySlug(slug)` | `ActionResult<BookDetail>` | Book detail |
| `getBookById(bookId)` | `ActionResult<Book>` | Admin book edit |
| `getAllCategories()` | `ActionResult<Category[]>` | Books listing, Admin |
| `getPopularCategories()` | `ActionResult<Category[]>` | Homepage |
| `getChapterForReading(bookSlug, chapterSlug)` | `ActionResult<ChapterContent>` | Reader page |
| `getBookWithChaptersList(bookId)` | `ActionResult<{book: Book; chapters: ChapterListItem[]}>` | Admin chapters |
| `getChapterById(bookId, chapterId)` | `ActionResult<Chapter>` | Admin chapter edit |
| `getDashboardStats()` | `ActionResult<AdminDashboardStats>` | Admin dashboard |
| `getUserPurchases()` | `ActionResult<UserPurchase[]>` | Library page |
| `getUserReadingProgress()` | `ActionResult<UserReadingProgress[]>` | Library page |
| `getAuthorProfile(authorId)` | `ActionResult<AuthorPublicProfile>` | Author detail |
| `getAuthorBooks(authorId)` | `ActionResult<BookListItem[]>` | Author detail |
| `getBookReviews(bookId)` | `ActionResult<ReviewItem[]>` | Book detail |
| `getUserProfile()` | `ActionResult<User>` | Profile page |

---

## Contracts Pattern

### Request Validation (Zod)

Mỗi write action sẽ kèm Zod schema:

```typescript
// reviews.actions.ts
const CreateReviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

// authors.actions.ts  
const CreateAuthorProfileSchema = z.object({
  pen_name: z.string().min(2).max(100),
  bio: z.string().max(2000).optional(),
});

// subscriptions.actions.ts
const ToggleSubscriptionSchema = z.object({
  author_id: z.string().uuid(),
});
```

---

## Phase Breakdown

### Phase 1: MVC Refactor (10 pages)
- Di chuyển queries từ 10 pages vào server actions
- Loại bỏ `createSupabaseServer` imports khỏi pages
- Loại bỏ 9 `as any` casts
- Pages chỉ gọi actions → render data

### Phase 2: Author Module (4 pages + 6 actions)
- Author register/edit/my-books/dashboard pages
- 6 new server actions trong `authors.actions.ts`
- Subscribe feature trong `subscriptions.actions.ts`

### Phase 3: Reader Features (3 pages + 8 actions)
- Reviews component + actions
- Profile page + actions
- Reading history page
- Update `reading-progress.actions.ts`

### Phase 4: Type Safety Cleanup
- Validate `database.types.ts` khớp schema
- Thêm missing composite types vào `types/index.ts`
- Final `npm run build` → 0 errors
