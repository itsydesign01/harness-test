"use client";

// ============================================
// 1. Import
// ============================================
import { useState } from "react";

import { TextBox, TextField } from "@itandsy/design-system";

import { CommonDialog } from "@/shared/ui";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================
/** 한 줄 입력 필드 (Figma CD00102 순서·문구) */
const TEXT_FIELDS = [
  { key: "companyName", label: "회사명", placeholder: "소속 회사명을 입력해주세요" },
  { key: "managerName", label: "담당자명", placeholder: "담당자명을 입력해주세요" },
  { key: "phone", label: "연락처", placeholder: "연락 받으실 연락처를 입력해주세요 (숫자만 입력 가능)" },
  { key: "email", label: "이메일", placeholder: "연락 받으실 이메일 주소를 입력해주세요" },
] as const;

type TextFieldKey = (typeof TEXT_FIELDS)[number]["key"];

const INITIAL_VALUES: Record<TextFieldKey, string> = { companyName: "", managerName: "", phone: "", email: "" };

/** 문의 내용 최대 글자 수 (Figma 0/300) */
const INQUIRY_MAX_LENGTH = 300;

// ============================================
// 3. 컴포넌트
// ============================================
/**
 * SignupInquiryDialog 컴포넌트의 Props 타입
 */
type SignupInquiryDialogProps = {
  /** 열림 여부 */
  open: boolean;
  /**
   * 열림 상태가 바뀔 때 호출 (바깥 클릭·ESC·취소 포함)
   * @param open - 바뀐 열림 상태
   */
  onOpenChange: (open: boolean) => void;
};

/**
 * 가입 문의하기 다이얼로그 (CD00102).
 *
 * 로그인 화면의 '문의하기'로 연다. 회사명·담당자명·연락처·이메일과 선택 입력인 문의 내용(최대 300자)을 받는다.
 *
 * ## 사용 시 주의사항
 * - UI 단계라 '문의하기'는 비활성 상태로 두고 클릭은 console.info만 한다. 필수 입력·검증은 동작 단계에서 붙인다.
 *
 * @param props - {@link SignupInquiryDialogProps}
 * @example
 * ```tsx
 * <SignupInquiryDialog open={open} onOpenChange={setOpen} />
 * ```
 * @see {@link SignupInquiryDialogProps}
 */
const SignupInquiryDialog = ({ open, onOpenChange }: SignupInquiryDialogProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const [values, setValues] = useState(INITIAL_VALUES);
  const [inquiry, setInquiry] = useState("");

  // ============================================
  // 5. 핸들러 함수
  // ============================================
  const handleActionClick = (buttonType: "main" | "subaction" | "alternative") => {
    console.info("가입 문의 다이얼로그 버튼:", buttonType);
    if (buttonType === "subaction") onOpenChange(false);
  };

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <CommonDialog
      open={open}
      onOpenChange={onOpenChange}
      heading="가입 문의하기"
      close={false}
      subAction="취소"
      mainButton="문의하기"
      mainButtonDisable
      onActionClick={handleActionClick}
      content={
        <div className="flex flex-col gap-2.5 px-webResponsive-content-horizon-margin pb-1">
          {TEXT_FIELDS.map((field) => (
            <TextField
              key={field.key}
              id={`signup-inquiry-${field.key}`}
              size="medium"
              inputRadius="rounded-admin"
              label={field.label}
              placeholder={field.placeholder}
              value={values[field.key]}
              onChange={(value) => setValues((prev) => ({ ...prev, [field.key]: value }))}
            />
          ))}
          <TextBox
            id="signup-inquiry-content"
            size="medium"
            label="문의 내용"
            subLabel="(선택)"
            placeholder="문의 내용을 입력해주세요"
            height={192}
            count
            maxLength={INQUIRY_MAX_LENGTH}
            value={inquiry}
            onChange={setInquiry}
          />
        </div>
      }
    />
  );
};

export default SignupInquiryDialog;
