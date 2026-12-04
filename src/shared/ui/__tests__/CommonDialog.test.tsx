/**
 * CommonDialog — DS Dialog 래퍼 컴포넌트 테스트
 *
 * 히스토리 관리(useModalHistory)는 use-modal-history.test.ts에서 별도로 검증하므로
 * 여기서는 useHistoryManagement를 켜지 않고 열림/닫힘 상호작용 위주로만 검증한다.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CommonDialog from "@/shared/ui/CommonDialog";

describe("CommonDialog", () => {
  it("open이 true면 heading을 화면에 보여준다", () => {
    render(
      <CommonDialog
        open
        onOpenChange={vi.fn()}
        onActionClick={vi.fn()}
        heading="정말 삭제하시겠어요?"
        mainButton="삭제"
      />
    );

    expect(screen.getByText("정말 삭제하시겠어요?")).toBeInTheDocument();
  });

  it("open이 false면 다이얼로그 콘텐츠를 렌더하지 않는다", () => {
    render(
      <CommonDialog
        open={false}
        onOpenChange={vi.fn()}
        onActionClick={vi.fn()}
        heading="정말 삭제하시겠어요?"
        mainButton="삭제"
      />
    );

    expect(screen.queryByText("정말 삭제하시겠어요?")).not.toBeInTheDocument();
  });

  it("닫기(X) 버튼을 클릭하면 onOpenChange(false)가 호출된다", () => {
    const onOpenChange = vi.fn();
    render(
      <CommonDialog
        open
        onOpenChange={onOpenChange}
        onActionClick={vi.fn()}
        heading="정말 삭제하시겠어요?"
        mainButton="삭제"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "닫기" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("mainButton을 클릭하면 onActionClick이 'main'과 함께 호출된다", () => {
    const onActionClick = vi.fn();
    render(
      <CommonDialog
        open
        onOpenChange={vi.fn()}
        onActionClick={onActionClick}
        heading="정말 삭제하시겠어요?"
        mainButton="삭제"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "삭제" }));

    expect(onActionClick).toHaveBeenCalledWith("main");
  });

  it("close가 false면 닫기(X) 버튼을 렌더하지 않는다", () => {
    render(
      <CommonDialog
        open
        onOpenChange={vi.fn()}
        onActionClick={vi.fn()}
        heading="정말 삭제하시겠어요?"
        mainButton="삭제"
        close={false}
      />
    );

    expect(screen.queryByRole("button", { name: "닫기" })).not.toBeInTheDocument();
  });
});
