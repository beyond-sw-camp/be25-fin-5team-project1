<template>
  <div class="relative flex h-full min-h-0 flex-col bg-background text-text-main">
    <div class="min-h-0 flex-1 overflow-y-auto pb-14">
      <div class="w-full px-3 pb-8 pt-2">
        <div class="mb-3 flex items-center">
          <button
            type="button"
            class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-text-sub transition hover:border-primary/40 hover:text-primary"
            aria-label="나의 요청 목록으로 돌아가기"
            @click="router.push({ name: 'TicketList' })"
          >
            <ArrowLeft :size="14" />
          </button>
          <p class="page-subtitle">서비스데스크 > 나의 요청 > 상세 내용</p>
        </div>

        <div v-if="isLoading" class="space-y-4">
          <div class="h-12 animate-pulse rounded-xl bg-surface-secondary" />
          <div class="h-44 animate-pulse rounded-2xl bg-surface-secondary" />
          <div class="h-48 animate-pulse rounded-2xl bg-surface-secondary" />
          <div class="grid gap-4 lg:grid-cols-2">
            <div class="h-80 animate-pulse rounded-2xl bg-surface-secondary" />
            <div class="h-80 animate-pulse rounded-2xl bg-surface-secondary" />
          </div>
        </div>

        <div
          v-else-if="errorMessage"
          class="flex min-h-[60vh] flex-col items-center justify-center gap-4 rounded-2xl border border-danger/20 bg-surface p-8"
        >
          <CircleAlert :size="36" class="text-danger" />
          <div class="text-center">
            <p class="font-bold text-text-main">티켓 정보를 불러오지 못했습니다.</p>
            <p class="mt-1 text-sm text-text-sub">{{ errorMessage }}</p>
          </div>
          <Button variant="outline" @click="loadTicketDetail">
            <RefreshCw :size="16" />
            다시 시도
          </Button>
        </div>

        <template v-else-if="ticket">
          <header class="mb-4">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xl font-semibold text-text-muted">#{{ ticket.ticketNo }}</span>
                <span class="text-text-muted">|</span>
                <h1 class="text-2xl font-bold text-text-main">
                  {{ ticket.requestReason || '요청 사유가 등록되지 않았습니다.' }}
                </h1>
              </div>
            </div>
          </header>

          <div class="space-y-4">
            <div class="grid items-stretch gap-4 lg:grid-cols-2">
              <TicketDetailCard title="티켓 상세 내역" class="h-full">
                <template #icon>
                  <TicketCheck :size="18" class="text-primary" />
                </template>

                <dl class="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div
                    v-for="item in ticketInfoItems"
                    :key="item.label"
                    class="border-b border-border pb-3"
                  >
                    <dt class="text-xs font-semibold text-text-muted">{{ item.label }}</dt>
                    <dd class="mt-1.5 text-sm font-semibold text-text-main">{{ item.value }}</dd>
                  </div>
                </dl>
              </TicketDetailCard>

              <TicketDetailCard title="처리 및 상세 정보" class="h-full">
                <template #icon>
                  <ClipboardCheck :size="18" class="text-primary" />
                </template>

                <dl class="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div
                    v-for="item in processingInfoItems"
                    :key="item.label"
                    class="border-b border-border pb-3"
                  >
                    <dt class="text-xs font-semibold text-text-muted">{{ item.label }}</dt>
                    <dd class="mt-1.5 text-sm font-semibold text-text-main">{{ item.value }}</dd>
                  </div>
                </dl>
              </TicketDetailCard>
            </div>

            <TicketDetailCard title="요청 상세 내역" padding="none">
              <template #icon>
                <ClipboardList :size="18" class="text-primary" />
              </template>

              <TicketRequestDetailTable
                :columns="requestDetailColumns"
                :rows="requestDetailRows"
              />

              <div
                v-if="requestDetailReason"
                class="border-t border-border bg-surface-secondary/40 px-5 py-4"
              >
                <p class="text-xs font-semibold text-text-muted">{{ requestDetailReason.label }}</p>
                <p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-main">
                  {{ requestDetailReason.value }}
                </p>
              </div>

              <dl v-if="rejectionReason" class="border-t border-border p-4">
                <div
                  class="rounded-xl border border-danger/20 bg-danger/5 p-4"
                >
                  <dt class="text-xs font-semibold text-danger">반려 사유</dt>
                  <dd class="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-main">
                    {{ rejectionReason }}
                  </dd>
                </div>
              </dl>
            </TicketDetailCard>

            <TicketDetailCard v-if="isDirectPurchaseTicket" title="직접구매 상세 정보">
              <template #icon>
                <ReceiptText :size="18" class="text-orange-500" />
              </template>

              <dl class="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                <div
                  v-for="item in directPurchasePaymentInfoItems"
                  :key="item.label"
                  class="border-b border-border pb-3"
                >
                  <dt class="text-xs font-semibold text-text-muted">{{ item.label }}</dt>
                  <dd class="mt-1.5 break-words text-sm font-semibold text-text-main">
                    {{ item.value }}
                  </dd>
                </div>
              </dl>
            </TicketDetailCard>

            <TicketDetailCard v-if="isDirectPurchaseTicket" title="증빙 파일 목록">
              <template #icon>
                <FileWarning :size="18" class="text-text-muted" />
              </template>

              <div v-if="isEvidenceFilesLoading" class="rounded-lg border border-border bg-surface-secondary/40 px-3 py-3 text-sm font-semibold text-text-muted">
                증빙 파일을 조회하고 있습니다.
              </div>
              <div
                v-else-if="evidenceFiles.length"
                class="divide-y divide-border rounded-lg border border-border bg-surface-secondary/40"
              >
                <div
                  v-for="file in evidenceFiles"
                  :key="String(file.fileId)"
                  class="flex flex-col gap-2 px-3 py-2 md:flex-row md:items-center md:justify-between"
                >
                  <button
                    type="button"
                    class="min-w-0 text-left text-sm font-semibold text-primary hover:underline"
                    @click="openEvidenceFile(file)"
                  >
                    <span class="block truncate">{{ file.originalFilename || extractFilename(file.fileUrl) }}</span>
                    <span class="mt-0.5 block text-xs font-medium text-text-muted">
                      {{ formatFileSize(file.fileSize) }} · {{ formatDate(file.uploadedAt, 'YYYY-MM-DD HH:mm') }}
                    </span>
                  </button>
                </div>
              </div>
              <p
                v-else
                class="rounded-lg border border-dashed border-border bg-surface-secondary/40 px-3 py-2 text-xs font-semibold text-text-muted"
              >
                등록된 증빙 파일이 없습니다.
              </p>

              <p
                v-if="evidenceFilesErrorMessage"
                class="mt-3 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2 text-sm font-semibold text-danger"
                role="alert"
              >
                {{ evidenceFilesErrorMessage }}
              </p>
            </TicketDetailCard>

            <div class="grid items-stretch gap-4 lg:grid-cols-2">
              <TicketProgressHistory :ticket="ticket" />
              <TicketCommunication
                :comments="comments"
                :loading="isCommentsLoading"
                :submitting="isCommentSubmitting"
                :error-message="commentsErrorMessage"
                :submit-error-message="commentSubmitErrorMessage"
                :action-error-message="commentActionErrorMessage"
                :current-member-id="authStore.user?.memberId"
                :submit-version="commentSubmitVersion"
                :action-version="commentActionVersion"
                :updating-comment-id="updatingCommentId"
                :deleting-comment-id="deletingCommentId"
                @retry="loadComments"
                @submit="handleCommentSubmit"
                @update="handleCommentUpdate"
                @delete="handleCommentDeleteRequest"
              />
            </div>
          </div>
        </template>
      </div>
    </div>

    <div
      v-if="ticket && !isLoading && !errorMessage"
      class="absolute -inset-x-4 -bottom-4 z-20 flex h-14 items-center justify-end border-t border-border bg-surface px-6"
    >
      <Button
        v-if="showsDirectPurchasePaymentAction"
        class="mr-2 shrink-0 bg-orange-500! text-white! hover:bg-orange-600! focus:ring-orange-500/50!"
        :disabled="!canRegisterDirectPurchasePayment || isDirectPurchasePaymentActionSubmitting"
        :loading="isPurchasePaymentLoading || isPurchasePaymentSubmitting"
        :title="directPurchasePaymentActionMessage"
        @click="openPurchasePaymentDrawer"
      >
        <ReceiptText :size="15" />
        {{ directPurchasePaymentActionLabel }}
      </Button>
      <Button
        v-if="canCollectMaintenanceAsset"
        variant="outline"
        class="mr-2 shrink-0"
        :loading="isCollectingMaintenanceAsset"
        :disabled="isCancelling || isDirectPurchasePaymentActionSubmitting"
        @click="isMaintenanceCollectModalOpen = true"
      >
        <PackageCheck :size="15" />
        유지보수 자산 회수
      </Button>
      <Button
        variant="outline"
        class="shrink-0 border-danger! text-danger! hover:bg-danger/5!"
        :disabled="!canCancelTicket"
        :loading="isCancelling"
        :title="cancelActionMessage"
        @click="isCancelModalOpen = true"
      >
        요청 취소
      </Button>
    </div>

    <ConfirmationModal
      :is-open="isCancelModalOpen"
      title="요청 취소"
      message="이 티켓의 요청을 취소하시겠습니까? 취소한 요청은 다시 진행할 수 없습니다."
      confirm-text="요청 취소"
      :loading="isCancelling"
      @cancel="isCancelModalOpen = false"
      @confirm="handleCancelTicket"
    />

    <ConfirmationModal
      :is-open="isMaintenanceCollectModalOpen"
      title="유지보수 자산 회수"
      message="유지보수 대상 자산을 회수 처리하시겠습니까? 처리 후 자산 상태가 수리중으로 변경됩니다."
      confirm-text="회수 처리"
      :loading="isCollectingMaintenanceAsset"
      @cancel="isMaintenanceCollectModalOpen = false"
      @confirm="handleCollectMaintenanceAsset"
    />

    <DirectPurchasePaymentDrawer
      v-if="ticket"
      :is-open="isPurchasePaymentDrawerOpen"
      :ticket="ticket"
      :payment-result="purchasePaymentResult"
      :submit-label="directPurchasePaymentActionLabel"
      :submitting="isPurchasePaymentSubmitting"
      :error-message="purchasePaymentErrorMessage"
      @close="closePurchasePaymentDrawer"
      @submit="handlePurchasePaymentSubmit"
      @files-updated="handleDirectPurchaseEvidenceFilesUpdated"
    />

    <ConfirmationModal
      :is-open="Boolean(commentToDelete)"
      title="댓글 삭제"
      message="이 댓글을 삭제하시겠습니까? 삭제한 댓글은 복구할 수 없습니다."
      confirm-text="삭제"
      :loading="deletingCommentId !== null"
      @cancel="handleCommentDeleteCancel"
      @confirm="handleCommentDelete"
    />
  </div>
