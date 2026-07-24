import api from './client'
import type {
  ApiResult,
  PageResponse,
} from '@/types'
import type {
  HrEventId,
  HrEventCreateRequest,
  HrEventAssetTargetResponse,
  HrEventResponse,
  HrEventSearchRequest,
  HrTemplateCreateRequest,
  HrTemplateResponse,
} from '@/types/hr'

export const hrApi = {
  // HR 템플릿
  createTemplate(payload: HrTemplateCreateRequest): ApiResult<HrTemplateResponse> {
    return api.post<HrTemplateResponse>(
      '/hr-templates',
      payload,
    )
  },

  getTemplate(): ApiResult<HrTemplateResponse> {
    return api.get<HrTemplateResponse>(
      '/hr-templates',
    )
  },

  deleteTemplate(): ApiResult<HrTemplateResponse> {
    return api.delete<HrTemplateResponse>(
      '/hr-templates',
    )
  },

  // HR 이벤트 

  getEvents(params?: HrEventSearchRequest): ApiResult<PageResponse<HrEventResponse>> {
    return api.get<PageResponse<HrEventResponse>>(
      '/hr-events',
      params,
    )
  },

  createEvent(payload: HrEventCreateRequest): ApiResult<HrEventResponse> {
    return api.post<HrEventResponse>(
      '/hr-events',
      payload,
    )
  },

  getEventTargets(eventId: HrEventId): ApiResult<HrEventAssetTargetResponse[]> {
    return api.get<HrEventAssetTargetResponse[]>(
      `/hr-events/${encodeURIComponent(String(eventId))}/targets`,
    )
  },

  deleteEvent(eventId: HrEventId): ApiResult<HrEventResponse> {
    return api.delete<HrEventResponse>(
      `/hr-events/${encodeURIComponent(String(eventId))}`,
    )
  },

  completeEvent(eventId: HrEventId): ApiResult<HrEventResponse> {
    return api.patch<HrEventResponse>(
      `/hr-events/${encodeURIComponent(String(eventId))}/complete`,
    )
  }
}
