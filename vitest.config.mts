/**
 * Vitest 설정 — 단위·컴포넌트 테스트
 *
 * - 환경: jsdom (DOM API가 필요한 컴포넌트·훅 테스트가 기본)
 * - 네트워크: MSW가 vitest.setup.ts에서 요청을 가로챈다. axios를 모듈 스텁하지 않는다
 *   (인터셉터 자체가 검증 대상이므로 스텁하면 검증하려던 코드를 우회하게 된다).
 * - 별칭: tsconfig.json의 paths와 1:1로 맞춘다. `@/` 하나로 전 레이어를 덮으므로
 *   레이어별 별칭을 따로 나열하지 않는다.
 */
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const srcPath = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [{ find: /^@\//, replacement: `${srcPath}/` }],
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // scripts/의 검사기도 회귀 테스트 대상이다 — 문서 게이트가 조용히 약해지면
    // 어떤 게이트도 그것을 잡지 못한다.
    include: ["src/**/*.{test,spec}.{ts,tsx}", "scripts/**/__tests__/*.test.mjs"],
    // DS의 styles.css 등 CSS import는 테스트에서 의미가 없다 — 파싱 비용만 든다.
    css: false,
    // 각 테스트 후 vi.spyOn 원복 (수동 restore 누락으로 테스트가 서로 오염되는 것을 막는다)
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      // 목킹 인프라·라우트 파일·타입 선언은 커버리지 분모에서 제외한다.
      exclude: ["src/**/*.d.ts", "src/**/__tests__/**", "src/mocks/**", "src/app/**", "src/instrumentation.ts"],
    },
  },
});
