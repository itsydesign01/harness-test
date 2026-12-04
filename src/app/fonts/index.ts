import localFont from "next/font/local";

/**
 * Pretendard 가변 폰트 (로컬 woff2)
 *
 * 외부 폰트 라이브러리/CDN에 의존하지 않고 `src/app/fonts/PretendardVariable.woff2`를
 * 직접 로드한다. `next/font/local`이 self-host와 preload, FOIT 방지를 처리한다.
 */
export const pretendard = localFont({
  src: "./PretendardVariable.woff2",
  display: "swap",
  variable: "--font-pretendard",
  weight: "45 920",
  style: "normal",
});
