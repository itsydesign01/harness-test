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
 */
export const customThemeTokens = {
  colors: {
    "primary-normal": "#00aeff",
    "primary-strong": "#009ce7",
    "primary-heavy": "#008dcf",
  },
};
