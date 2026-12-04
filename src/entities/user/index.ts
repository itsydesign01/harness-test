/**
 * User Entity - barrel export
 *
 * FSD entities 레이어 예제입니다.
 * 상위 레이어(features, layouts, app)에서 이 index를 통해 import합니다.
 *
 * @example
 * import { useMeQuery, type User } from "@/entities/user";
 */

export { getMe, getUserProfile } from "./user.api";
export { useMeQuery, useUserProfileQuery } from "./user.query";
export type { User, UserProfile } from "./user.type";
