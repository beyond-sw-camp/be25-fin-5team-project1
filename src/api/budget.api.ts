import api from './client'
import type { ApiResult, BudgetHistoryItem, BudgetHistorySearchRequest, BudgetListItem, PageResponse } from '@/types'

export const budgetApi = {
  getList: (params?: { page?: number; size?: number; budgetYear?: number }): ApiResult<PageResponse<BudgetListItem>> =>
    api.get<PageResponse<BudgetListItem>>('/budgets', params),

  getHistories: (params?: BudgetHistorySearchRequest): ApiResult<PageResponse<BudgetHistoryItem>> =>
    api.get<PageResponse<BudgetHistoryItem>>('/budget-histories', params),
}
