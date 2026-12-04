# Commit Conventions

> Used only for items a project does not define. Source: the 이전 하네스 column of the harness repo's `wiki/skills/README.md`.

## Scope

These rules apply only to org repos (`org_repo=yes` in the preflight). In other repos the format without an issue number applies: `type: 작업내용`. Types, splitting, staging, and branch rules still apply as conventions.

## Message format

```
type: 작업내용 (#issue)

(optional) body
```

- Subject: **50 characters or fewer** (hard cap is 100 in repos using commitlint)
- **No trailing period (.)** on the subject
- **Issue number goes at the very end of the subject as `(#issue)`**; GitHub links it to the issue
- Body is separated from the subject by **one blank line**, only when needed
- Explain **"what" and "why"**, not "how"
- Subject and body are written in Korean

## Types (13)

| Type | When | Example |
|---|---|---|
| `feat` | New feature | `feat: 로그인 이메일 유효성 검사 추가 (#12)` |
| `add` | New file, initial setup | `add: LoginForm 컴포넌트 생성 (#12)` |
| `fix` | General code change (not a bug) | `fix: 로그인 버튼 클릭 이벤트 수정 (#12)` |
| `bugfix` | Bug fix | `bugfix: 토큰 만료 무한 루프 수정 (#7)` |
| `refactor` | Code improvement without behavior change | `refactor: useAuthStore 훅 분리 (#9)` |
| `style` | CSS/styling change | `style: 헤더 네비게이션 레이아웃 수정 (#3)` |
| `cleanup` | Formatting, semicolons, comment cleanup | `cleanup: 불필요한 주석 제거 (#12)` |
| `remove` | File deletion | `remove: 사용하지 않는 OldComponent 삭제 (#12)` |
| `move` | File move | `move: Button 컴포넌트를 shared로 이동 (#12)` |
| `docs` | Documentation | `docs: README 설치 가이드 추가 (#2)` |
| `chore` | Config, packages | `chore: TanStack Query 라이브러리 추가 (#11)` |
| `gitfix` | `.gitignore` change | `gitfix: .env 파일 제외 추가 (#11)` |
| `test` | Test code | `test: LoginForm 유효성 검사 테스트 추가 (#12)` |

### Easily confused types

- `fix` vs `bugfix`: if something did not work as intended, use `bugfix`; for requirement changes, wording edits, and other general changes, use `fix`
- `feat` vs `add`: new capability in an existing file is `feat`; creating a new file or initial setup is `add`
- `style` vs `cleanup`: a visible CSS change is `style`; code cleanup with no behavior or visual change is `cleanup`

## Splitting commits

- Never put a day's work in one commit. Split by logical unit.
- Test: "What happens if only this commit is reverted?" If the answer is natural, the split is fine.

```
add: LoginForm 컴포넌트 기본 구조 생성 (#12)
feat: useLoginForm 유효성 검사 훅 작성 (#12)
feat: LoginForm에 유효성 검사 훅 연결 (#12)
```

## Staging

- Add files one by one by name. **Never `git add .`** (prevents leaking sensitive files such as `.env`)
- Before committing: no errors, no stray `console.log`, no unnecessary files

## Bug fix with unknown cause

Record the unknown cause and the related issue in the body.

```
bugfix: 로그인 폼 제출 버그 수정 (원인 추가 파악 필요)

onChange 핸들러를 인라인에서 분리했더니 해결됨.
정확한 원인은 추가 파악 필요.
관련 이슈: #15
```

## Branches

- **Never commit or push directly** to `main` (production) or `dev` (development integration). Always branch from `dev`.
- Name: `type/english-kebab-description-issuenumber` (lowercase, hyphens, English)

| Prefix | When | Example |
|---|---|---|
| `feat/` | New feature | `feat/login-validation-4` |
| `bugfix/` | Bug fix | `bugfix/auth-token-expired-7` |
| `hotfix/` | Urgent production patch | `hotfix/payment-crash-15` |
| `refactor/` | Improvement without behavior change | `refactor/user-store-9` |
| `style/` | UI/CSS | `style/responsive-header-3` |
| `chore/` | Config, packages | `chore/eslint-config-11` |
| `docs/` | Documentation | `docs/api-naming-guide-2` |
