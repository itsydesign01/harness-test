/*
 * SVGR(Turbopack rules의 @svgr/webpack) 변환 결과 타입.
 *
 * `declare module "*.svg"`로는 안 된다 — next 기본 선언(next/image-types/global.d.ts)의
 * 동일 패턴 `*.svg: any`와 병합되어 any가 이기고, skipLibCheck 탓에 중복 선언 에러도
 * 침묵한다. 대신 접두사가 더 긴 패턴은 별개 모듈로 취급되고 longest-prefix 규칙으로
 * 우선 매칭되므로, 프로젝트 규약(절대경로 `@/` import)에 맞는 패턴만 선언한다.
 * (상대경로 `./x.svg` import는 여전히 any — 절대경로로 import할 것)
 *
 * import() 타입 표기는 의도적 — top-level import를 쓰면 이 파일이 모듈이 되어
 * 패턴 ambient 모듈 선언이 불가능해진다.
 */
declare module "@/assets/*.svg" {
  const ReactComponent: import("react").FC<import("react").SVGProps<SVGSVGElement>>;
  export default ReactComponent;
}

declare module "@/*.svg" {
  const ReactComponent: import("react").FC<import("react").SVGProps<SVGSVGElement>>;
  export default ReactComponent;
}