</template>

<script setup lang="ts">
import {
  ArrowLeft,
  CircleAlert,
  ClipboardCheck,
  ClipboardList,
  FileWarning,
  PackageCheck,
  ReceiptText,
  RefreshCw,
  TicketCheck,
} from 'lucide-vue-next'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError, fileApi, ticketApi } from '@/api'
import Button from '@/components/common/Button.vue'
import ConfirmationModal from '@/components/common/ConfirmationModal.vue'
import DirectPurchasePaymentDrawer from '@/components/ticket/DirectPurchasePaymentDrawer.vue'
import TicketCommunication from '@/components/ticket/TicketCommunication.vue'
import TicketDetailCard from '@/components/ticket/TicketDetailCard.vue'
import TicketProgressHistory from '@/components/ticket/TicketProgressHistory.vue'
import TicketRequestDetailTable from '@/components/ticket/TicketRequestDetailTable.vue'
import { useAuthStore, useNotificationStore } from '@/stores'
import type {
  AssetType,
  DirectPurchasePaymentRequest,
  TicketActualAmountResponse,
  TicketComment,
  TicketDetail,
  TicketStatus,
  TicketType,
} from '@/types'
import type { FileMetadata } from '@/types/file'
import {
  formatCurrency,
  formatDate,
  getTicketDetailStatusLabel,
  getTicketTypeLabel,
  INTANGIBLE_STATUS_LABEL,
  TANGIBLE_STATUS_LABEL,
  TICKET_STATUS_LABEL,
  TICKET_TYPE_LABEL,
} from '@/utils/labels'
import {
  useTicketChatSocket,
  type TicketCommentEvent,
} from '@/composables/useTicketChatSocket'

