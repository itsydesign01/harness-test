#!/usr/bin/env bash
# 노션 미러 자동화에 필요한 라벨을 일괄 생성/업데이트.
# - 이미 존재하면 description/color만 갱신, 없으면 새로 생성.
# - 실행: ./.github/scripts/setup-labels.sh [owner/repo]
#   ex) ./.github/scripts/setup-labels.sh itandsy/<프로젝트명>
#   인자 생략 시 현재 작업 디렉토리의 origin remote 사용.
#
# 요구사항: `gh` CLI 로그인 + 대상 레포에 라벨 관리 권한.

set -euo pipefail

REPO="${1:-}"
if [[ -z "$REPO" ]]; then
  REPO="$(gh repo view --json nameWithOwner -q .nameWithOwner)"
fi
echo "Target repo: $REPO"

upsert() {
  local name="$1"
  local color="$2"
  local desc="$3"
  # --force: 라벨이 이미 있으면 색/설명 갱신, 없으면 생성 (idempotent)
  if gh label create "$name" -R "$REPO" --color "$color" --description "$desc" --force >/dev/null 2>&1; then
    echo "  ✓ ok       $name"
  else
    echo "  ✗ failed   $name"
  fi
}

echo ""
echo "[1/6] 타입 라벨"
upsert "🐞 bug"            "d73a4a" "버그 리포트"
upsert "✨ feature"        "a2eeef" "새 기능 / 개선 요청"
upsert "🔧 refactor"       "bfd4f2" "리팩토링"
upsert "📋 documentation"  "0075ca" "문서 추가/개선"
upsert "🧹 chore"          "cfd3d7" "설정·잡일성 작업"
upsert "🔎 qa"             "fbca04" "QA 리포트"
upsert "🙅 wontfix"        "ffffff" "수정하지 않기로 결정"

echo ""
echo "[2/6] 우선순위 라벨"
upsert "priority:P0" "b60205" "P0 — 긴급 (운영 차단)"
upsert "priority:P1" "d93f0b" "P1 — 높음 (핵심 업무 영향)"
upsert "priority:P2" "fbca04" "P2 — 낮음 (개선 제안)"

echo ""
echo "[3/6] 공수 라벨"
upsert "effort:S"  "c2e0c6" "<2h"
upsert "effort:M"  "bfd4f2" "<1d"
upsert "effort:L"  "d4c5f9" "<3d"
upsert "effort:XL" "e99695" ">3d"

echo ""
echo "[4/6] 도메인 라벨"
DOMAIN_COLOR="ededed"
for d in \
  "auth" \
  "operations.tournament" \
  "operations.match" \
  "operations.applicants" \
  "operations.results" \
  "operations.awards" \
  "operations.bracket" \
  "inquiry.user" \
  "inquiry.service" \
  "settings.admins" \
  "settings.profile" \
  "home" \
  "layouts" \
  "shared" \
  "기타"; do
  upsert "domain:$d" "$DOMAIN_COLOR" "feature 도메인: $d"
done

echo ""
echo "[5/6] area / version / classification 라벨"
upsert "area:고객이용사이트" "fef2c0" "작업 영역"
upsert "area:고객관리자"     "fef2c0" "작업 영역"
upsert "area:통합관리자"     "fef2c0" "작업 영역"
upsert "area:공통"          "fef2c0" "작업 영역"
upsert "version:V1"        "d4c5f9" "기존 버전"
upsert "version:V2"        "d4c5f9" "리뉴얼 (-신)"
upsert "classification:Front(고객업무-신)" "5319e7" "노션 업무 분류"
upsert "classification:Front(통합업무-신)" "5319e7" "노션 업무 분류"
upsert "classification:Front(통합업무)"   "5319e7" "노션 업무 분류"
upsert "classification:Front(공통)"      "5319e7" "노션 업무 분류"
upsert "classification:Front(고객업무)"   "5319e7" "노션 업무 분류"
upsert "classification:Back"             "5319e7" "노션 업무 분류"
upsert "classification:사업계획서"        "5319e7" "노션 업무 분류"
upsert "classification:화면정의서"        "5319e7" "노션 업무 분류"
upsert "classification:기능정의서"        "5319e7" "노션 업무 분류"
upsert "classification:디자인"           "5319e7" "노션 업무 분류"
upsert "classification:테스트"           "5319e7" "노션 업무 분류"

echo ""
echo "[6/6] 상태 라벨 (자동화가 부여)"
upsert "status:blocked" "000000" "다른 작업/외부 요인으로 막힘"
upsert "status:stale"   "808080" "24h+ 활동 없음"

echo ""
echo "✅ 라벨 셋업 완료"
