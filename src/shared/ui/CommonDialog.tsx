"use client";

import { cn, Dialog } from "@itandsy/design-system";

import { useModalHistory, useScrollLock } from "@/shared/hooks";
import type { CommonDialogProps } from "@/shared/types/common.type";

/**
 * DS `Dialog`를 감싼 공용 다이얼로그 래퍼.
 *
 * DS Dialog를 직접 쓰지 않고 이 컴포넌트를 쓰는 이유: 열릴 때의 배경 스크롤 잠금(useScrollLock)과
 * 브라우저 뒤로 가기로 닫히는 히스토리 관리(useModalHistory — `useHistoryManagement`로 opt-in)를
 * 한 곳에서 배선해 두기 위해서다. 딤·포털·바깥 클릭 닫기는 DS Dialog(Radix)가 자체 처리한다.
 */
const CommonDialog = ({
  open,
  onOpenChange,
  onActionClick,
  heading,
  fixed = false,
  summary,
  description,
  content,
  mainButton,
  subAction,
  mainButtonColor,
  mainButtonDisable,
  adminRadius = true,
  borderAdmin = true,
  bottomSpace = true,
  caption,
  priority,
  close = true,
  useHistoryManagement = false,
  historyOptions,
  scrollLockClassName = "dialog-open",
  isMobileDialog = false,
  showCustomScrollbar = false,
}: CommonDialogProps) => {
  // 스크롤 잠금 (다이얼로그가 열릴 때 배경 스크롤 방지)
  useScrollLock(open, { className: scrollLockClassName });

  // 히스토리 관리 — 활성 여부는 enabled 옵션이 게이트한다
  useModalHistory(
    open, // ← useHistoryManagement && open이 아니라 그냥 open
    () => onOpenChange?.(false),
    {
      enabled: useHistoryManagement,
      skipPushState: historyOptions?.skipPushState,
      skipHistoryBack: historyOptions?.skipHistoryBack,
      cleanupPreviousModalHistory: historyOptions?.cleanupPreviousModalHistory,
    }
  );

  // 딤·포털·바깥 클릭 닫기는 DS Dialog(Radix)가 자체 처리한다 — 여기서 다시 감싸지 않는다
  return (
    <Dialog
      className={cn(isMobileDialog && "py-3")}
      isBuildIn
      open={open}
      onOpenChange={onOpenChange}
      heading={heading}
      fixed={fixed}
      summary={summary}
      actions={true}
      description={description}
      content={content}
      mainButton={mainButton}
      subAction={subAction}
      adminRadius={adminRadius}
      borderAdmin={borderAdmin}
      mainButtonColor={mainButtonColor}
      mainButtonDisable={mainButtonDisable}
      bottomSpace={bottomSpace}
      close={close}
      onActionClick={onActionClick}
      caption={caption}
      priority={priority}
      showCustomScrollbar={showCustomScrollbar}
    />
  );
};

export default CommonDialog;
