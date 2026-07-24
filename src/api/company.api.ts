import api from './client'
import type {
  ApiResult,
  Company,
  CompanyCreateRequest,
  CompanyDeleteResponse,
  CompanyListFilter,
  CompanyPage,
} from '@/types'

export const companyApi = {
  getList: (params?: CompanyListFilter): ApiResult<CompanyPage> =>
    api.get<CompanyPage>('/companies', params),

  create: (body: CompanyCreateRequest): ApiResult<Company> =>
    api.post<Company>('/companies', body),

  delete: (companyId: Company['companyId']): ApiResult<CompanyDeleteResponse> =>
    api.delete<CompanyDeleteResponse>(`/companies/${companyId}`),
}
