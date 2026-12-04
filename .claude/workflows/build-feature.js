export const meta = {
  name: "build-feature",
  description: "단일 진입점: 자료 검증 → design→logic→connect-api(게이트+smoke+cross-review) → 통합 리뷰(judge)까지 한 번에",
  whenToUse:
    "한 기능을 자료(Figma URL·기능정의·API 명세)와 함께 처음부터 끝까지 무인으로 구현+리뷰할 때. 자료가 일부만 있으면 가능한 단계까지 실행하고 무엇이 더 필요한지 보고한다(추측 금지).",
  phases: [
    { title: "Materials", detail: "자료 충족 점검 (없으면 추측 말고 보고)" },
    { title: "Implement", detail: "implement-feature: design→logic→connect-api + 단계별 게이트" },
    { title: "Review", detail: "review-and-fix: 병렬 리뷰 + judge 합성 + 수정 루프" },
  ],
};

// args: {
//   domain: string         — feature 도메인명 (필수)
//   designUrls?: string[]  — Figma 디자인 URL들
//   logicUrl?: string      — 기능정의/디스크립션
//   apiSpec?: string       — API 엔드포인트/응답 스키마
//   page?: string          — 검증 페이지 경로 (smoke/verify용)
//   base?: string          — 리뷰 diff 기준 (기본 HEAD)
// }
// 하네스 quirk: Workflow(scriptPath, args) 호출 시 args가 JSON 문자열로 도착할 수 있음 — 객체로 정규화
let input = args;
if (typeof input === "string") {
  try {
    input = JSON.parse(input);
  } catch (e) {
    input = null; // 파싱 불가면 아래 가드에서 걸림
  }
}
const A = input || {};
if (!A.domain) throw new Error("args.domain은 필수다 (feature 도메인명)");

// ── 0. 자료 충족 점검 — 추측 금지. 없는 자료는 해당 단계 스킵 + 보고 ──
phase("Materials");
const have = {
  design: !!(A.designUrls && A.designUrls.length),
  logic: !!A.logicUrl,
  api: !!A.apiSpec,
};
const missing = Object.entries(have)
  .filter(([, v]) => !v)
  .map(([k]) => k);
log(
  `자료: design=${have.design} logic=${have.logic} api=${have.api}` +
    (missing.length ? ` — 미충족: ${missing.join(", ")} (해당 단계는 스킵)` : " — 전부 충족")
);
if (!have.design && !have.logic && !have.api) {
  return {
    status: "BLOCKED",
    reason: "design/logic/api 자료가 하나도 없음 — 최소 하나(Figma URL 또는 기능정의 또는 API 명세)가 필요",
    have,
  };
}

// ── 1. 구현 파이프라인 (design→logic→connect-api + 단계별 checker 게이트 + smoke + cross-review) ──
phase("Implement");
const impl = await workflow("implement-feature", {
  domain: A.domain,
  designUrls: A.designUrls,
  logicUrl: A.logicUrl,
  apiSpec: A.apiSpec,
  page: A.page,
});
if (!impl || impl.status === "BLOCKED") {
  return {
    status: "BLOCKED",
    at: impl ? impl.at : "Implement",
    have,
    implement: impl,
    note: "구현 단계에서 멈춤 — openQuestions/실패 항목을 확인하고 자료를 보완한 뒤 다시 실행",
  };
}

// ── 2. 통합 리뷰 (변경분 전체 병렬 리뷰 + judge 합성 + maker/checker 수정 루프) ──
phase("Review");
const review = await workflow("review-and-fix", { base: A.base || "HEAD" });
const reviewOk = review && (review.status === "CLEAN" || review.status === "PASS");

return {
  status: reviewOk ? "PASS" : "REVIEW_FAILED",
  have,
  implement: impl,
  review,
  next: A.page
    ? `사람이 /verify ${A.page} 로 8뷰포트 풀 검증 (픽셀 비교는 사람 확인이 안전)`
    : "사람이 /verify [페이지 경로] 로 풀 검증",
};
