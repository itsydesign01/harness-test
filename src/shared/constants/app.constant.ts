/**
 * 앱 아이덴티티 상수 (App Identity Constants)
 *
 * 서비스 이름 — 새 프로젝트에서 가장 먼저 바꾸는 값이라 정본을 여기 한 곳에 둔다.
 *
 * ## 이 값을 읽는 곳
 * | 지점 | 용도 |
 * | --- | --- |
 * | [layout.tsx](../../app/layout.tsx) | title 템플릿·OG·twitter 등 기본 metadata |
 * | [opengraph-image.tsx](../../app/opengraph-image.tsx) | 기본 OG 이미지 본문 텍스트 |
 *
 * ⚠️ opengraph-image.tsx는 외부 폰트 없이 내장 폰트로만 렌더하므로, APP_NAME을 한글로
 *    바꾸면 OG 이미지에서 두부 문자가 된다 — 그 경우 이미지 쪽 텍스트를 함께 조정할 것.
 */

/** 서비스 이름 */
export const APP_NAME = "My App";

/** 서비스 한 줄 설명 — 기본 metadata description·OG description에 쓴다 */
export const APP_DESCRIPTION = "My App";

/**
 * 고객관리자 화면 타이틀 첫 칸에 표시할 고객사(제휴단체)명 임시값.
 *
 * 메인·직원 목록·직원 상세의 TitleBar가 함께 읽는다.
 * TODO: 로그인한 관리자의 제휴단체명 API 응답으로 교체 (connect-api)
 */
export const TEMP_CUSTOMER_NAME = "빌드인";
