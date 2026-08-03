import api from './client'
import type {
  ApiResult,
  AssetDemand,
  BudgetHistoryType,
  BudgetLedgerItem,
  BudgetOverview,
  DashboardLifecycleEvent,
  DepartmentBudgetDetail,
  ExpiringAssetSummary,
  ExpiringAssetDetail,
  HrEventStatistics,
  HrLifecycleEvent,
  OwnedAssetSummary,
  OwnedAssetDetail,
  OwnedAssetDetailStatus,
  PageResponse,
  TicketProgressSummary,
} from '@/types'

interface DashboardScopeParams extends Record<string, unknown> {
  departmentId?: string
}

interface PageParams extends Record<string, unknown> {
  page?: number
  size?: number
}

interface AssetDetailParams extends PageParams {
  assetType?: 'TANGIBLE' | 'INTANGIBLE'
  departmentId?: string
  keyword?: string
}

export const dashboardApi = {
  getTicketProgress: (params?: DashboardScopeParams): ApiResult<TicketProgressSummary> =>
    api.get<TicketProgressSummary>('/dashboard/ticket-progress', params),

  getOwnedAssets: (params?: DashboardScopeParams): ApiResult<OwnedAssetSummary> =>
    api.get<OwnedAssetSummary>('/dashboard/owned-assets', params),

  getOwnedAssetDetails: (
    params: AssetDetailParams & { status: OwnedAssetDetailStatus },
  ): ApiResult<PageResponse<OwnedAssetDetail>> =>
    api.get<PageResponse<OwnedAssetDetail>>('/dashboard/owned-assets/details', params),

  getExpiringAssets: (params?: DashboardScopeParams): ApiResult<ExpiringAssetSummary> =>
    api.get<ExpiringAssetSummary>('/dashboard/expiring-assets', params),

  getExpiringAssetDetails: (
    params: AssetDetailParams & { assetType?: 'TANGIBLE' | 'INTANGIBLE' },
  ): ApiResult<PageResponse<ExpiringAssetDetail>> =>
    api.get<PageResponse<ExpiringAssetDetail>>('/dashboard/expiring-assets/details', params),

  getAssetDemands: (params?: PageParams): ApiResult<PageResponse<AssetDemand>> =>
    api.get<PageResponse<AssetDemand>>('/dashboard/asset-demands', params),

  getBudgets: (params?: PageParams): ApiResult<BudgetOverview> =>
    api.get<BudgetOverview>('/dashboard/budgets', params),

  getLifecycleEvents: (params?: PageParams): ApiResult<PageResponse<DashboardLifecycleEvent>> =>
    api.get<PageResponse<DashboardLifecycleEvent>>('/dashboard/lifecycle-events', params),

  getBudgetLedger: (params?: PageParams & {
    departmentId?: string
    budgetYear?: number
    historyType?: BudgetHistoryType
    keyword?: string
  }): ApiResult<PageResponse<BudgetLedgerItem>> =>
    api.get<PageResponse<BudgetLedgerItem>>('/dashboard/budget-ledger', params),

  getDepartmentBudgetDetails: (departmentId: string, year?: number): ApiResult<DepartmentBudgetDetail> =>
    api.get<DepartmentBudgetDetail>('/department-dashboard/budget-details', {
      departmentId,
      year,
    }),

  getDepartmentHrEvents: (
    params?: PageParams & { departmentId?: string; eventType?: string },
  ): ApiResult<PageResponse<HrLifecycleEvent>> =>
    api.get<PageResponse<HrLifecycleEvent>>('/department-dashboard/hr-events', params),

  getDepartmentHrStatistics: (departmentId?: string): ApiResult<HrEventStatistics> =>
    api.get<HrEventStatistics>('/department-dashboard/hr-events/statistics', { departmentId }),
}
