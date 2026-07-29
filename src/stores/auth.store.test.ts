import { createTestingPinia } from '@pinia/testing'
import { describe, expect, it, vi } from 'vitest'

import { useAuthStore } from './auth.store'
import type { AuthUser } from '@/types'

const adminUser: AuthUser = {
  companyId: 'company-1',
  memberId: 'member-1',
  memberNo: 'EMP0001',
  name: '관리자',
  email: 'admin@example.com',
  departmentId: 'department-1',
  departmentName: '구매자산팀',
  role: 'ADMIN',
  status: 'ACTIVE',
}

describe('auth store with @pinia/testing', () => {
  it('creates an authenticated store state without calling real APIs', () => {
    createTestingPinia({
      createSpy: vi.fn,
      initialState: {
        auth: {
          user: adminUser,
          accessToken: 'testing-access-token',
        },
      },
    })

    const auth = useAuthStore()

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.currentRole).toBe('ADMIN')
    expect(auth.isAdmin).toBe(true)
  })

  it('stubs actions so component and store tests can assert calls safely', async () => {
    createTestingPinia({
      createSpy: vi.fn,
      stubActions: true,
    })

    const auth = useAuthStore()
    await auth.login({
      companyCode: 'hanwha',
      memberNo: 'EMP0001',
      password: 'EMP0001',
    })

    expect(auth.login).toHaveBeenCalledTimes(1)
  })
})
