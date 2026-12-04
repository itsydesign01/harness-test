"use client";

import { type ReactNode, useEffect } from "react";

import { isServer, QueryClient, QueryClientProvider } from "@tanstack/react-query";

declare global {
  interface Window {
    queryClient?: QueryClient;
  }
}

const makeQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5분
        refetchOnWindowFocus: false, // 창 포커스 시 재요청 비활성화
        retry: false, // 실패 시 재시도 하지 않음
      },
    },
  });
};

let browserQueryClient: QueryClient | undefined = undefined;

export const getQueryClient = () => {
  if (isServer) {
    return makeQueryClient();
  } else {
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
};

interface QueryProviderProps {
  children: ReactNode;
}

export const QueryProvider = ({ children }: QueryProviderProps) => {
  const queryClient = getQueryClient();

  // 개발 환경에서만 전역 접근 가능하도록 window 객체에 추가 (Devtools 대체 — 렌더 순수성 유지를 위해 effect에서 대입)
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      window.queryClient = queryClient;
    }
  }, [queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
