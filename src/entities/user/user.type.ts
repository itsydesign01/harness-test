/**
 * 유저 엔티티 타입 정의
 *
 * FSD entities 레이어 예제입니다.
 * 프로젝트에 맞게 수정하여 사용하세요.
 */

export interface User {
  id: string;
  email: string;
  name: string;
  profileImage: string | null;
  createdAt: string;
}

export interface UserProfile extends User {
  bio: string | null;
  phone: string | null;
}
