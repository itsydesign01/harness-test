import { ImageResponse } from "next/og";

import { APP_NAME } from "@/shared/constants";

/**
 * 기본 Open Graph 이미지 — 별도 OG 이미지가 없는 모든 경로가 이 파일을 쓴다.
 *
 * 특정 페이지에 다른 이미지가 필요하면 해당 라우트 폴더에 같은 이름의 파일을 두면 덮어쓴다.
 * 외부 폰트를 불러오지 않는다 — 빌드 환경이 네트워크에 닿지 않아도 생성돼야 한다.
 * 그래서 한글 대신 라틴 문자만 쓴다(내장 폰트에 한글 글리프가 없어 두부 문자로 나온다).
 */
export const alt = "Next.js 16 Boilerplate";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const Image = () => {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        background: "#0b1220",
        color: "#ffffff",
      }}
    >
      <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>{APP_NAME}</div>
      <div style={{ fontSize: 32, color: "#00aeff" }}>Next.js 16 Boilerplate</div>
    </div>,
    size
  );
};

export default Image;