interface TicketCommentDeletedPayload {
  commentId: number
  deletedAt: string
}

interface DetailItem {
  label: string
  value: string
}

interface RequestDetailColumn {
  key: string
  label: string
}

interface RequestDetailReason {
  label: string
  value: string
}

const CANCELLABLE_TICKET_STATUSES: ReadonlySet<TicketStatus> = new Set([
  'REQUESTED',
  'DEPARTMENT_APPROVED',
])
const DIRECT_PURCHASE_PAYMENT_STATUSES: ReadonlySet<TicketStatus> = new Set([
  'ASSET_APPROVED',
  'IN_PROGRESS',
])
const COMMENT_ACTION_TIMEOUT_MS = 10000
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const notificationStore = useNotificationStore()
const {
  connectionError: ticketChatConnectionError,
  connect: connectTicketChat,
  createComment: sendCreateComment,
  updateComment: sendUpdateComment,
  deleteComment: sendDeleteComment,
  disconnect: disconnectTicketChat,
} = useTicketChatSocket()

const ticket = ref<TicketDetail | null>(null)
const comments = ref<TicketComment[]>([])
const isLoading = ref(false)
const isCommentsLoading = ref(false)
const isCommentSubmitting = ref(false)
const updatingCommentId = ref<number | null>(null)
const deletingCommentId = ref<number | null>(null)
const isCancelling = ref(false)
const isCancelModalOpen = ref(false)
const isCollectingMaintenanceAsset = ref(false)
const isMaintenanceCollectModalOpen = ref(false)
const isPurchasePaymentDrawerOpen = ref(false)
const isPurchasePaymentLoading = ref(false)
const isPurchasePaymentSubmitting = ref(false)
const purchasePaymentMode = ref<'create' | 'update'>('create')
const purchasePaymentResult = ref<TicketActualAmountResponse | null>(null)
const evidenceFiles = ref<FileMetadata[]>([])
const commentToDelete = ref<TicketComment | null>(null)
const errorMessage = ref('')
const commentsErrorMessage = ref('')
const commentSubmitErrorMessage = ref('')
const purchasePaymentErrorMessage = ref('')
const evidenceFilesErrorMessage = ref('')
const commentActionErrorMessage = ref('')
const commentSubmitVersion = ref(0)
const commentActionVersion = ref(0)
let ticketPageRequestVersion = 0
const handledCommentEventIds = new Set<string>()
let commentSubmitTimeoutId: ReturnType<typeof window.setTimeout> | null = null
let commentActionTimeoutId: ReturnType<typeof window.setTimeout> | null = null
const isEvidenceFilesLoading = ref(false)

const ticketId = computed(() => {
  const value = route.params.ticketId
  return typeof value === 'string' ? value.trim() : ''
})
const ticketType = computed<TicketType | undefined>(() => {
  const value = route.query.ticketType
  const rawTicketType = Array.isArray(value) ? value[0] : value
  return typeof rawTicketType === 'string' && Object.prototype.hasOwnProperty.call(TICKET_TYPE_LABEL, rawTicketType)
    ? rawTicketType as TicketType
    : undefined
})

const isRequester = computed(() => (
  Boolean(
    ticket.value
    && authStore.user?.memberId
    && String(ticket.value.requesterId) === authStore.user.memberId,
  )
))

const canCancelTicket = computed(() => (
  Boolean(
    ticket.value
    && (isRequester.value || isAssetTeamRole.value)
    && CANCELLABLE_TICKET_STATUSES.has(ticket.value.status),
  )
))

const canRegisterDirectPurchasePayment = computed(() => {
  const detail = ticket.value
  return Boolean(
    detail
    && isDirectPurchaseTicket.value
    && isRequester.value
    && DIRECT_PURCHASE_PAYMENT_STATUSES.has(detail.status)
    && detail.directPurchaseConfirmationStatus !== 'CONFIRMED',
  )
})

const isDirectPurchaseTicket = computed(() => (
  Boolean(
    ticket.value
    && ticket.value.ticketType === 'PURCHASE_REQUEST'
    && ticket.value.requestMethod === 'DIRECT_PURCHASE',
  )
))

const isDirectPurchasePaymentActionSubmitting = computed(() => (
  isPurchasePaymentLoading.value
  || isPurchasePaymentSubmitting.value
))

const isAssetTeamRole = computed(() => (
  authStore.currentRole === 'ADMIN'
  || authStore.currentRole === 'SUPER_ADMIN'
  || authStore.currentRole === 'ASSET_TEAM'
  || authStore.currentRole === 'ASSET_MANAGER'
))

const canCollectMaintenanceAsset = computed(() => (
  Boolean(
    ticket.value
    && isAssetTeamRole.value
    && ticket.value.ticketType === 'MAINTENANCE_REQUEST'
    && ticket.value.status === 'ASSET_APPROVED'
    && !ticket.value.collectedAt,
  )
))

const showsDirectPurchasePaymentAction = computed(() => {
  const detail = ticket.value
  return Boolean(
    detail
    && isDirectPurchaseTicket.value
    && DIRECT_PURCHASE_PAYMENT_STATUSES.has(detail.status),
  )
})

