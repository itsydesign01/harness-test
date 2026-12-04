"use client";

// ============================================
// 1. Import
// ============================================
import { useState } from "react";

import { Dialog, TextBox, TextField } from "@itandsy/design-system";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** 가입 문의 입력값 (Figma CD00102 필드) */
type SignUpInquiryValues = {
  /** 회사명 */
  companyName: string;
  /** 담당자명 */
  managerName: string;
  /** 연락처 */
  phone: string;
  /** 이메일 */
  email: string;
  /** 문의 내용(선택) */
  message: string;
};

const INITIAL_VALUES: SignUpInquiryValues = {
  companyName: "",
  managerName: "",
  phone: "",
  email: "",
  message: "",
};

/** 한 줄 입력 필드 — 라벨·placeholder는 Figma CD00102 문구 그대로 */
const TEXT_FIELDS: { key: Exclude<keyof SignUpInquiryValues, "message">; label: string; placeholder: string }[] = [
  { key: "companyName", label: "회사명", placeholder: "소속 회사명을 입력해주세요" },
  { key: "managerName", label: "담당자명", placeholder: "담당자명을 입력해주세요" },
  { key: "phone", label: "연락처", placeholder: "연락 받으실 연락처를 입력해주세요 (숫자만 입력 가능)" },
  { key: "email", label: "이메일", placeholder: "연락 받으실 이메일 주소를 입력해주세요" },
];

/** 문의 내용 최대 글자 수 (Figma 카운터 0/300) */
const MESSAGE_MAX_LENGTH = 300;

/** 문의 내용 입력 영역 높이(px) — Figma `Input/Text Box` */
const MESSAGE_HEIGHT = 192;

/**
 * SignUpInquiryDialog 컴포넌트의 Props 타입
 */
type SignUpInquiryDialogProps = {
  /** 다이얼로그 열림 여부 */
  open: boolean;
  /**
   * 열림 상태 변경 시 호출된다(ESC·바깥 클릭·[취소]).
   * @param open - 바뀐 열림 상태
   */
  onOpenChange: (open: boolean) => void;
};

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 가입 문의하기 다이얼로그 (CD00102)
 *
 * 로그인 화면의 [문의하기]에서 열리며, 회사명·담당자명·연락처·이메일·문의 내용(선택)을 입력받는다.
 * DS `Dialog`(제목 + 콘텐츠 + 취소/문의하기 액션)로 구성한다.
 *
 * ## 사용 시 주의사항
 * - UI 단계 구현이다. 필수 입력 검증·[문의하기] 활성화 조건·전송은 동작/API 단계에서 붙인다 —
 *   지금은 Figma 기본 상태대로 [문의하기]가 비활성이다.
 *
 * @param props - {@link SignUpInquiryDialogProps}
 * @example
 * ```tsx
 * const [open, setOpen] = useState(false);
 * <SignUpInquiryDialog open={open} onOpenChange={setOpen} />
 * ```
 * @see {@link SignUpInquiryDialogProps}
 */
const SignUpInquiryDialog = ({ open, onOpenChange }: SignUpInquiryDialogProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const [values, setValues] = useState<SignUpInquiryValues>(INITIAL_VALUES);

  // ============================================
  // 5. 핸들러 함수
  // ============================================

  /**
   * 필드 값 갱신
   * @param key - 갱신할 필드
   * @param value - 입력값
   */
  const handleValueChange = (key: keyof SignUpInquiryValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleActionClick = (buttonType: "main" | "subaction" | "alternative") => {
    if (buttonType === "subaction") {
      onOpenChange(false);
      return;
    }
    // TODO: 가입 문의 전송 (동작/API 단계)
    console.info("[SignUpInquiryDialog] 문의하기 클릭");
  };

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      heading="가입 문의하기"
      close={false}
      content={
        <div className="flex flex-col gap-[10px] px-webResponsive-content-horizon-margin py-webResponsive-content-vertical-margin">
          {TEXT_FIELDS.map((field) => (
            <TextField
              key={field.key}
              id={`sign-up-inquiry-${field.key}`}
              size="medium"
              labelSize="medium"
              inputRadius="rounded-admin"
              label={field.label}
              placeholder={field.placeholder}
              value={values[field.key]}
              onChange={(value) => handleValueChange(field.key, value)}
            />
          ))}
          <TextBox
            id="sign-up-inquiry-message"
            labelSize="medium"
            subLabelSize="medium"
            label="문의 내용"
            subLabel="(선택)"
            placeholder="문의 내용을 입력해주세요"
            height={MESSAGE_HEIGHT}
            maxLength={MESSAGE_MAX_LENGTH}
            count
            value={values.message}
            onChange={(value) => handleValueChange("message", value)}
          />
        </div>
      }
      priority="neutral"
      subAction="취소"
      mainButton="문의하기"
      mainButtonDisable
      adminRadius
      isBuildIn
      onActionClick={handleActionClick}
    />
  );
};

export default SignUpInquiryDialog;
