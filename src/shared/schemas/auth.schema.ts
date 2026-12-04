/**
 * 인증 관련 Zod 스키마
 *
 * react-hook-form + zodResolver와 함께 사용합니다.
 * 클라이언트 폼 검증과 Server Action 검증에서 동일한 스키마를 공유할 수 있습니다.
 *
 * @example
 * import { useForm } from "react-hook-form";
 * import { zodResolver } from "@hookform/resolvers/zod";
 * import { loginSchema, type LoginFormValues } from "@/shared/schemas";
 *
 * const form = useForm<LoginFormValues>({
 *   resolver: zodResolver(loginSchema),
 * });
 */

import { z } from "zod";

import { isValidPhoneNumber } from "@/shared/utils";

// 빈 값 메시지와 형식 메시지를 분리하기 위해 pipe 사용 —
// z.email()에 min(1)을 체이닝하면 빈 값에서 형식 오류가 먼저 노출된다
const emailSchema = z.string().min(1, "이메일을 입력해주세요.").pipe(z.email("올바른 이메일 형식이 아닙니다."));

// ─── 로그인 ───

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "비밀번호를 입력해주세요.").min(8, "비밀번호는 8자 이상이어야 합니다."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

// ─── 회원가입 ───

export const signupSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1, "비밀번호를 입력해주세요.")
      .min(8, "비밀번호는 8자 이상이어야 합니다.")
      .regex(/[a-z]/, "영문 소문자를 포함해야 합니다.")
      .regex(/[A-Z]/, "영문 대문자를 포함해야 합니다.")
      .regex(/\d/, "숫자를 포함해야 합니다.")
      .regex(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/, "특수문자를 포함해야 합니다."),
    passwordConfirm: z.string().min(1, "비밀번호 확인을 입력해주세요."),
    name: z
      .string()
      .min(1, "이름을 입력해주세요.")
      .min(2, "이름은 2자 이상이어야 합니다.")
      .max(20, "이름은 20자 이하여야 합니다."),
    // 형식 판정의 정본은 shared/utils의 isValidPhoneNumber (010은 11자리 고정 등) — 정규식을 중복하지 않는다
    phone: z
      .string()
      .optional()
      .refine((val) => !val || isValidPhoneNumber(val), { error: "올바른 휴대폰 번호 형식이 아닙니다." }),
    // z.literal(true)·.default()는 입력 타입과 출력 타입을 어긋나게 만들어
    // useForm<SignupFormValues> + zodResolver 조합에서 대입 에러가 난다(미체크 false 초기화 불가).
    agreeTerms: z.boolean().refine((value) => value, { error: "이용약관에 동의해주세요." }),
    agreePrivacy: z.boolean().refine((value) => value, { error: "개인정보 처리방침에 동의해주세요." }),
    agreeMarketing: z.boolean(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    error: "비밀번호가 일치하지 않습니다.",
    path: ["passwordConfirm"],
  });

export type SignupFormValues = z.infer<typeof signupSchema>;