const directPurchasePaymentInfoItems = computed<DetailItem[]>(() => {
  if (!ticket.value) return []

  const payment = purchasePaymentResult.value
  const proofFileUrl = payment?.proofFileUrl
    ?? payment?.ProofURL
    ?? ticket.value.directPurchaseEvidenceUrl
    ?? ticket.value.proofFileUrl
    ?? null
  const proofUploadedAt = payment?.proofFileUploadedAt
    ?? ticket.value.directPurchaseEvidenceUploadedAt
    ?? ticket.value.proofFileUploadedAt
    ?? null
  const actualAmount = payment?.actualPrice
    ?? payment?.actualAmount
    ?? ticket.value.actualAmount
    ?? null

  return [
    { label: '실제 결제 금액', value: formatCurrency(actualAmount) },
    { label: '구매처', value: payment?.purchaseVendor ?? ticket.value.purchaseVendor ?? '-' },
    { label: '구매 일시', value: formatDate(payment?.purchaseDate ?? ticket.value.purchaseDate, 'YYYY-MM-DD HH:mm') },
    { label: '증빙 파일명', value: extractFilename(proofFileUrl) },
    { label: '증빙 업로드 일시', value: formatDate(proofUploadedAt, 'YYYY-MM-DD HH:mm') },
  ]
})

const directPurchasePaymentActionLabel = computed(() => (
  purchasePaymentMode.value === 'update' || purchasePaymentResult.value || ticket.value?.actualAmount
    ? '직접구매 결과 수정'
    : '직접구매 결과 등록'
))

const directPurchasePaymentActionMessage = computed(() => (
  isRequester.value
    ? '직접구매 후 실제 결제 정보를 등록하거나 수정합니다.'
    : '요청자 본인만 직접구매 결과를 등록할 수 있습니다.'
))

const cancelActionMessage = computed(() => {
  if (!ticket.value) return ''
  if (!isRequester.value && !isAssetTeamRole.value) {
    return '요청자 또는 구매자산팀 권한에서만 이 티켓을 취소할 수 있습니다.'
  }
  if (CANCELLABLE_TICKET_STATUSES.has(ticket.value.status)) {
    return '구매자산팀 승인 전까지 요청을 취소할 수 있습니다.'
  }

  switch (ticket.value.status) {
    case 'ASSET_APPROVED':
    case 'IN_PROGRESS':
      return '구매자산팀 승인 후에는 요청을 취소할 수 없습니다.'
    case 'COMPLETED':
      return '이미 처리가 완료된 요청입니다.'
    case 'DEPARTMENT_REJECTED':
    case 'ASSET_REJECTED':
      return '반려된 요청은 취소할 수 없습니다.'
    case 'CANCELLED':
      return '이미 취소된 요청입니다.'
    default:
      return '현재 상태에서는 요청을 취소할 수 없습니다.'
  }
})

const departmentDecisionAt = computed(() => (
  ticket.value?.departmentApprovedAt
  ?? ticket.value?.departmentRejectedAt
  ?? null
))

const rejectionReason = computed(() => (
  ticket.value?.departmentRejectionReason
  ?? ticket.value?.purchaseRejectionReason
  ?? ''
))

const ticketInfoItems = computed<DetailItem[]>(() => {
  if (!ticket.value) return []

  return [
    {
      label: '티켓 유형',
      value: getTicketTypeLabel(ticket.value.ticketType, ticket.value.requestMethod),
    },
    { label: '요청자', value: ticket.value.requesterName },
    { label: '소속 부서', value: ticket.value.departmentName },
    { label: '부서 승인자', value: ticket.value.approverName ?? '미지정' },
    { label: '부서 처리 일시', value: formatDate(departmentDecisionAt.value, 'YYYY-MM-DD HH:mm') },
    { label: '요청 일시', value: formatDate(ticket.value.requestedAt, 'YYYY-MM-DD HH:mm') },
  ]
})

const processingInfoItems = computed<DetailItem[]>(() => {
  if (!ticket.value) return []

  const commonItems: DetailItem[] = [
    { label: '현재 상태', value: TICKET_STATUS_LABEL[ticket.value.status] },
    { label: '세부 상태', value: getTicketDetailStatusLabel(ticket.value.detailStatus) },
    { label: '구매자산팀 담당자', value: ticket.value.assigneeName ?? '미지정' },
  ]

  switch (ticket.value.ticketType) {
    case 'PURCHASE_REQUEST':
      return [
        ...commonItems,
        { label: '발주 일시', value: formatDate(ticket.value.orderedAt, 'YYYY-MM-DD HH:mm') },
        { label: '납품 확인일', value: formatDate(ticket.value.receivedAt, 'YYYY-MM-DD HH:mm') },
        assetAssignmentOrRegistrationItem(ticket.value),
      ]
    case 'RENTAL':
      return [
        ...commonItems,
        { label: '대여 시작일', value: formatDate(ticket.value.rentalStartDate) },
        { label: '반납 예정일', value: formatDate(ticket.value.rentalDueDate) },
        processingCompletedItem(ticket.value),
      ]
    case 'RENTAL_EXTENSION':
      return [
        ...commonItems,
        { label: '기존 반납 예정일', value: formatDate(ticket.value.previousDueDate) },
        { label: '희망 대여 연장일', value: formatDate(ticket.value.requestedDueDate) },
        processingCompletedItem(ticket.value, '변경 처리 일시', ticket.value.processedAt),
      ]
    case 'MAINTENANCE_REQUEST':
      return [
        ...commonItems,
        { label: '자산 회수 일시', value: formatDate(ticket.value.collectedAt, 'YYYY-MM-DD HH:mm') },
        {
          label: '유지보수 완료 일시',
          value: formatDate(ticket.value.maintenanceCompletedAt, 'YYYY-MM-DD HH:mm'),
        },
        processingCompletedItem(ticket.value),
      ]
    case 'ASSET_RETURN':
      return [
        ...commonItems,
        { label: '자산 회수 일시', value: formatDate(ticket.value.collectedAt, 'YYYY-MM-DD HH:mm') },
        { label: '반납·해지 처리 일시', value: formatDate(ticket.value.processedAt, 'YYYY-MM-DD HH:mm') },
        processingCompletedItem(ticket.value),
      ]
    case 'PURCHASE_RETURN':
      return [
        ...commonItems,
        { label: '자산 회수 일시', value: formatDate(ticket.value.collectedAt, 'YYYY-MM-DD HH:mm') },
        { label: '반품 처리 일시', value: formatDate(ticket.value.processedAt, 'YYYY-MM-DD HH:mm') },
        processingCompletedItem(ticket.value),
      ]
    case 'ASSET_REQUEST':
    default:
      return [
        ...commonItems,
        {
          label: '자산팀 처리 일시',
          value: formatDate(
            ticket.value.purchaseApprovedAt ?? ticket.value.purchaseRejectedAt,
            'YYYY-MM-DD HH:mm',
          ),
        },
        assetAssignmentOrRegistrationItem(ticket.value),
        processingCompletedItem(ticket.value),
      ]
  }
})

