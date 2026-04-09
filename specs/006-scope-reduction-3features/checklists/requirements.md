# Requirements Quality Checklist

**Feature**: 006-scope-reduction-3features  
**Created**: 2026-04-09  
**Status**: ✅ All Pass

## Content Quality

- [x] Mọi FR đều mô tả WHAT (không có HOW/implementation detail)
- [x] Không có FR nào chứa tên thư viện cụ thể trong yêu cầu (ngoại trừ Supabase là constraint)
- [x] Mọi user story có acceptance scenarios với Given/When/Then
- [x] Edge cases được liệt kê và có hành vi mong đợi rõ ràng

## Requirement Completeness

- [x] Mọi actor (Admin, Author, Reader, Guest) đều có ít nhất 1 user story
- [x] FR-B01 đến FR-B05 cover base infrastructure
- [x] FR-101 đến FR-110 cover Feature 1 (Quản lý Sách)
- [x] FR-201 đến FR-209 cover Feature 2 (Đọc sách Online)
- [x] FR-301 đến FR-306 cover Feature 3 (Premium & Thanh toán)
- [x] Key entities được liệt kê với attributes và relationships

## Requirement Clarity

- [x] Không có [NEEDS CLARIFICATION] markers còn tồn tại
- [x] Premium mode được xác định rõ: chỉ 2 chế độ (FREE / PREMIUM)
- [x] Thanh toán được xác định rõ: mock payment, không payment gateway thực
- [x] Scope giữ/bỏ được mapping rõ ràng qua bảng FR cũ → mới

## Requirement Consistency

- [x] FR-207 (access control) nhất quán với FR-301 (paywall) và FR-303 (unlock)
- [x] User story priorities (P1/P2) nhất quán với tính cốt lõi
- [x] Database tables mapping nhất quán với key entities
- [x] Actors trong user stories nhất quán với bảng actors

## Acceptance Criteria Quality

- [x] Mọi scenario đều testable (có state cụ thể, action cụ thể, outcome cụ thể)
- [x] Không có scenario nào dùng từ mơ hồ ("nhanh", "tốt", "phù hợp")
- [x] Success criteria có metrics đo được (thời gian, số lượng)

## Scenario Coverage

- [x] Happy path cho mỗi feature
- [x] Error paths: email trùng, password yếu, upload quá lớn, XSS
- [x] Edge cases: mua trùng, session hết hạn, slug trùng, sách không có chapter
- [x] Authorization: Guest vs Reader vs Author vs Admin
