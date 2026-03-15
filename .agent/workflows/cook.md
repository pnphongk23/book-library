---
description: Meta-orchestrator. Gõ 1 lệnh, AI tự chạy toàn bộ pipeline từ spec → architecture → build → quality → launch. Mesh hub chính của hệ thống.
---

# /cook — Meta-Orchestrator 🍳

$ARGUMENTS

---

## Argument Routing (MANDATORY — Execute FIRST)

> [!IMPORTANT]
> **Parse `$ARGUMENTS` IMMEDIATELY and EXECUTE the matched action.**
> "EXECUTE" means run ALL steps right now. Do NOT just describe or list options.

| `$ARGUMENTS` Pattern | Action |
|---|---|
| *(empty)* | **→ ERROR:** "Cần mô tả feature. Ví dụ: `/cook thêm tính năng dark mode`" |
| `<description>` | → EXECUTE full pipeline (Phase 0→6) với description |
| `--from spec` | → Bắt đầu từ Phase 1 |
| `--from arch` | → Bắt đầu từ Phase 2 |
| `--from build` | → Bắt đầu từ Phase 3 |
| `--skip-quality` | → Bỏ qua Phase 5 (NOT recommended) |
| `--dry-run <desc>` | → Chỉ Phase 0-3 (plan only, không implement) |

---

## Purpose

`/cook` là workflow chỉ huy tổng — nhận mô tả feature bằng ngôn ngữ tự nhiên, tự động orchestrate toàn bộ pipeline từ specification đến deployment. Mỗi bước thông minh: tự biết skip gì, hỏi gì, gọi ai.

**Triết lý:** 1 lệnh → AI tự lo. User chỉ can thiệp khi cần quyết định.

---

## Mesh Connections (Cross-Hub References)

```
/cook ────► /spec    (generate specification)
  │   ────► /arch    (plan architecture)
  │   ────► /build   (implement tasks)
  │   ────► /quality (test + review + secure)
  │   ────► /launch  (deploy if approved)
  │
  │   ◄──── /quality (fallback: debug errors during build)
  │   ◄──── /spec    (fallback: clarify unclear requirements)
```

**Skills invoked:** `brainstorming`, `intelligent-routing`, `plan-writing`, `clean-code`, `sequential-thinking`

---

## Execution Flow

### Phase 0: Context Detection (Auto)

Before anything, detect what already exists:

```
Check project state:
├── spec.md exists?     → Skip Phase 1, go to Phase 2
├── plan.md exists?     → Skip Phase 1-2, go to Phase 3
├── tasks.md exists?    → Skip Phase 1-3, go to Phase 4
├── Implementation done? → Skip to Phase 5 (quality)
└── Nothing exists?     → Start from Phase 1
```

**Report to user:**
```markdown
🍳 **Cooking:** [feature description]

**Detected state:**
- [ ] Spec: [Not found / Found at path]
- [ ] Plan: [Not found / Found at path]
- [ ] Tasks: [Not found / Found at path]

**Starting from Phase [N]...**
```

### Phase 1: Specification → DELEGATE to `/spec create`

> [!IMPORTANT]
> **DELEGATE** = Đọc file `spec.md` workflow và EXECUTE toàn bộ steps của `/spec create`.
> Coi như user vừa gọi `/spec create <feature description từ $ARGUMENTS>`.
> KHÔNG copy logic vào đây — luôn đọc workflow file gốc để đảm bảo sync.

1. **EXECUTE `/spec create <feature description>`:**
   - Đọc workflow file: `.agent/workflows/spec.md` → section `/spec create`
   - Chạy Step 1→5 đầy đủ (bao gồm Socratic Gate từ brainstorming skill)
   - Sử dụng output (spec.md) cho Phase 2

2. **Checkpoint:**
   ```
   ✏️ Spec created: [path to spec.md]
   
   📋 Summary:
   - [N] functional requirements
   - [N] user stories
   - [N] edge cases identified
   
   ▶ Continue to architecture? (Y/N)
   ```

### Phase 2: Architecture → DELEGATE to `/arch plan`

> [!IMPORTANT]
> **DELEGATE** = Đọc file `arch.md` workflow và EXECUTE toàn bộ steps của `/arch plan`.
> KHÔNG copy logic — đọc workflow file gốc.