const requestDetailColumns = computed<RequestDetailColumn[]>(() => {
  if (!ticket.value) return []

  switch (ticket.value.ticketType) {
    case 'PURCHASE_REQUEST':
      return [
        { key: 'assetType', label: '자산 구분' },
        { key: 'requestedUsageType', label: '사용 구분' },
        { key: 'category', label: '자산 분류' },
        { key: 'itemName', label: '품목명' },
        { key: 'quantity', label: '수량' },
        { key: 'expectedPrice', label: '예상 단가' },
        { key: 'expectedAmount', label: '예상 합계 금액' },
        { key: 'actualAmount', label: '실제 결제 금액' },
      ]
    case 'RENTAL':
      return [
        { key: 'assetType', label: '자산 구분' },
        { key: 'requestedUsageType', label: '사용 구분' },
        { key: 'category', label: '자산 분류' },
        { key: 'itemName', label: '품목명' },
        { key: 'quantity', label: '수량' },
        { key: 'rentalStartDate', label: '희망 대여 시작일' },
        { key: 'requestedDueDate', label: '희망 반납 예정일' },
      ]
    case 'RENTAL_EXTENSION':
      return [
        { key: 'assetType', label: '자산 구분' },
        { key: 'requestedUsageType', label: '사용 구분' },
        { key: 'category', label: '자산 분류' },
        { key: 'itemName', label: '품목명' },
        { key: 'quantity', label: '수량' },
        { key: 'requestedDueDate', label: '희망 대여 연장일' },
      ]
    case 'MAINTENANCE_REQUEST':
      return [
        { key: 'assetType', label: '자산 구분' },
        { key: 'requestedUsageType', label: '사용 구분' },
        { key: 'category', label: '자산 분류' },
        { key: 'itemName', label: '품목명' },
        { key: 'maintenanceReason', label: '요청 내용' },
        { key: 'processedAt', label: '처리 날짜' },
        { key: 'maintenanceResult', label: '처리 상태' },
      ]
    case 'ASSET_RETURN':
      return [
        { key: 'assetType', label: '자산 구분' },
        { key: 'requestedUsageType', label: '사용 구분' },
        { key: 'category', label: '자산 분류' },
        { key: 'itemName', label: '품목명' },
        { key: 'quantity', label: '수량' },
        { key: 'startedAt', label: '사용 시작일' },
        { key: 'assetStatus', label: '자산 상태' },
      ]
    case 'PURCHASE_RETURN':
      return [
        { key: 'assetType', label: '자산 구분' },
        { key: 'requestedUsageType', label: '사용 구분' },
        { key: 'category', label: '자산 분류' },
        { key: 'itemName', label: '품목명' },
        { key: 'returnReason', label: '반품 사유' },
        { key: 'collected', label: '회수 여부' },
        { key: 'refundAmount', label: '환불 금액' },
      ]
    case 'ASSET_REQUEST':
    default:
      return [
        { key: 'assetType', label: '자산 구분' },
        { key: 'requestedUsageType', label: '사용 구분' },
        { key: 'category', label: '자산 분류' },
        { key: 'itemName', label: '품목명' },
        { key: 'quantity', label: '수량' },
      ]
  }
})

const requestDetailRows = computed<Array<Record<string, string>>>(() => {
  if (!ticket.value) return []

  if (!hasRequestDetailData(ticket.value)) return []

  const quantity = ticket.value.quantity
  const expectedAmount = ticket.value.expectedPrice === null
    || ticket.value.expectedPrice === undefined
    || quantity === null
    || quantity === undefined
    ? null
    : ticket.value.expectedPrice * quantity

  return [{
    assetType: assetTypeLabel(ticket.value.assetType),
    requestedUsageType: requestedUsageTypeLabel(ticket.value.requestedUsageType),
    category: ticket.value.categoryName ?? '-',
    itemName: requestItemName(ticket.value),
    quantity: quantity === null || quantity === undefined ? '-' : String(quantity),
    expectedPrice: formatCurrency(ticket.value.expectedPrice),
    expectedAmount: formatCurrency(expectedAmount),
    actualAmount: formatCurrency(ticket.value.actualAmount),
    startedAt: formatDate(ticket.value.startedAt),
    assetStatus: assetStatusLabel(ticket.value.assetStatus),
    rentalStartDate: formatDate(ticket.value.rentalStartDate),
    requestedDueDate: formatDate(ticket.value.requestedDueDate),
    maintenanceReason: ticket.value.maintenanceReason ?? ticket.value.requestReason ?? '-',
    processedAt: formatDate(ticket.value.processedAt),
    maintenanceResult: ticket.value.maintenanceResult ?? getTicketDetailStatusLabel(ticket.value.detailStatus),
    returnReason: ticket.value.returnReason ?? ticket.value.requestReason ?? '-',
    collected: ticket.value.collectedAt ? 'Y' : 'N',
    refundAmount: formatCurrency(ticket.value.refundAmount),
  }]
})

function hasRequestDetailData(detail: TicketDetail): boolean {
  return [
    detail.assetType,
    detail.requestedUsageType,
    detail.categoryName,
    detail.requestedItemName,
    detail.requestedItemDetail,
    detail.productName,
    detail.quantity,
    detail.expectedPrice,
    detail.actualAmount,
    detail.assetStatus,
    detail.startedAt,
    detail.rentalStartDate,
    detail.requestedDueDate,
    detail.rentalDueDate,
    detail.previousDueDate,
    detail.changedDueDate,
    detail.maintenanceReason,
    detail.maintenanceResult,
    detail.returnReason,
    detail.returnResult,
    detail.refundAmount,
    detail.collectedAt,
    detail.processedAt,
  ].some((value) => value !== null && value !== undefined && value !== '')
}

