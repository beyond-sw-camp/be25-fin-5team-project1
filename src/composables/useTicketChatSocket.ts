import { ref } from 'vue'
import { Client, type IMessage } from '@stomp/stompjs'
import { useAuthStore } from '@/stores'

const ACCESS_TOKEN_KEY = 'accessToken'

const WS_BASE_URL =
  import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8080/ws'
const IS_DEV = import.meta.env.DEV

export type TicketCommentEventType =
  | 'CREATED'
  | 'UPDATED'
  | 'DELETED'

export interface TicketCommentEvent<T = unknown> {
  eventId: string
  eventType: TicketCommentEventType
  ticketId: string
  occurredAt: string | number[]
  payload: T
}

export interface TicketCommentCreateRequest {
  content: string
}

export interface TicketCommentUpdateRequest {
  content: string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object'
    ? value as Record<string, unknown>
    : null
}

function normalizeTicketCommentEvent(value: unknown): TicketCommentEvent | null {
  const record = asRecord(value)
  if (!record) return null

  const eventSource = record.eventType || record.type
    ? record
    : asRecord(record.data)

  const payload = asRecord(eventSource?.payload) ?? eventSource
  const eventType = eventSource?.eventType ?? eventSource?.type
  const ticketId = eventSource?.ticketId ?? payload?.ticketId

  if (
    isTicketCommentEventType(eventType)
    && typeof ticketId === 'string'
    && eventSource
  ) {
    return {
      ...eventSource,
      eventType,
      ticketId,
      payload: normalizeCommentPayload(eventSource.payload ?? payload),
    } as TicketCommentEvent
  }

  if (
    typeof ticketId === 'string'
    && (
      typeof payload?.commentId === 'number'
      || typeof payload?.commentId === 'string'
    )
  ) {
    return {
      eventId: '',
      eventType: typeof payload.content === 'string' ? 'CREATED' : 'DELETED',
      ticketId,
      occurredAt: typeof payload.updatedAt === 'string'
        ? payload.updatedAt
        : typeof payload.deletedAt === 'string'
        ? payload.deletedAt
        : '',
      payload: normalizeCommentPayload(payload),
    }
  }

  return null
}

function isTicketCommentEventType(value: unknown): value is TicketCommentEventType {
  return value === 'CREATED' || value === 'UPDATED' || value === 'DELETED'
}

function normalizeCommentPayload(value: unknown): unknown {
  const payload = asRecord(value)
  if (!payload || !('commentId' in payload)) return value

  return {
    ...payload,
    commentId: Number(payload.commentId),
  }
}

function debug(message: string, ...args: unknown[]) {
  if (IS_DEV) {
    console.log(`[ticket-chat] ${message}`, ...args)
  }
}

export function useTicketChatSocket() {
  const isConnected = ref(false)
  const connectionError = ref<string | null>(null)
  const authStore = useAuthStore()

  let client: Client | null = null

  function getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY) ?? authStore.accessToken
  }

  function connect(
    ticketId: string,
    onEvent: (event: TicketCommentEvent) => void,
  ): boolean {
    debug('connect requested', { ticketId, url: WS_BASE_URL })

    if (client?.active) {
      void disconnect()
    }

    const accessToken = getAccessToken()

    if (!accessToken) {
      connectionError.value = '로그인이 필요합니다.'
      debug('connect skipped: missing access token')
      return false
    }

    const nextClient = new Client({
      brokerURL: WS_BASE_URL,

      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },

      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,

      onConnect: () => {
        if (client !== nextClient) return

        isConnected.value = true
        connectionError.value = null
        debug('connected')

        nextClient.subscribe(
          `/topic/tickets/${ticketId}/comments`,
          (message: IMessage) => {
            if (client !== nextClient) return

            try {
              debug('message received', message.body)
              const event = normalizeTicketCommentEvent(JSON.parse(message.body))
              if (!event) {
                console.warn('댓글 이벤트 형식을 확인할 수 없습니다.', message.body)
                return
              }
              debug('event normalized', event)
              debug('invoking event handler', {
                eventType: event.eventType,
                ticketId: event.ticketId,
              })

              onEvent(event)
            } catch (error) {
              console.error(
                '댓글 이벤트 변환에 실패했습니다.',
                error,
              )
            }
          },
        )
        debug('subscribed', `/topic/tickets/${ticketId}/comments`)
      },

      onStompError: frame => {
        if (client !== nextClient) return

        isConnected.value = false
        connectionError.value =
          frame.headers.message ||
          'STOMP 연결 중 오류가 발생했습니다.'

        console.error('STOMP 오류:', frame)
      },

      onWebSocketError: error => {
        if (client !== nextClient) return

        isConnected.value = false
        connectionError.value =
          'WebSocket 연결에 실패했습니다.'

        console.error('WebSocket 오류:', error)
      },

      onWebSocketClose: () => {
        if (client !== nextClient) return

        isConnected.value = false
      },
    })

    client = nextClient
    client.activate()
    debug('client activated')
    return true
  }

  function createComment(
    ticketId: string,
    request: TicketCommentCreateRequest,
  ) {
    return publish(
      `/app/tickets/${ticketId}/comments/create`,
      request,
    )
  }

  function updateComment(
    ticketId: string,
    commentId: number,
    request: TicketCommentUpdateRequest,
  ) {
    return publish(
      `/app/tickets/${ticketId}/comments/${commentId}/update`,
      request,
    )
  }

  function deleteComment(
    ticketId: string,
    commentId: number,
  ) {
    return publish(
      `/app/tickets/${ticketId}/comments/${commentId}/delete`,
      {},
    )
  }

  function publish(
    destination: string,
    body: unknown,
  ): boolean {
    if (!client?.connected) {
      connectionError.value =
        '채팅 서버에 연결되어 있지 않습니다.'

      return false
    }

    client.publish({
      destination,
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    debug('message sent', { destination, body })

    return true
  }

  async function disconnect() {
    const currentClient = client
    client = null

    if (currentClient) {
      await currentClient.deactivate()
    }

    isConnected.value = false
  }

  return {
    isConnected,
    connectionError,
    connect,
    createComment,
    updateComment,
    deleteComment,
    disconnect,
  }
}
