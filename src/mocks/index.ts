/**
 * 목킹 배럴 — 애플리케이션이 import해도 되는 것만 노출한다.
 *
 * `node`(테스트 서버)·`browser`(워커)·`handlers`는 의도적으로 제외했다.
 * 배럴에 넣으면 app 진입점을 통해 msw가 프로덕션 번들에 딸려 들어간다.
 * 테스트는 `@/mocks/node`·`@/mocks/handlers`로 직접 import한다.
 */
export { MswProvider } from "./MswProvider";