const requestDetailReason = computed<RequestDetailReason | null>(() => {
  if (!ticket.value || ticket.value.ticketType !== 'ASSET_RETURN') return null

  return {
    label: ticket.value.assetType === 'INTANGIBLE' ? '해지 신청 사유' : '반납 신청 사유',
    value: ticket.value.returnReason ?? ticket.value.requestReason ?? '-',
  }
})

function processingCompletedItem(
  detail: TicketDetail,
  pendingLabel = '처리 일시',
  pendingValue?: string | null,
): DetailItem {
  return detail.completedAt
    ? {
        label: '완료 일시',
        value: formatDate(detail.completedAt, 'YYYY-MM-DD HH:mm'),
      }
    : {
        label: pendingLabel,
        value: formatDate(pendingValue, 'YYYY-MM-DD HH:mm'),
      }
}

function assetAssignmentOrRegistrationItem(detail: TicketDetail): DetailItem {
  const assignedAt = detail.assignedAt
  return assignedAt
    ? {
        label: '자산 할당 일시',
        value: formatDate(assignedAt, 'YYYY-MM-DD HH:mm'),
      }
    : {
        label: '자산 등록 일시',
        value: formatDate(detail.registeredAt, 'YYYY-MM-DD HH:mm'),
      }
}

function requestItemName(detail: TicketDetail): string {
  return detail.requestedItemName
    ?? detail.requestedItemDetail
    ?? detail.productName
    ?? '-'
}

function assetTypeLabel(assetType: AssetType | null | undefined): string {
  if (assetType === 'TANGIBLE') return '유형자산'
  if (assetType === 'INTANGIBLE') return '무형자산'
  return '-'
}

function requestedUsageTypeLabel(usageType: TicketDetail['requestedUsageType']): string {
  if (usageType === 'DEPARTMENT') return '공용 자산'
  if (usageType === 'PERSONAL') return '개인 자산'
  return '-'
}

function assetStatusLabel(status: string | null | undefined): string {
  if (!status) return '-'

  const statusLabels: Record<string, string> = {
    ...TANGIBLE_STATUS_LABEL,
    ...INTANGIBLE_STATUS_LABEL,
    RETURN_COLLECTED: '회수 완료',
    RETURNED_TO_VENDOR: '공급처 반품 완료',
  }

  return statusLabels[status] ?? status
}

function extractFilename(fileUrl: string | null | undefined) {
  if (!fileUrl) return '-'
  const [path] = fileUrl.split(/[?#]/)
  const filename = path.split('/').filter(Boolean).at(-1)
  return filename ? decodeURIComponent(filename) : '-'
}

function formatFileSize(value: number | null | undefined) {
  const bytes = Number(value ?? 0)
  if (!Number.isFinite(bytes) || bytes <= 0) return '-'
  const kilobytes = bytes / 1024
  return kilobytes < 1024
    ? `${Math.max(1, Math.round(kilobytes))} KB`
    : `${(kilobytes / 1024).toFixed(1)} MB`
}

function detailErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 403) return '이 티켓을 조회할 권한이 없습니다.'
    if (error.status === 404) return '요청한 티켓을 찾을 수 없습니다.'
    return error.message
  }
  return error instanceof Error ? error.message : '티켓 상세 정보를 불러오지 못했습니다.'
}

async function loadTicketDetail() {
  if (!ticketId.value) {
    ticket.value = null
    errorMessage.value = '올바르지 않은 티켓 ID입니다.'
    return
  }

  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await ticketApi.getDetail(ticketId.value, ticketType.value)
    ticket.value = response.data
    await Promise.all([
      loadDirectPurchasePaymentResult(response.data),
      loadEvidenceFiles(response.data),
    ])
  } catch (error) {
    ticket.value = null
    purchasePaymentResult.value = null
    evidenceFiles.value = []
    errorMessage.value = detailErrorMessage(error)
  } finally {
    isLoading.value = false
  }
}

async function loadDirectPurchasePaymentResult(detail: TicketDetail) {
  purchasePaymentResult.value = null
  purchasePaymentMode.value = 'create'
  if (
    detail.ticketType !== 'PURCHASE_REQUEST'
    || detail.requestMethod !== 'DIRECT_PURCHASE'
    || !DIRECT_PURCHASE_PAYMENT_STATUSES.has(detail.status)
  ) return

  try {
    const response = await ticketApi.getDirectPurchaseResult(detail.ticketId)
    purchasePaymentResult.value = response.data
    purchasePaymentMode.value = 'update'
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return
    purchasePaymentErrorMessage.value = error instanceof Error
      ? error.message
      : '직접구매 결과 정보를 불러오지 못했습니다.'
  }
}

async function loadEvidenceFiles(detail = ticket.value) {
  evidenceFiles.value = []
  evidenceFilesErrorMessage.value = ''
  if (
    !detail
    || detail.ticketType !== 'PURCHASE_REQUEST'
    || detail.requestMethod !== 'DIRECT_PURCHASE'
  ) return

  isEvidenceFilesLoading.value = true
  try {
    const response = await fileApi.getFiles({
      targetType: 'TICKET',
      targetId: detail.ticketId,
    })
    evidenceFiles.value = response.data
  } catch (error) {
    evidenceFilesErrorMessage.value = error instanceof Error
      ? error.message
      : '증빙 파일 목록을 조회하지 못했습니다.'
  } finally {
    isEvidenceFilesLoading.value = false
  }
}

async function openEvidenceFile(file: FileMetadata) {
  evidenceFilesErrorMessage.value = ''
  try {
    const response = await fileApi.getDownloadUrl(file.fileId)
    window.open(response.data.downloadUrl, '_blank')
  } catch (error) {
    evidenceFilesErrorMessage.value = error instanceof Error
      ? error.message
      : '증빙 파일 다운로드 URL을 조회하지 못했습니다.'
  }
}

async function loadComments() {
  if (!ticketId.value) return

  isCommentsLoading.value = true
  commentsErrorMessage.value = ''

  try {
    const response = await ticketApi.getComments(ticketId.value, { page: 0, size: 100 })
    comments.value = response.data.content
  } catch (error) {
    comments.value = []
    commentsErrorMessage.value = error instanceof Error
      ? error.message
      : '댓글을 불러오지 못했습니다.'
  } finally {
    isCommentsLoading.value = false
  }
}

