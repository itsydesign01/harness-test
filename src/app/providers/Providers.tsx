"use client";

import { type ReactNode, useEffect } from "react";

import { ThemeProvider, Toaster } from "@itandsy/design-system";

import { customThemeTokens, THEME_STORAGE_KEY } from "@/shared/config/theme";
import { QueryProvider } from "@/shared/lib";
import { useAuthStore } from "@/shared/stores";

import { MswProvider } from "@/mocks";

interface ProvidersProps {
  children: ReactNode;
}

export const Providers = ({ children }: ProvidersProps) => {
  // auth 스토어는 skipHydration이라 마운트 후 수동으로 복원한다 (SSR mismatch 방지)
  useEffect(() => {
    useAuthStore.persist.rehydrate();
  }, []);

  return (
    // MswProvider가 가장 바깥이다 — 목킹이 켜진 개발 환경에서 QueryProvider가 첫 요청을
    // 보내기 전에 워커가 준비돼야 그 요청도 가로채진다. 꺼져 있으면 그대로 통과한다.
    <MswProvider>
      <QueryProvider>
        <ThemeProvider customTokens={customThemeTokens} storageKey={THEME_STORAGE_KEY}>
          {children}
          {/* 토스트 컨테이너 — 앱 루트에 1회만 마운트한다. */}
          <Toaster />
        </ThemeProvider>
      </QueryProvider>
    </MswProvider>
  );
};
