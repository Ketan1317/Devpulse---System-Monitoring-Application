import api from "./axios";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  active: boolean;
  createdAt: string;
}

export const getProfile = (signal?: AbortSignal) => {
  return api.get<UserProfile>("/me", { signal });
};