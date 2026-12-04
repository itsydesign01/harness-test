/**
 * useMeQuery — TanStack Query 훅 테스트 예제
 *
 * 쿼리 훅은 axios·API 함수를 스텁하지 않고 MSW로 네트워크 경계에서 검증한다.
 * 훅부터 인터셉터, 응답 봉투 해제(ApiResponse<T> → data)까지 실제 경로가 그대로 돈다.
 */
import { type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API_ENDPOINTS } from "@/shared/constants";

import { useMeQuery, useUserProfileQuery } from "@/entities/user";

import { apiPath, mockUser } from "@/mocks/handlers";
import { server } from "@/mocks/node";

/**
 * 테스트마다 새 QueryClient를 만든다 — 캐시를 공유하면 앞 테스트의 결과가 뒤 테스트를 통과시킨다.
 * retry는 반드시 꺼야 한다. 켜두면 실패 케이스가 재시도를 기다리다 타임아웃난다.
 */
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return Wrapper;
};

describe("useMeQuery", () => {
  it("응답 봉투를 벗긴 유저 데이터를 반환한다", async () => {
    const { result } = renderHook(() => useMeQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(mockUser);
  });

  it("서버가 500을 반환하면 에러 상태가 된다", async () => {
    server.use(http.get(apiPath(API_ENDPOINTS.AUTH.ME), () => new HttpResponse(null, { status: 500 })));

    const { result } = renderHook(() => useMeQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe("useUserProfileQuery", () => {
  it("동적 경로 상수로 만든 URL이 핸들러와 맞물린다", async () => {
    const { result } = renderHook(() => useUserProfileQuery("user-1"), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.id).toBe("user-1");
  });

  it("userId를 인코딩해 다른 엔드포인트로 새지 않게 한다", async () => {
    // 인코딩하지 않으면 `/users/me/settings`가 되어 전혀 다른 엔드포인트를 호출한다.
    let requestedPath = "";
    server.use(
      http.get(apiPath(API_ENDPOINTS.USER.DETAIL(":userId")), ({ request, params }) => {
        requestedPath = new URL(request.url).pathname;
        return HttpResponse.json({ data: { ...mockUser, id: String(params.userId) }, statusCode: 200 });
      })
    );

    const { result } = renderHook(() => useUserProfileQuery("me/settings"), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(requestedPath.endsWith("/users/me%2Fsettings")).toBe(true);
  });
});
