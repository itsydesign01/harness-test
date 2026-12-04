---
description: 단일 진입점 — 자료 검증 → design→logic→connect-api(단계별 checker 게이트) → 통합 리뷰(judge)까지 무인 실행. 워크플로우로 실행됨.
---

# /build-feature — 기능 구현+리뷰 전체 파이프라인

사용자가 이 커맨드를 실행하면 **Workflow 도구**로 저장된 워크플로우를 실행한다 (사용자가 워크플로우 실행을 명시적으로 요청한 것이다):

```
Workflow({
  scriptPath: ".claude/workflows/build-feature.js",  // 프로젝트 정본 우선
  args: {
    domain: "<feature 도메인명 — 필수>",
    designUrls: ["<Figma 디자인 URL들 — 있으면>"],
    logicUrl: "<Figma 디스크립션/기능정의 — 있으면>",
    apiSpec: "<API 명세 — 있으면>",
    page: "<검증 페이지 경로, 예: /members — 있으면>",
    base: "<리뷰 diff 기준, 기본 HEAD>"
  }
})
```

> 경로 규칙: **프로젝트 `.claude/workflows/build-feature.js`가 정본**이다(있으면 그것을 실행). 프로젝트에 없을 때만 글로벌 템플릿 `~/.claude/templates/workflows/build-feature.js`($HOME 전체 경로로 치환)로 폴백한다.

- 인자에서 도메인·URL·명세를 파싱해 args로 구성한다. 자료가 일부만 있어도 실행 가능 — 가능한 단계까지 진행하고 무엇이 더 필요한지 보고한다 (추측 금지)
- design/logic/api 자료가 하나도 없으면 워크플로우가 `BLOCKED`를 반환한다 — 실행 전에 최소 하나를 확인할 것

## 실행 후 보고

워크플로우 결과(JSON)를 받아 사용자에게 정리한다:
1. `status` (PASS / REVIEW_FAILED / BLOCKED)
2. 단계별 결과: implement(각 게이트 판정·openQuestions), review(지적·수정 항목)
3. `openQuestions`가 있으면 "기획/사용자 확인 필요" 목록으로 명시
4. 마지막에 `next` 안내 (사람이 `/verify [페이지]`로 8뷰포트 풀 검증)
