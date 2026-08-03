import api from './client'
import type {
  ApiResult,
  LoginRequest,
  LoginResponse,
  PasswordChangeRequest,
  PasswordChangeResponse,
} from '@/types'

export const authApi = {
  login: (body: LoginRequest): ApiResult<LoginResponse> =>
    api.post<LoginResponse>('/auth/login', body),

  logout: (): ApiResult<null> =>
    api.post<null>('/auth/logout', null, { skipAuthRefresh: true }),

  reissue: (): ApiResult<{ accessToken: string }> =>
    api.post<{ accessToken: string }>('/auth/reissue'),

  changePassword: (body: PasswordChangeRequest): ApiResult<PasswordChangeResponse> =>
    api.patch<PasswordChangeResponse>('/members/me/password', body),
}