function handleCommentSocketEvent(event: TicketCommentEvent) {
  if (!ticketId.value || event.ticketId !== ticketId.value) return
  if (!shouldHandleCommentEvent(event)) return

  if (event.eventType === 'CREATED') {
    const createdComment = event.payload as TicketComment
    const exists = comments.value.some((comment) => comment.commentId === createdComment.commentId)

    if (!exists) {
      comments.value = [...comments.value, createdComment]
    }

    if (isCommentSubmitting.value) {
      clearCommentSubmitTimeout()
      isCommentSubmitting.value = false
      commentSubmitVersion.value += 1
      notificationStore.success('댓글이 등록되었습니다.')
    }
    return
  }

  if (event.eventType === 'UPDATED') {
    const updatedComment = event.payload as TicketComment

    comments.value = comments.value.map((comment) => (
      comment.commentId === updatedComment.commentId ? updatedComment : comment
    ))

    if (updatingCommentId.value === updatedComment.commentId) {
      clearCommentActionTimeout()
      updatingCommentId.value = null
      commentActionVersion.value += 1
      notificationStore.success('댓글이 수정되었습니다.')
    }
    return
  }

  if (event.eventType === 'DELETED') {
    const deletedComment = event.payload as TicketCommentDeletedPayload

    comments.value = comments.value.filter(
      (comment) => comment.commentId !== deletedComment.commentId,
    )

    if (deletingCommentId.value === deletedComment.commentId) {
      clearCommentActionTimeout()
      deletingCommentId.value = null
      commentToDelete.value = null
      commentActionVersion.value += 1
      notificationStore.success('댓글이 삭제되었습니다.')
    }
  }
}

function shouldHandleCommentEvent(event: TicketCommentEvent) {
  if (!event.eventId) return true
  if (handledCommentEventIds.has(event.eventId)) return false

  handledCommentEventIds.add(event.eventId)
  return true
}

function connectCurrentTicketChat(currentTicketId: string) {
  const didStartConnection = connectTicketChat(currentTicketId, handleCommentSocketEvent)
  if (!didStartConnection) {
    commentsErrorMessage.value = ticketChatConnectionError.value ?? '채팅 서버 연결을 시작하지 못했습니다.'
  }
}

function handleCommentSubmit(content: string) {
  if (!ticketId.value || isCommentSubmitting.value) return

  isCommentSubmitting.value = true
  commentSubmitErrorMessage.value = ''

  const didSend = sendCreateComment(ticketId.value, { content })
  if (!didSend) {
    clearCommentSubmitTimeout()
    isCommentSubmitting.value = false
    commentSubmitErrorMessage.value = '채팅 서버에 연결되어 있지 않아 댓글을 등록하지 못했습니다.'
    return
  }

  startCommentSubmitTimeout()
}

function handleCommentUpdate(commentId: number, content: string) {
  if (!ticketId.value || updatingCommentId.value !== null || deletingCommentId.value !== null) return

  updatingCommentId.value = commentId
  commentActionErrorMessage.value = ''

  const didSend = sendUpdateComment(ticketId.value, commentId, { content })
  if (!didSend) {
    clearCommentActionTimeout()
    updatingCommentId.value = null
    commentActionErrorMessage.value = '채팅 서버에 연결되어 있지 않아 댓글을 수정하지 못했습니다.'
    return
  }

  startCommentActionTimeout(commentId, '댓글 수정 응답을 받지 못했습니다. 잠시 후 다시 시도해주세요.')
}

function handleCommentDeleteRequest(comment: TicketComment) {
  if (updatingCommentId.value !== null || deletingCommentId.value !== null) return

  commentActionErrorMessage.value = ''
  commentToDelete.value = comment
}

function handleCommentDeleteCancel() {
  if (deletingCommentId.value !== null) return
  commentToDelete.value = null
}

function handleCommentDelete() {
  const targetComment = commentToDelete.value
  if (!ticketId.value || !targetComment || deletingCommentId.value !== null) return

  deletingCommentId.value = targetComment.commentId
  commentActionErrorMessage.value = ''

  const didSend = sendDeleteComment(ticketId.value, targetComment.commentId)
  if (!didSend) {
    clearCommentActionTimeout()
    deletingCommentId.value = null
    commentActionErrorMessage.value = '채팅 서버에 연결되어 있지 않아 댓글을 삭제하지 못했습니다.'
    notificationStore.error('댓글 삭제 실패', commentActionErrorMessage.value)
    return
  }

  startCommentActionTimeout(targetComment.commentId, '댓글 삭제 응답을 받지 못했습니다. 잠시 후 다시 시도해주세요.')
}

function startCommentSubmitTimeout() {
  clearCommentSubmitTimeout()
  commentSubmitTimeoutId = window.setTimeout(() => {
    if (!isCommentSubmitting.value) return
    isCommentSubmitting.value = false
    commentSubmitErrorMessage.value = '댓글 등록 응답을 받지 못했습니다. 잠시 후 다시 시도해주세요.'
  }, COMMENT_ACTION_TIMEOUT_MS)
}

function startCommentActionTimeout(commentId: number, message: string) {
  clearCommentActionTimeout()
  commentActionTimeoutId = window.setTimeout(() => {
    if (updatingCommentId.value === commentId) {
      updatingCommentId.value = null
      commentActionErrorMessage.value = message
    }

    if (deletingCommentId.value === commentId) {
      deletingCommentId.value = null
      commentActionErrorMessage.value = message
    }
  }, COMMENT_ACTION_TIMEOUT_MS)
}

function clearCommentSubmitTimeout() {
  if (!commentSubmitTimeoutId) return
  window.clearTimeout(commentSubmitTimeoutId)
  commentSubmitTimeoutId = null
}

function clearCommentActionTimeout() {
  if (!commentActionTimeoutId) return
  window.clearTimeout(commentActionTimeoutId)
  commentActionTimeoutId = null
}

