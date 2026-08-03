import api from './client'
import type { ActivityLog, ApiResult, AuditLog, LogListFilter, PageResponse } from '@/types'

function compactParams(params?: LogListFilter) {
  if (!params) return undefined

  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  )
}

export const logApi = {
  getAuditLogs: (params?: LogListFilter): ApiResult<PageResponse<AuditLog>> =>
    api.get<PageResponse<AuditLog>>('/audit-logs', compactParams(params)),

  getActivityLogs: (params?: LogListFilter): ApiResult<PageResponse<ActivityLog>> =>
    api.get<PageResponse<ActivityLog>>('/activity-logs', compactParams(params)),
}
