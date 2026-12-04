export * from "@/shared/config/env";
export * from "@/shared/config/theme";

// ⚠️ server-env.ts는 의도적으로 제외한다. `server-only`를 import하는 모듈이라
//    이 배럴에 넣으면 배럴을 참조하는 모든 클라이언트 컴포넌트의 빌드가 깨진다.
//    서버 코드는 `@/shared/config/server-env`로 직접 import한다.
