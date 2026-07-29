/* eslint-disable vue/one-component-per-file */
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { describe, expect, it } from 'vitest'

import TicketCommunication from './TicketCommunication.vue'
import type { TicketComment } from '@/types'

const StubCard = defineComponent({
  name: 'StubCard',
  template: '<section><slot name="icon" /><slot /></section>',
})

const StubButton = defineComponent({
  name: 'StubButton',
  props: {
    type: { type: String, default: 'button' },
    disabled: { type: Boolean, default: false },
  },
  emits: ['click'],
  template: `
    <button :type="type" :disabled="disabled" @click="$emit('click', $event)">
      <slot />
    </button>
  `,
})

const comments: TicketComment[] = [
  {
    commentId: 1,
    ticketId: 'ticket-1',
    writerId: 'member-1',
    writerName: '김자산',
    writerRole: 'EMPLOYEE',
    content: '기존 댓글입니다.',
    createdAt: '2026-07-29T09:00:00',
    updatedAt: '2026-07-29T09:00:00',
  },
]

function mountTicketCommunication(options: {
  currentMemberId?: string
  comments?: TicketComment[]
} = {}) {
  return mount(TicketCommunication, {
    props: {
      comments: options.comments ?? comments,
      currentMemberId: options.currentMemberId ?? 'member-1',
    },
    global: {
      stubs: {
        TicketDetailCard: StubCard,
        Button: StubButton,
        LoaderCircle: true,
        MessageSquareText: true,
        Pencil: true,
        RefreshCw: true,
        Send: true,
        Trash2: true,
      },
    },
  })
}

describe('TicketCommunication', () => {
  it('emits trimmed comment content when the submit button is clicked', async () => {
    const wrapper = mountTicketCommunication()
    const textarea = wrapper.get('textarea#ticket-comment')

    await textarea.setValue('  새 댓글입니다.  ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('submit')).toEqual([['새 댓글입니다.']])
  })

  it('does not emit submit for blank comments', async () => {
    const wrapper = mountTicketCommunication()
    const textarea = wrapper.get('textarea#ticket-comment')

    await textarea.setValue('   ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('enters edit mode and emits updated comment content', async () => {
    const wrapper = mountTicketCommunication()

    await wrapper.get('button[aria-label="댓글 수정"]').trigger('click')
    const editTextarea = wrapper.get('textarea#ticket-comment-edit-1')

    await editTextarea.setValue('  수정된 댓글입니다.  ')
    await editTextarea.trigger('keydown', { key: 'Enter', ctrlKey: true })

    expect(wrapper.emitted('update')).toEqual([[1, '수정된 댓글입니다.']])
  })

  it('emits delete with the selected comment', async () => {
    const wrapper = mountTicketCommunication()

    await wrapper.get('button[aria-label="댓글 삭제"]').trigger('click')

    expect(wrapper.emitted('delete')).toEqual([[comments[0]]])
  })
})