async function handleCancelTicket() {
  if (!ticketId.value || !canCancelTicket.value || isCancelling.value) return

  isCancelling.value = true

  try {
    await ticketApi.cancel(ticketId.value)
    isCancelModalOpen.value = false
    await loadTicketDetail()
    notificationStore.success('요청이 취소되었습니다.')
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : '요청을 취소하지 못했습니다.'
    notificationStore.error('요청 취소 실패', message)
  } finally {
    isCancelling.value = false
  }
}

async function handleCollectMaintenanceAsset() {
  if (
    !ticketId.value
    || !canCollectMaintenanceAsset.value
    || isCollectingMaintenanceAsset.value
  ) return

  isCollectingMaintenanceAsset.value = true

  try {
    await ticketApi.collectMaintenanceAsset(ticketId.value)
    isMaintenanceCollectModalOpen.value = false
    await loadTicketDetail()
    notificationStore.success('유지보수 대상 자산을 회수 처리했습니다.')
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : '유지보수 대상 자산 회수 처리에 실패했습니다.'
    notificationStore.error('유지보수 자산 회수 실패', message)
  } finally {
    isCollectingMaintenanceAsset.value = false
  }
}

async function openPurchasePaymentDrawer() {
  if (!ticketId.value || !canRegisterDirectPurchasePayment.value || isPurchasePaymentLoading.value) return

  purchasePaymentErrorMessage.value = ''
  isPurchasePaymentLoading.value = true

  try {
    const response = await ticketApi.getDirectPurchaseResult(ticketId.value)
    purchasePaymentResult.value = response.data
    purchasePaymentMode.value = 'update'
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      purchasePaymentResult.value = null
      purchasePaymentMode.value = 'create'
    } else {
      const message = error instanceof Error
        ? error.message
        : '직접구매 결과 정보를 불러오지 못했습니다.'
      purchasePaymentErrorMessage.value = message
      notificationStore.error('직접구매 결과 조회 실패', message)
      return
    }
  } finally {
    isPurchasePaymentLoading.value = false
  }

  isPurchasePaymentDrawerOpen.value = true
}

function closePurchasePaymentDrawer() {
  if (isPurchasePaymentLoading.value || isPurchasePaymentSubmitting.value) return
  isPurchasePaymentDrawerOpen.value = false
  purchasePaymentErrorMessage.value = ''
}

async function handlePurchasePaymentSubmit(payload: DirectPurchasePaymentRequest & {
  file: File | null
  assets?: unknown[]
}) {
  if (
    !ticketId.value
    || !canRegisterDirectPurchasePayment.value
    || isDirectPurchasePaymentActionSubmitting.value
  ) return

  isPurchasePaymentSubmitting.value = true
  purchasePaymentErrorMessage.value = ''

  try {
    const {
      file,
      assets,
      serialNumber,
      licenseCode,
      ...paymentResult
    } = payload
    void assets
    void serialNumber
    void licenseCode
    const isUpdate = purchasePaymentMode.value === 'update'
    const response = isUpdate
      ? await ticketApi.updateDirectPurchaseResult(ticketId.value, paymentResult)
      : await ticketApi.setDirectPurchaseResult(ticketId.value, paymentResult)

    purchasePaymentResult.value = response.data
    purchasePaymentMode.value = 'update'

    let evidenceUploadErrorMessage = ''
    if (file) {
      try {
        await ticketApi.uploadEvidence(ticketId.value, file)
        await loadEvidenceFiles()
      } catch (error) {
        evidenceUploadErrorMessage = error instanceof Error
          ? error.message
          : '증빙 파일을 업로드하지 못했습니다.'
      }
    }

    await loadTicketDetail()
    isPurchasePaymentDrawerOpen.value = false
    if (evidenceUploadErrorMessage) {
      notificationStore.warning(
        isUpdate ? '직접구매 결과는 수정되었습니다.' : '직접구매 결과는 등록되었습니다.',
        `증빙 파일 업로드는 실패했습니다. ${evidenceUploadErrorMessage}`,
      )
    } else {
      notificationStore.success(isUpdate ? '직접구매 결과가 수정되었습니다.' : '직접구매 결과가 등록되었습니다.')
    }
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : '직접구매 결과를 저장하지 못했습니다.'
    purchasePaymentErrorMessage.value = message
    notificationStore.error('직접구매 결과 저장 실패', message)
  } finally {
    isPurchasePaymentSubmitting.value = false
  }
}

async function handleDirectPurchaseEvidenceFilesUpdated() {
  await Promise.all([
    loadEvidenceFiles(),
    loadTicketDetail(),
  ])
}

async function loadPage() {
  await Promise.all([loadTicketDetail(), loadComments()])
}

function resetCommentActionState() {
  clearCommentSubmitTimeout()
  clearCommentActionTimeout()
  handledCommentEventIds.clear()
  commentToDelete.value = null
  isCommentSubmitting.value = false
  updatingCommentId.value = null
  deletingCommentId.value = null
  commentSubmitErrorMessage.value = ''
  commentActionErrorMessage.value = ''
  commentActionVersion.value += 1
}

function resetTicketActionState() {
  isPurchasePaymentDrawerOpen.value = false
  isPurchasePaymentLoading.value = false
  isPurchasePaymentSubmitting.value = false
  purchasePaymentMode.value = 'create'
  purchasePaymentResult.value = null
  purchasePaymentErrorMessage.value = ''
  evidenceFiles.value = []
  evidenceFilesErrorMessage.value = ''
  isEvidenceFilesLoading.value = false
}

watch(
  () => [ticketId.value, ticketType.value] as const,
  async () => {
    const requestVersion = ++ticketPageRequestVersion
    isMaintenanceCollectModalOpen.value = false
    isCollectingMaintenanceAsset.value = false
    resetTicketActionState()
    resetCommentActionState()
    await loadPage()
    if (requestVersion !== ticketPageRequestVersion) return
  },
  { immediate: true },
)

watch(
  () => [ticketId.value, authStore.accessToken] as const,
  async ([currentTicketId, accessToken]) => {
    await disconnectTicketChat()
    if (currentTicketId && accessToken) {
      connectCurrentTicketChat(currentTicketId)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  void disconnectTicketChat()
})
</script>
