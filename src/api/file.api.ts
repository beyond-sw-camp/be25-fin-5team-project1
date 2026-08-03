import { api } from './client'
import type { ApiResult } from '@/types'
import type { FileDownloadUrlResponse, FileMetadata, FileTargetType, FileUploadRequest } from '@/types/file'

function compactParams(params?: object) {
  if (!params) return undefined

  const entries = Object.entries(params).filter(([, value]) => (
    value !== undefined && value !== null && value !== ''
  ))
  return entries.length ? Object.fromEntries(entries) : undefined
}

export const fileApi = {
  upload: ({ file, targetType, targetId }: FileUploadRequest): ApiResult<FileMetadata> => {
    const formData = new FormData()
    formData.append('file', file)
    if (targetType) formData.append('targetType', targetType)
    if (targetId !== undefined && targetId !== null) formData.append('targetId', String(targetId))

    return api.upload<FileMetadata>('/files', formData)
  },

  getFiles: (params?: { targetType?: FileTargetType; targetId?: number | string }): ApiResult<FileMetadata[]> =>
    api.get<FileMetadata[]>('/files', compactParams(params)),

  getDownloadUrl: (fileId: number | string): ApiResult<FileDownloadUrlResponse> =>
    api.get<FileDownloadUrlResponse>(`/files/${fileId}/download-url`),

  deleteFile: (fileId: number | string): ApiResult<null> =>
    api.delete<null>(`/files/${fileId}`),
}
