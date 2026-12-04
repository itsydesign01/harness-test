/**
 * 공통 타입 정의
 */

import { type ActionsPriority } from "@itandsy/design-system";

export type ApiResponse<T> = {
  data: T;
  message?: string;
  statusCode: number;
};

export type ApiError = {
  message: string;
  statusCode: number;
  errors?: Record<string, string[]>;
};

export type CommonDialogProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onActionClick: (buttonType: "main" | "subaction" | "alternative") => void;
  heading?: string;
  summary?: string;
  description?: string;
  content?: React.ReactNode;
  fixed?: boolean;
  mainButton?: string;
  subAction?: string;
  mainButtonColor?: string;
  mainButtonDisable?: boolean;
  caption?: string;
  priority?: ActionsPriority;
  adminRadius?: boolean;
  borderAdmin?: boolean;
  bottomSpace?: boolean;
  close?: boolean;
  useHistoryManagement?: boolean;
  historyOptions?: {
    skipPushState?: boolean;
    skipHistoryBack?: boolean | (() => boolean);
    cleanupPreviousModalHistory?: boolean;
  };
  scrollLockClassName?: string;
  isMobileDialog?: boolean;
  showCustomScrollbar?: boolean;
};

export type EmptyStateProps = {
  /** 아이콘·일러스트 슬롯 (장식 — aria-hidden 처리됨) */
  icon?: React.ReactNode;
  /** 안내 제목 — 화면정의서 확정 문구를 그대로 전달 */
  title: string;
  /** 보조 설명 */
  description?: string;
  /** 행동 유도 슬롯 (버튼 등) */
  action?: React.ReactNode;
  className?: string;
};

export type FieldErrorTextProps = {
  /** 오류 문구 — 없으면 렌더하지 않음 */
  message?: string | null;
  /** 입력 요소 aria-describedby 연결용 id */
  id?: string;
  className?: string;
};
