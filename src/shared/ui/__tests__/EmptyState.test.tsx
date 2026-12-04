/**
 * EmptyState — 컴포넌트 테스트 예제
 *
 * 이 저장소에서 컴포넌트 테스트를 어떻게 쓰는지 보여주는 기준 파일이다.
 * 구현 세부(클래스명·내부 구조)가 아니라 **사용자가 보는 것**을 검증한다.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import EmptyState from "@/shared/ui/EmptyState";

describe("EmptyState", () => {
  it("title을 표시한다", () => {
    render(<EmptyState title="조회 결과가 없습니다" />);

    expect(screen.getByText("조회 결과가 없습니다")).toBeInTheDocument();
  });

  it("description이 없으면 렌더하지 않는다", () => {
    const { rerender } = render(<EmptyState title="비어 있음" />);
    expect(screen.queryByText("검색어를 바꿔보세요")).not.toBeInTheDocument();

    rerender(<EmptyState title="비어 있음" description="검색어를 바꿔보세요" />);
    expect(screen.getByText("검색어를 바꿔보세요")).toBeInTheDocument();
  });

  it("action 슬롯에 넘긴 요소를 렌더한다", () => {
    render(<EmptyState title="비어 있음" action={<button type="button">새로 만들기</button>} />);

    expect(screen.getByRole("button", { name: "새로 만들기" })).toBeInTheDocument();
  });

  it("icon 슬롯은 장식이므로 접근성 트리에서 숨긴다", () => {
    render(<EmptyState title="비어 있음" icon={<span data-testid="empty-icon">icon</span>} />);

    // 스크린리더가 의미 없는 장식을 읽지 않아야 한다.
    expect(screen.getByTestId("empty-icon").parentElement).toHaveAttribute("aria-hidden", "true");
  });
});
