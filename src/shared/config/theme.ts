/**
 * 테마 모드 영속 localStorage 키.
 *
 * DS 기본값("itandsy-theme")을 그대로 쓰면 같은 오리진(예: localhost:3000)에서 돌던 다른 itandsy 앱이
 * 저장한 모드를 그대로 물려받는다. 파생 프로젝트는 프로젝트 고유 값으로 바꿀 것.
 * ThemeProvider와 ThemeScript에 **같은 값**을 넘겨야 한다.
 */
export const THEME_STORAGE_KEY = "next16-boilerplate-theme";

/**
 * DS 기본 토큰 위에 덮어쓸 브랜드 토큰.
 *
 * ThemeProvider가 CSS 변수로 차분 주입한다. 확장 가능한 그룹은 colors·background·component·gradient뿐이며,
 * 타이포그래피는 런타임 토큰 경로가 없다 — `@itandsy/design-system/theme.css`의 `--text-*` @theme 토큰으로 공급된다.
 *
 * 값은 Figma(A.고객-빌드인 v1.0.0) 변수 `Primary/Normal`·`Primary/Strong`(둘 다 #ff5e00)을 따른다.
 * Figma에 `Primary/Heavy` 정의가 없어 같은 값으로 맞췄다 — DS 컴포넌트는 heavy를 참조하지 않으며,
 * 오버라이드를 빼면 DS 기본 바이올렛(#3A16C9)이 남는다.
 */
export const customThemeTokens = {
  colors: {
    "primary-normal": "#ff5e00",
    "primary-strong": "#ff5e00",
    "primary-heavy": "#ff5e00",
  },
};
