// axios.ts는 모듈 평가 시점에 인스턴스·인터셉터를 등록하는 부작용 모듈이라 배럴에서 재수출하지 않는다.
// (배럴을 import하는 것만으로 API를 쓰지 않는 페이지 번들에도 axios가 딸려 들어간다)
// 필요한 곳에서 `@/shared/lib/axios`를 직접 import할 것.
export * from "@/shared/lib/query-client";

// ⚠️ server-fetch.ts는 의도적으로 제외한다. `server-only`를 import하는 모듈이라
//    이 배럴을 참조하는 클라이언트 컴포넌트(QueryProvider 등)의 빌드가 깨진다.
//    Server Component·Route Handler는 `@/shared/lib/server-fetch`로 직접 import한다.
