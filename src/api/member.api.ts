import api from './client'
import type {
  ApiResult,
  Member,
  MemberRegisterRequest,
  MemberListFilter,
  MemberOffboardingStartRequest,
  MemberOffboardingStartResponse,
  DepartmentChangeRequest,
  DepartmentChangeResponse,
  PageResponse,
} from '@/types'

export const memberApi = {
  /** 사원 목록 조회 */
  getList: (params?: MemberListFilter): ApiResult<PageResponse<Member>> =>
    api.get<PageResponse<Member>>('/members', params),

  /** 사원 등록 */
  create: (body: MemberRegisterRequest): ApiResult<Member> =>
    api.post<Member>('/members', body),

  /** 사원 퇴사 처리 시작 */
  startOffboarding: (
    memberId: Member['memberId'],
    body: MemberOffboardingStartRequest = {},
  ): ApiResult<MemberOffboardingStartResponse> =>
    api.post<MemberOffboardingStartResponse>(`/members/${memberId}/offboarding/start`, body),

  /** 사원 소속 부서 변경 */
  changeDepartment: (
    memberId: Member['memberId'],
    body: DepartmentChangeRequest,
  ): ApiResult<DepartmentChangeResponse> =>
    api.patch<DepartmentChangeResponse>(`/members/${memberId}/department`, body),
}
