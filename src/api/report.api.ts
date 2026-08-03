import api from './client'
import type {
  ApiResult,
  OperationReportFilter,
  PurchaseRequestsReport,
  PurchaseRequestsReportFilter,
  RecoveryReport,
  UnreturnedAssetsReport,
  UnreturnedAssetsReportFilter,
} from '@/types'

function compactParams(params?: object) {
  if (!params) return undefined

  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  )
}

export const reportApi = {
  getUnreturnedAssets: (params?: UnreturnedAssetsReportFilter): ApiResult<UnreturnedAssetsReport> =>
    api.get<UnreturnedAssetsReport>('/reports/operations/unreturned-assets', compactParams({
      topDelayedUserLimit: params?.topDelayedUserLimit,
    })),

  getRecovery: (params?: OperationReportFilter): ApiResult<RecoveryReport> =>
    api.get<RecoveryReport>('/reports/operations/recovery', compactParams({
      startDate: params?.startDate,
      endDate: params?.endDate,
    })),

  getPurchaseRequests: (params?: PurchaseRequestsReportFilter): ApiResult<PurchaseRequestsReport> =>
    api.get<PurchaseRequestsReport>('/reports/operations/purchase-requests', compactParams({
      startDate: params?.startDate,
      endDate: params?.endDate,
      page: params?.page,
      size: params?.size,
    })),
}
