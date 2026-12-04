# GitHub 협업 규칙

본 문서는 팀 프로젝트에서 Git 및 GitHub를 사용할 때 따라야 할 규칙을 정의합니다.
**초보자도 이 문서 하나만 보면 작업을 시작할 수 있도록 작성되었습니다.**

---

## 📋 목차

1. [브랜치 전략](#1-브랜치-전략)
2. [매일 하는 작업 흐름](#2-매일-하는-작업-흐름)
3. [이슈 생성](#3-이슈-생성)
4. [작업 중 버그/이슈 발견 시](#4-작업-중-버그이슈-발견-시)
5. [브랜치 생성](#5-브랜치-생성)
6. [코드 작성 + 커밋](#6-코드-작성--커밋)
7. [Push](#7-push)
8. [PR 생성](#8-pr-생성)
9. [코드 리뷰](#9-코드-리뷰)
10. [머지 후 정리](#10-머지-후-정리)
11. [충돌(Conflict) 해결](#11-충돌conflict-해결)
12. [.gitignore 규칙](#12-gitignore-규칙)
13. [긴급 상황 대응](#13-긴급-상황-대응)
14. [작업 전체 체크리스트](#14-작업-전체-체크리스트)

---

## 1. 브랜치 전략

### 브랜치 구조

```
main        ← 배포용 (직접 push/commit 절대 금지)
└── dev     ← 개발 통합 브랜치 (직접 push/commit 금지)
    ├── feat/login-validation
    ├── bugfix/auth-token-expired
    └── refactor/user-store
```

- **main**: 실제 배포되는 브랜치. PR + 승인 없이 절대 건드리지 않습니다.
- **dev**: 팀원들의 작업이 합쳐지는 브랜치. 작업 브랜치는 항상 dev에서 분기합니다.
- **작업 브랜치**: 기능 하나당 브랜치 하나. 작업이 끝나면 dev로 PR을 올립니다.

### 브랜치 네이밍

| 타입        | 언제                       | 예시                          |
| ----------- | -------------------------- | ----------------------------- |
| `feat/`     | 새 기능 개발               | `feat/login-validation-4`     |
| `bugfix/`   | 버그 수정                  | `bugfix/auth-token-expired-7` |
| `hotfix/`   | 프로덕션 긴급 패치         | `hotfix/payment-crash-15`     |
| `refactor/` | 코드 개선 (기능 변화 없음) | `refactor/user-store-9`       |
| `style/`    | UI/CSS 스타일링            | `style/responsive-header-3`   |
| `chore/`    | 설정, 패키지 변경          | `chore/eslint-config-11`      |
| `docs/`     | 문서 작업                  | `docs/api-naming-guide-2`     |

**규칙:**

- 소문자만, 공백 대신 하이픈(`-`)
- 영어로 작성 (한글 브랜치명은 터미널에서 문제 발생 가능)
- **이슈 번호는 브랜치명 맨 뒤에** 하이픈으로 연결 (`feat/기능명-이슈번호`)
- 짧고 명확하게 — 브랜치명만 봐도 무슨 작업인지 알 수 있어야 합니다

---

## 2. 매일 하는 작업 흐름

**이 순서를 절대 건너뛰지 않습니다.**

```
이슈 생성 (GitHub에서)
    ↓
dev 브랜치 최신화 (git pull)
    ↓
작업 브랜치 생성 (dev에서 분기)
    ↓
코드 작성
    ↓
커밋 (잘게 쪼개서 의미있게)
    ↓
dev 최신화 후 병합 (충돌 예방)
    ↓
빌드 테스트 통과 확인
    ↓
Push → PR 생성 (dev로)
    ↓
코드 리뷰 → Approve
    ↓
머지 + 브랜치 삭제 + 팀원 공유
```

---

## 3. 이슈 생성

**코드를 한 줄도 건드리기 전에 이슈를 먼저 만듭니다.**

이슈 = "나 이 작업 할게요" 라고 팀에 선언하는 것입니다.
이슈 없이 작업하면 누가 뭘 하는지 팀원들이 알 수 없습니다.

### GitHub에서 이슈 만드는 법

1. GitHub 레포 접속 → `Issues` 탭 → `New issue`
2. 템플릿 선택 후 작성

### 이슈 잘 쓰는 법

```markdown
제목: feat: 로그인 폼 유효성 검사 추가

## 💡 배경

현재 이메일 형식이 틀려도 그냥 제출이 됨.
사용자 경험 개선을 위해 유효성 검사가 필요함.

## 📋 요구사항

- [ ] 이메일 형식 검사 (@ 포함 여부)
- [ ] 비밀번호 8자 이상 검사
- [ ] 빈 값 제출 방지
- [ ] 에러 메시지 UI 표시

## 🎨 디자인

- 피그마 링크: https://figma.com/...

## ℹ️ 추가 정보

- 연관 이슈: #10
```

이슈를 생성하면 **#12** 같은 번호가 자동으로 붙습니다. PR 생성 시 필요하므로 기억해두세요.

---

## 4. 작업 중 버그/이슈 발견 시

작업을 하다 보면 예상치 못한 버그를 만나거나, 혼자서 해결하기 어려운 상황이 생깁니다.
**이 상황별로 대응 방식이 다릅니다. 반드시 숙지하세요.**

---

### 상황 1: 현재 작업 중 내 코드에서 버그가 생겼는데 해결 못 하겠을 때

> 예: feat/login-validation 작업 중인데, 유효성 검사를 구현하다가 폼 자체가 제출이 안 되는 버그 발생

**해결 못 하겠으면 → 현재 작업을 임시 저장하고 도움을 요청합니다.**

```bash
# 1. 현재 작업 임시 저장 (커밋하지 않고 보관)
git stash
# 또는 WIP(Work In Progress) 커밋으로 저장
git add 파일명
git commit -m "WIP: 로그인 폼 유효성 검사 작업 중 - 폼 제출 버그 미해결"
```

```bash
# 2. GitHub에 이슈 생성
# 제목: bugfix: 로그인 폼 제출 시 undefined 오류
# 내용에 아래 정보 포함:
```

```markdown
## 🐛 버그 설명

로그인 폼에서 유효성 검사 추가 후 제출 시 undefined 오류 발생

## 재현 방법

1. /login 접속
2. 이메일, 비밀번호 입력
3. 제출 클릭
4. 콘솔에 `Cannot read property 'value' of undefined` 오류 발생

## 예상 동작

폼이 정상 제출되어야 함

## 실제 동작

제출이 안 되고 콘솔 오류 발생

## 환경

- 브랜치: feat/login-validation
- 관련 파일: src/features/auth/LoginForm.tsx

## 시도한 것들

- e.target.value 접근 방식 변경 시도
- onChange 핸들러 분리 시도
  → 동일한 오류 지속
```

```bash
# 3. 팀 채널(슬랙 등)에 공유
# "[도움 요청] #이슈번호 feat/login-validation 브랜치에서 폼 제출 버그 해결 못 하겠습니다"
# "재현 방법은 이슈에 작성했습니다. 같이 봐주실 분 계신가요?"
```

> **WIP 커밋이란?**
> Work In Progress = 아직 완성되지 않은 커밋입니다.
> 나중에 계속 작업할 것이라는 표시로, PR 올릴 때는 이 커밋을 squash하거나 다시 커밋합니다.

---

### 상황 2: 작업 중 현재 작업과 무관한 버그를 발견했을 때

> 예: feat/login-validation 작업 중인데, 다른 페이지(마이페이지)에서 버그를 발견한 경우

**지금 고치러 가면 안 됩니다.** 현재 작업 브랜치에 범위 외 코드가 섞이면 PR 리뷰가 복잡해집니다.

```
❌ 하지 마세요
현재 브랜치에서 다른 파일까지 수정 → PR 범위가 섞여서 리뷰 불가

✅ 이렇게 하세요
이슈만 생성하고 → 현재 작업 마저 끝내기
```

```bash
# 1. 지금 하던 작업 커밋 또는 stash로 보관
git stash

# 2. GitHub에 버그 이슈 생성 후
```

```markdown
제목: bugfix: 마이페이지 프로필 이미지 로딩 실패

## 🐛 버그 설명

마이페이지(/my-page) 접속 시 프로필 이미지가 로딩되지 않음

## 재현 방법

1. 로그인 후 /my-page 접속
2. 프로필 이미지 영역이 빈 상태로 표시됨
3. 콘솔: 404 Not Found - /api/users/profile/image

## 발견 경위

feat/login-validation 작업 중 우연히 발견

## 관련 파일 (추정)

- src/features/my-page/ProfileImage.tsx
```

```bash
# 3. 이슈 생성 후 → 하던 작업으로 복귀
git stash pop

# 4. 발견한 버그는 이슈 담당자가 새 브랜치에서 따로 처리
# bugfix/my-page-profile-image
```

---

### 상황 3: 해결했지만 원인을 모르겠을 때

> 예: 이유는 모르겠지만 코드를 바꿨더니 됨

**원인 모르는 채로 넘어가면 똑같은 버그가 다시 납니다.**
커밋 메시지와 PR에 반드시 기록을 남깁니다.

```bash
git commit -m "bugfix: 로그인 폼 제출 버그 수정 (원인 추가 파악 필요)

onChange 핸들러를 인라인에서 분리했더니 해결됨.
정확한 원인은 추가 파악 필요.
관련 이슈: #15"
```

PR 본문에도 명시:

```markdown
## ⚠️ 미파악 사항

수정 후 동작은 정상이나, 정확한 원인 파악이 필요합니다.
추가 분석이 필요하면 이슈 #15 에서 계속 논의하겠습니다.
```

---

### 상황 4: PR 올린 후 리뷰 중 버그가 발견됐을 때

**리뷰어가 코멘트로 버그를 발견한 경우:**

```bash
# 수정 후 커밋
git add src/features/auth/LoginForm.tsx
git commit -m "fix: 리뷰 반영 - email undefined 예외 처리 추가"
git push origin feat/login-validation
# → GitHub PR에 자동 반영됨. Re-request review 클릭
```

**작성자 본인이 PR 올린 후 버그를 발견한 경우:**

- 버그가 **현재 PR 범위 내**라면 → 수정 커밋 추가 후 PR 본문 업데이트
- 버그가 **다른 기능 범위**라면 → 새 이슈 생성 후 현재 PR은 그대로 진행

---

### 상황 5: 버그인지 기획 의도인지 모호할 때

> 예: 버튼 클릭 후 페이지 이동이 안 되는데, 원래 이런 건지 버그인지 모를 때

**추측으로 코드 건드리지 마세요.** 먼저 확인합니다.

```
1. 기획서 / 디자인(피그마)에서 의도 확인
2. 확인 안 되면 → 팀 채널에서 질문
   "버튼 클릭 후 페이지 이동이 없는데 의도된 동작인가요?"
3. 버그로 확인되면 → 이슈 생성 후 처리
4. 기획 의도이면 → 이슈 없이 넘어감
```

---

### 이슈 생성 시기 요약

| 상황                             | 이슈 생성   | 행동                                |
| -------------------------------- | ----------- | ----------------------------------- |
| 작업 시작 전                     | ✅ 반드시   | 이슈 생성 → 브랜치 생성             |
| 작업 중 내 코드 버그 (해결 가능) | 선택        | 그냥 고치고 커밋                    |
| 작업 중 내 코드 버그 (해결 불가) | ✅ 생성     | 이슈 생성 + 팀 공유 + stash         |
| 작업 중 다른 기능 버그 발견      | ✅ 생성     | 이슈만 생성, 지금 건드리지 않음     |
| PR 리뷰 중 버그 발견             | 상황에 따라 | PR 범위면 수정, 범위 밖이면 새 이슈 |
| 버그인지 의도인지 모호           | ❌ 보류     | 팀 확인 후 결정                     |

---

## 5. 브랜치 생성

### 작업 시작 전 dev 최신화 (매번 필수)

```bash
# 1. dev 브랜치로 이동
git switch dev

# 2. 원격(GitHub)의 최신 코드 받아오기
git pull origin dev
```

> `git pull` 을 안 하면 남들이 먼저 올린 코드 없이 작업하게 됩니다.
> 나중에 충돌의 주요 원인이 됩니다. **반드시 pull 먼저!**

### 브랜치 생성

```bash
git switch -c feat/login-validation-4
```

> 이슈 번호는 맨 뒤에 붙입니다. `#` 기호는 bash에서 주석으로 처리되므로 사용하지 않습니다.

- `switch -c` = 브랜치 만들면서 이동 (`checkout -b` 와 동일하지만 최신 방식)

### 현재 브랜치 확인

```bash
git branch
# * feat/login-validation   ← * 표시가 현재 브랜치
#   dev
#   main
```

---

## 6. 코드 작성 + 커밋

### 변경사항 확인

```bash
# 어떤 파일이 바뀌었는지 확인
git status

# 실제 변경 내용 확인
git diff

# 특정 파일만 확인
git diff src/features/auth/LoginForm.tsx
```

### 스테이징 (커밋할 파일 선택)

```bash
# 파일 하나씩 추가 (권장)
git add src/features/auth/LoginForm.tsx
git add src/features/auth/use-login-form.ts

# 확인 (초록색이면 OK)
git status
```

> ⛔ `git add .` (전체 추가)는 **사용하지 않습니다**
> 실수로 `.env` 같은 민감한 파일이 올라갈 수 있습니다.

### 커밋 전 반드시 확인할 것

- 오류 없는지 확인
- 불필요한 `console.log` 제거 (필요 시 주석으로 이유 설명)
- 불필요한 파일이 포함되지 않았는지 확인

### 커밋 메시지 규칙

```bash
git commit -m "타입: 작업내용 (#이슈번호)"
```

**커밋 타입 목록:**

| 타입       | 언제 쓰는지                 | 예시                                                  |
| ---------- | --------------------------- | ----------------------------------------------------- |
| `feat`     | 새 기능 추가                | `feat: 로그인 이메일 유효성 검사 추가 (#이슈번호)`    |
| `add`      | 새 파일 생성, 초기 세팅     | `add: LoginForm 컴포넌트 생성 (#이슈번호)`            |
| `fix`      | 일반 코드 수정              | `fix: 로그인 버튼 클릭 이벤트 수정 (#이슈번호)`       |
| `bugfix`   | 버그 수정                   | `bugfix: 토큰 만료 무한 루프 수정 (#이슈번호)`        |
| `refactor` | 기능 변화 없는 코드 개선    | `refactor: useAuthStore 훅 분리 (#이슈번호)`          |
| `style`    | CSS/스타일링 변경           | `style: 헤더 네비게이션 레이아웃 수정 (#이슈번호)`    |
| `cleanup`  | 포맷팅, 세미콜론, 주석 정리 | `cleanup: 불필요한 주석 제거 (#이슈번호)`             |
| `remove`   | 파일 삭제                   | `remove: 사용하지 않는 OldComponent 삭제 (#이슈번호)` |
| `move`     | 파일 이동                   | `move: Button 컴포넌트를 shared로 이동 (#이슈번호)`   |
| `docs`     | 문서 수정                   | `docs: README 설치 가이드 추가 (#이슈번호)`           |
| `chore`    | 설정, 패키지 변경           | `chore: TanStack Query 라이브러리 추가 (#이슈번호)`   |
| `gitfix`   | .gitignore 수정             | `gitfix: .env 파일 제외 추가 (#이슈번호)`             |
| `test`     | 테스트 코드 작성            | `test: LoginForm 유효성 검사 테스트 추가 (#이슈번호)` |

**커밋 메시지 세부 규칙:**

- 제목은 **50자 이내**
- 제목 끝에 **마침표(.) 사용 금지**
- **이슈 번호는 제목 맨 뒤에 `(#이슈번호)` 형식으로** 작성 — GitHub이 자동으로 이슈 링크로 연결
- 본문이 필요하면 제목과 **한 줄 띄어서** 작성
- "어떻게"보다 **"무엇"과 "왜"** 를 설명

### 본문 포함 커밋 예시

```bash
git commit -m "feat: 사용자 프로필 편집 기능 추가 (#이슈번호)"

사용자가 자신의 프로필을 직접 수정할 수 있도록
프로필 편집 폼을 구현했습니다.

- 이름, 이메일, 프로필 이미지 변경 가능
- 유효성 검증 추가 (이메일 형식, 이름 길이)
- 서버 API 연동 완료"
```

### 커밋은 잘게 쪼개기

```bash
# ❌ 나쁜 예 — 하루치를 한 방에
git add .
git commit -m "feat: 로그인 관련 작업"

# ✅ 좋은 예 — 논리적 단위로 분리
git add src/features/auth/LoginForm.tsx
git commit -m "add: LoginForm 컴포넌트 기본 구조 생성 (#이슈번호)"

git add src/features/auth/use-login-form.ts
git commit -m "feat: useLoginForm 유효성 검사 훅 작성 (#이슈번호)"

git add src/features/auth/LoginForm.tsx
git commit -m "feat: LoginForm에 유효성 검사 훅 연결 (#이슈번호)"
```

**쪼개는 기준:** "이 커밋 하나만 되돌리면 어떻게 될까?" 가 자연스러우면 OK

### 커밋 히스토리 확인

```bash
git log --oneline
# a3f2c1d feat: LoginForm에 유효성 검사 훅 연결
# b8e4a2c feat: useLoginForm 유효성 검사 훅 작성
# c9d3b1a add: LoginForm 컴포넌트 기본 구조 생성
```

---

## 7. Push

### PR 전 dev 최신화 및 병합 (충돌 예방)

Push하기 전에 다른 팀원이 올린 최신 코드를 내 브랜치에 합칩니다.

```bash
# 1. dev 브랜치로 이동하여 최신화
git switch dev
git pull origin dev

# 2. 내 작업 브랜치로 이동
git switch feat/login-validation

# 3. 최신 dev를 내 브랜치에 병합
git merge dev

# 4. Conflict 발생 시 해결 후
git add .
git commit -m "Merge dev into feat/login-validation"
```

### 빌드 테스트

```bash
pnpm build
# ⚠️ 오류 발생 시 반드시 해결 후 Push
```

### Push

```bash
git push origin feat/login-validation
```

---

## 8. PR 생성

Push 후 GitHub에 접속하면 **"Compare & pull request"** 버튼이 뜹니다. 클릭.

> ⚠️ PR의 base 브랜치가 **dev** 인지 반드시 확인 (main이면 안 됩니다)

### PR 제목

브랜치명을 그대로 사용하거나 커밋 메시지 규칙과 동일하게 작성합니다.

```
feat/login-validation
feat: 로그인 폼 유효성 검사 추가
```

### PR 본문

```markdown
## 변경 사항

- 이메일 형식 유효성 검사 추가
- 비밀번호 8자 이상 검사 추가
- 빈 값 제출 방지 처리
- 각 필드별 에러 메시지 UI 표시

## 스크린샷

| Before | After  |
| ------ | ------ |
| (캡처) | (캡처) |

## 테스트 방법

1. `/login` 페이지 접속
2. 이메일 칸에 `abc` 입력 (@ 없는 형식)
3. 제출 버튼 클릭
4. "올바른 이메일 형식이 아닙니다" 에러 메시지 확인

## 관련 이슈

Closes #12
```

> `Closes #12` 를 반드시 적으세요.
> PR이 머지되면 이슈 #12가 **자동으로 닫힙니다.**

### PR 설정

| 항목          | 내용                                              |
| ------------- | ------------------------------------------------- |
| **Reviewers** | 리뷰해줄 팀원 지정 (필수)                         |
| **Assignees** | 작업자 본인 지정                                  |
| **Labels**    | `feature`, `bugfix`, `enhancement` 등 해당하는 것 |

### PR 크기 권장

- PR 하나당 **200~400 LOC(줄 수)** 이하 권장
- 600줄 넘는 PR은 리뷰가 느려지고 품질이 떨어집니다
- 기능이 크면 논리적 단위로 **여러 PR로 분리**하세요

### Draft PR 활용

작업이 완료되지 않았지만 중간 피드백이 필요할 때 사용합니다.

```
PR 생성 시 → "Create draft pull request" 선택
작업 완료 후 → "Ready for review" 클릭
```

---

## 9. 코드 리뷰

### 리뷰어 입장

리뷰는 코드 검토이지, **사람 공격이 아닙니다.**

```
✅ 확인할 것
- 기능이 요구사항대로 동작하는가
- 네이밍 규칙을 준수하는가
- 불필요한 코드, console.log가 없는가
- 타입이 적절한가
- 재사용 가능성, 성능 이슈는 없는가

💬 코멘트 작성법
- 단순 제안: "nit: 이렇게도 가능할 것 같아요" (nit = 사소한 의견)
- 수정 필요: "이 부분은 수정이 필요합니다. 이유: ..."
- 칭찬도 아끼지 마세요 👍
```

**리뷰 타임라인:** 우선순위에 따라 **24~48시간 내** 피드백 시작

- **Approve** = 이 코드 머지해도 됩니다
- **Request changes** = 이 부분 고치고 다시 보여주세요
- **Comment** = 의견인데 수정은 선택사항입니다

### 작성자 입장 (리뷰 받았을 때)

```bash
# 리뷰 반영 후 추가 커밋
git add src/features/auth/LoginForm.tsx
git commit -m "fix: 리뷰 반영 - 에러 메시지 문구 수정"
git push origin feat/login-validation
```

PR에 자동으로 반영됩니다. 이후 **Re-request review** 버튼 클릭.

**리뷰 에티켓:**

- 코멘트는 **당일 내** 응답 (늦으면 "확인했습니다, 내일 반영할게요" 라도 남기기)
- **Resolve conversation**은 코멘트 작성자가 직접 누릅니다 (본인이 누르지 않음)
- 자기 PR은 자기가 머지하지 않습니다 (최소 **Approve 1명** 후 머지)

---

## 10. 머지 후 정리

### 머지 방식

팀에서 하나로 통일합니다. **Squash and merge** 를 권장합니다.

| 방식                 | 설명                                             | 권장        |
| -------------------- | ------------------------------------------------ | ----------- |
| **Squash and merge** | 브랜치 커밋을 하나로 합쳐서 머지 → 히스토리 깔끔 | ✅ 권장     |
| Merge commit         | 전체 커밋 + 머지 커밋 추가                       | 상황에 따라 |
| Rebase and merge     | 커밋 전부를 dev에 이어 붙임                      | 상황에 따라 |

### 머지 후 해야 할 일

**1. GitHub에서 브랜치 삭제**

- 머지 후 뜨는 **"Delete branch"** 클릭

**2. 슬랙에 공유**

```
[공유] dev 브랜치에 [기능명] 병합 완료했습니다.
git pull origin dev 하여 최신화 부탁드립니다! 🙏
```

**3. 로컬 정리**

```bash
# dev로 이동 후 최신화
git switch dev
git pull origin dev

# 로컬 브랜치 삭제
git branch -d feat/login-validation
```

---

## 11. 충돌(Conflict) 해결

내가 작업하는 동안 다른 팀원이 같은 파일을 먼저 머지했을 때 발생합니다.

### 충돌 예방 — 주기적으로 dev 동기화

작업이 하루 이상 길어질 때는 중간중간 최신화합니다.

```bash
git switch dev
git pull origin dev
git switch feat/login-validation
git merge dev
```

### 충돌 발생 시 해결법

```bash
git merge dev
# CONFLICT (content): Merge conflict in src/features/auth/LoginForm.tsx
```

충돌난 파일을 열면:

```tsx
<<<<<<< HEAD (현재 내 브랜치)
const validateEmail = (email: string) => { ... }
=======
const checkEmail = (email: string) => { ... }
>>>>>>> dev (dev 브랜치)
```

VSCode에서 버튼으로 선택:

- **Accept Current Change** — 내 코드 유지
- **Accept Incoming Change** — dev 코드 유지
- **Accept Both Changes** — 둘 다 합치기
- 직접 편집도 가능

해결 후:

```bash
git add src/features/auth/LoginForm.tsx
git commit -m "Merge dev and resolve conflicts"
```

> 충돌은 자주 나는 일입니다. 겁먹지 말고 해결하면 됩니다.

---

## 12. .gitignore 규칙

### 기본 원칙

- 보안상의 이유로 배포에서 제외할 파일을 관리합니다
- ⛔ **팀원과 협의 없이 수정 금지** — 공유돼야 할 파일이 빠질 수 있습니다

### 주요 항목

```gitignore
# 의존성 모듈
node_modules/

# 환경 변수 (절대 커밋 금지)
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# 빌드 결과물
dist/
build/
.next/
out/

# 로그 파일
*.log
npm-debug.log*
yarn-debug.log*

# IDE 설정
.vscode/
.idea/
.DS_Store

# 테스트 커버리지
coverage/
```

### 주의사항

- `node_modules` 는 각자 `pnpm install` 로 생성합니다
- `.env` 파일은 **개별 공유**하며, **절대 Git에 커밋하지 않습니다**

---

## 13. 긴급 상황 대응

### dev/main에 직접 커밋한 경우

```bash
# 1. 마지막 커밋 취소 (push 전, 로컬에만 있는 경우)
git reset --soft HEAD~1

# 2. 변경사항 임시 저장
git stash

# 3. 올바른 작업 브랜치 생성
git switch -c feat/login-validation

# 4. 임시 저장한 변경사항 복원
git stash pop

# 5. 정상 프로세스 진행
git add 파일명
git commit -m "feat: 작업내용"
git push origin feat/login-validation
```

### 잘못된 브랜치에 커밋한 경우

```bash
# 1. 커밋 취소
git reset --soft HEAD~1

# 2. 변경사항 임시 저장
git stash

# 3. 올바른 브랜치로 이동
git switch 올바른브랜치명

# 4. 복원 후 커밋
git stash pop
git add 파일명
git commit -m "feat: 작업내용"
```

### 잘못된 브랜치에 push까지 한 경우

**상황 1: PR 생성 전 (원격에만 있는 경우)**

```bash
# 1. 올바른 브랜치로 이동
git switch 올바른브랜치명

# 2. 잘못된 브랜치의 커밋을 현재 브랜치로 가져오기
git cherry-pick 커밋해시

# 여러 커밋인 경우
git cherry-pick 시작커밋해시..끝커밋해시

# 3. 올바른 브랜치에 push
git push origin 올바른브랜치명

# 4. 잘못된 원격 브랜치 삭제
git push origin --delete 잘못된브랜치명
git branch -D 잘못된브랜치명
```

**상황 2: dev/main에 직접 push한 경우 (매우 위험!)**

```bash
# ⚠️ 즉시 팀원들에게 알림!
# "dev 브랜치에 잘못 push했습니다. pull 하지 말아주세요!"

# 로컬에서 커밋 취소
git reset --hard HEAD~1

# 원격 저장소 강제 되돌리기
git push origin dev --force

# ⚠️ --force는 다른 팀원 작업이 손실될 수 있습니다
# 반드시 팀원과 소통 후 사용
```

**상황 3: 다른 사람 브랜치에 실수로 push한 경우**

```bash
# 1. 해당 브랜치 소유자에게 즉시 연락

# 2. 잘못 push한 커밋 되돌리기 (revert = 기록을 남기며 되돌리기)
git revert 커밋해시
git push origin 다른사람브랜치명

# 3. 내 브랜치에서 작업 이어가기
git switch 내브랜치명
git cherry-pick 커밋해시
```

### 커밋 로그 확인 (해시 찾기)

```bash
git log --oneline
# a3f2c1d feat: 로그인 폼 유효성 검사 추가   ← 앞 7자리가 해시
# b8e4a2c feat: useLoginForm 훅 작성
```

### 예방을 위한 습관

```bash
# 작업 전 항상 현재 브랜치 확인
git branch        # * 표시가 현재 브랜치
git status        # 첫 줄에 현재 브랜치 표시

# push 전 브랜치명 명시적으로 작성
git push origin feat/login-validation   # 브랜치명 명시
```

### GitHub 브랜치 보호 설정 (관리자)

`Settings → Branches → Branch protection rules` 에서:

- `Require pull request reviews before merging` 체크
- `main`, `dev` 브랜치 직접 push 방지 설정

---

## 14. 작업 전체 체크리스트

### 작업 시작 전

- [ ] 이슈 생성 완료
- [ ] `git switch dev` → `git pull origin dev` 로 최신화
- [ ] 작업 브랜치 생성 (`git switch -c feat/기능명-이슈번호`)

### 작업 중

- [ ] 의미 있는 단위로 커밋 (잘게 쪼개기)
- [ ] 커밋 메시지 규칙 준수 (`타입: 내용`)
- [ ] `console.log` 제거 또는 주석으로 이유 설명
- [ ] 불필요한 파일 미포함

### PR 생성 전

- [ ] dev 최신화 후 내 브랜치에 병합 (`git merge dev`)
- [ ] Conflict 해결 완료
- [ ] `pnpm build` 빌드 테스트 통과
- [ ] `git add .` 사용하지 않고 파일 단위로 추가했는지 확인

### PR 생성

- [ ] base 브랜치가 **dev** 인지 확인 (main이면 안 됨)
- [ ] Assignees 본인 지정
- [ ] Reviewers 지정
- [ ] Labels 추가
- [ ] 변경 사항 Description 작성
- [ ] `Closes #이슈번호` 작성

### PR 머지 후

- [ ] GitHub에서 브랜치 삭제 (`Delete branch`)
- [ ] 슬랙에 dev 브랜치 최신화 요청 공유
- [ ] 로컬 브랜치 삭제 (`git branch -d feat/기능명-이슈번호`)
- [ ] `git switch dev` → `git pull origin dev` 로 최신화

---

## 자주 하는 실수 모음

| 실수                     | 해결                                       |
| ------------------------ | ------------------------------------------ |
| dev/main에서 직접 작업   | 항상 작업 브랜치 생성 후 시작              |
| pull 없이 브랜치 생성    | `git pull origin dev` 먼저                 |
| `git add .` 습관         | `git status` 확인 후 파일 단위로 `git add` |
| 커밋 메시지 대충 씀      | `타입: 내용` 형식 지키기                   |
| PR에 `Closes #번호` 없음 | 이슈 자동 Close를 위해 반드시 작성         |
| 자기 PR 자기가 머지      | 반드시 Approve 1명 이상 받고 머지          |
| 빌드 확인 안 하고 PR     | `pnpm build` 로 확인 후 PR                 |
| 브랜치 삭제 안 함        | 머지 후 바로 Delete branch                 |

---

## 📚 참고 자료

- [GitHub Flow 공식 문서](https://docs.github.com/en/get-started/quickstart/github-flow)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [Git 브랜치 전략](https://nvie.com/posts/a-successful-git-branching-model/)