1. **EXECUTE `/arch plan`:**
   - Đọc workflow file: `.agent/workflows/arch.md` → section `/arch plan`
   - Chạy Step 1→8 đầy đủ (setup, context, research, design, report)
   - Sử dụng output (plan.md, data-model.md, contracts/) cho Phase 3

2. **Checkpoint:**
   ```
   🏗️ Architecture planned: [path to plan.md]
   
   📋 Artifacts created:
   - plan.md
   - data-model.md (if data involved)
   - contracts/ (if APIs involved)
   
   ▶ Continue to implementation? (Y/N)
   ```

### Phase 3: Task Generation → DELEGATE to `/build tasks`

> [!IMPORTANT]
> **DELEGATE** = Đọc file `build.md` workflow và EXECUTE `/build tasks`.

1. **EXECUTE `/build tasks`:**
   - Đọc workflow file: `.agent/workflows/build.md` → section `/build tasks`
   - Chạy Step 1→6 đầy đủ
   - Sử dụng output (tasks.md) cho Phase 4

2. **Auto-proceed** to Phase 4 (no checkpoint — tasks are derived from approved plan)

### Phase 4: Implementation → DELEGATE to `/build implement`

> [!IMPORTANT]
> **DELEGATE** = Đọc file `build.md` workflow và EXECUTE `/build implement`.

1. **EXECUTE `/build implement`:**
   - Đọc workflow file: `.agent/workflows/build.md` → section `/build implement`
   - Chạy Step 1→7 đầy đủ (load, checklist gate, execute, error handling, validation)
   - Mark tasks `[x]` as completed

### Phase 5: Quality Gate → DELEGATE to `/quality audit`

> [!IMPORTANT]
> **DELEGATE** = Đọc file `quality.md` workflow và EXECUTE `/quality audit`.

1. **EXECUTE `/quality audit`:**
   - Đọc workflow file: `.agent/workflows/quality.md` → section `/quality audit`
   - Chạy toàn bộ checks (tests, security, lint, performance, clean code, spec alignment)
2. **Gate decision:**
   - All pass → Proceed to Phase 6
   - Failures → Auto-fix if possible, report if not
   - Critical security issue → **BLOCK** deployment

### Phase 6: Launch Offer (/launch)

1. **Ask user:**
   ```
   🚀 Everything looks good! Deploy?
   
   Options:
   1. Deploy to preview/staging
   2. Deploy to production
   3. Skip deployment for now
   4. Create GitHub issues for remaining work
   ```
2. **If deploy:** Follow `/launch` workflow
3. **If skip:** Report completion summary

---

## Completion Report

```markdown
🍳 **Cook Complete!**

### Feature: [name]
| Phase          | Status | Artifact          |
|----------------|--------|-------------------|
| Specification  | ✅     | spec.md           |
| Architecture   | ✅     | plan.md           |
| Tasks          | ✅     | tasks.md (12/12)  |
| Implementation | ✅     | [files changed]   |
| Quality        | ✅     | All checks passed |
| Deployment     | ⏭️     | Skipped           |

### Files Changed
- Created: [N] files
- Modified: [N] files

### Next Steps
- `/market seo` — SEO check for new pages
- `/quality perf` — Deep performance profiling
- `/market content` — Create blog post about this feature
```

---

## Sub-commands

> Sub-commands đã được xử lý bởi Argument Routing block ở đầu file.
> Xem bảng routing ở trên để biết chi tiết.

---

## Error Handling

| Error | Auto-Recovery | Manual Fallback |
|-------|--------------|-----------------|
| Build error | → `/quality debug` → fix → retry | Stop after 2 retries |
| Unclear requirement | → `/spec clarify` → update spec | Ask user directly |
| Test failure | → analyze → auto-fix if simple | Report failing tests |
| Security issue | → **BLOCK** deployment | Must fix before deploy |
| Script not found | → Warn and skip step | User installs dependency |

---

## Usage Examples

```
/cook thêm tính năng chuyển đổi âm lịch theo múi giờ quốc tế
/cook implement OAuth2 authentication for the API
/cook add dark mode with system preference detection
/cook fix and refactor the converter page for better performance
/cook --from build (when spec and plan already exist)
/cook --dry-run create a microservice for notifications
```
