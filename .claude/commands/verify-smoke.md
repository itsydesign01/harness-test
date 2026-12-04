대상 페이지를 Playwright로 **경량 스모크 검증**해줘 (렌더·콘솔·네트워크만).

> 8뷰포트 비교·Figma 대조·픽셀 측정은 **하지 않는다** — 그건 풀 `/verify`의 일이다.
> 이 절차는 `smoke` 서브에이전트(`.claude/agents/smoke.md`)가 수행하는 검증의 정본이다.

---

## Phase A: 환경 확인

1. dev 서버가 떠 있는지 확인 (`curl -s -o /dev/null -w "%{http_code}" http://localhost:3000`)
2. 떠 있지 않으면 **임의로 띄우지 말고** "미실행(dev 서버 없음)"으로 보고하고 종료

---

## Phase B: 단일 뷰포트 검증

3. 뷰포트 **1200px 하나만** 설정 (`browser_resize`) 후 대상 경로로 이동 (`browser_navigate`)
4. 아래 3가지만 확인:
   - **렌더**: 에러 화면/빈 화면 없이 렌더되는가 (`browser_snapshot`)
   - **콘솔**: `browser_console_messages`의 error 0건인가 (warning은 무시)
   - **네트워크**: `browser_network_requests`에 4xx/5xx 0건인가

---

## Phase C: 정리 & 보고

5. 촬영한 스크린샷·임시 파일은 전부 삭제하고, `.playwright-mcp/` 폴더가 남아 있으면 폴더째 제거
6. 결과 보고 (FAIL이어도 **수정하지 않는다** — 판정만)

```
스모크: 실행함 / 미실행(dev 서버 없음)
- 렌더: Pass / Fail
- 콘솔 error: N건 [목록]
- 네트워크 4xx·5xx: N건 [목록]
→ 판정: PASS (셋 다 통과일 때만) / FAIL
```

대상 페이지: $ARGUMENTS
