/**
 * useModalHistory — 브라우저 뒤로 가기로 모달을 닫는 훅 테스트
 *
 * popstate 타이밍에 의존하는 로직(중첩 모달 스택 · 히스토리 회수 · Strict Mode 이중 실행)이라
 * 실제 사용자 관찰 가능한 동작(onClose 호출 여부 · history API 호출 여부) 위주로 검증한다.
 */
import { createElement, StrictMode } from "react";

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useModalHistory } from "@/shared/hooks/use-modal-history";

// 마이크로태스크 큐를 비운다 — 훅의 cleanup은 releaseModalEntry 호출을 queueMicrotask로 미룬다.
const flushMicrotasks = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

describe("useModalHistory", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("사용자가 뒤로 가기를 누르면(popstate) onClose가 호출된다", () => {
    const onClose = vi.fn();
    const { unmount } = renderHook(() => useModalHistory(true, onClose));

    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);

    // popstate로 이미 닫혔으므로 이 unmount는 추가 히스토리 조작 없이 조용히 끝나야 한다.
    unmount();
  });

  it("중첩된 모달에서 뒤로 가기를 누르면 최상위 모달만 닫힌다", async () => {
    const onCloseOuter = vi.fn();
    const onCloseInner = vi.fn();

    const outer = renderHook(() => useModalHistory(true, onCloseOuter));
    const inner = renderHook(() => useModalHistory(true, onCloseInner));

    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
    });

    expect(onCloseInner).toHaveBeenCalledTimes(1);
    expect(onCloseOuter).not.toHaveBeenCalled();

    inner.unmount();
    outer.unmount();
    await flushMicrotasks();
  });

  it("모달이 열린 채 언마운트되면 history.back()으로 히스토리 엔트리를 회수한다", async () => {
    vi.useFakeTimers();

    const backSpy = vi.spyOn(window.history, "back");
    const onClose = vi.fn();

    const { unmount } = renderHook(() => useModalHistory(true, onClose));

    unmount();

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    // 언마운트 경로는 부모가 이미 사라진 뒤이므로 onClose를 다시 부르지 않고 히스토리만 회수한다.
    expect(backSpy).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("React Strict Mode의 이중 effect 실행에서도 pushState가 한 번만 호출된다", async () => {
    const pushStateSpy = vi.spyOn(window.history, "pushState");
    const onClose = vi.fn();

    const { unmount } = renderHook(() => useModalHistory(true, onClose), {
      wrapper: ({ children }) => createElement(StrictMode, null, children),
    });

    expect(pushStateSpy).toHaveBeenCalledTimes(1);

    unmount();
    await flushMicrotasks();
  });

  it("isOpen이 유지된 채 enabled만 꺼지는 재실행에서는 history.back()이 호출되지 않는다 (회귀)", async () => {
    const backSpy = vi.spyOn(window.history, "back");
    const onClose = vi.fn();

    const { rerender, unmount } = renderHook(
      ({ enabled }: { enabled: boolean }) => useModalHistory(true, onClose, { enabled }),
      { initialProps: { enabled: true } }
    );

    rerender({ enabled: false });
    await flushMicrotasks();

    expect(backSpy).not.toHaveBeenCalled();

    unmount();
    await flushMicrotasks();
  });
});
