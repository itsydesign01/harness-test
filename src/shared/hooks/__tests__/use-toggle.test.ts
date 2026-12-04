/**
 * useToggle — 훅 테스트 예제
 *
 * 이 저장소에서 훅 테스트를 어떻게 쓰는지 보여주는 기준 파일이다.
 * 새 훅을 만들 때 이 형태를 복사해 쓴다.
 */
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useToggle } from "@/shared/hooks";

describe("useToggle", () => {
  it("초기값을 지정하지 않으면 false로 시작한다", () => {
    const { result } = renderHook(() => useToggle());

    expect(result.current.value).toBe(false);
  });

  it("초기값을 지정하면 그 값으로 시작한다", () => {
    const { result } = renderHook(() => useToggle(true));

    expect(result.current.value).toBe(true);
  });

  it("toggle을 호출하면 값이 반전된다", () => {
    const { result } = renderHook(() => useToggle());

    act(() => result.current.toggle());
    expect(result.current.value).toBe(true);

    act(() => result.current.toggle());
    expect(result.current.value).toBe(false);
  });

  it("setTrue·setFalse는 현재 값과 무관하게 값을 확정한다", () => {
    const { result } = renderHook(() => useToggle());

    act(() => result.current.setTrue());
    act(() => result.current.setTrue());
    expect(result.current.value).toBe(true);

    act(() => result.current.setFalse());
    expect(result.current.value).toBe(false);
  });

  it("제어 함수들은 리렌더링 사이에 참조가 유지된다", () => {
    const { result, rerender } = renderHook(() => useToggle());
    const initial = result.current;

    act(() => result.current.toggle());
    rerender();

    // useCallback으로 감싼 이유가 이것이다 — 자식에 prop으로 내려도 리렌더를 유발하지 않는다.
    expect(result.current.toggle).toBe(initial.toggle);
    expect(result.current.setTrue).toBe(initial.setTrue);
    expect(result.current.setFalse).toBe(initial.setFalse);
  });
});
