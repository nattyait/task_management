import { useEffect, useRef, useCallback } from 'react'
import { useAuthStore } from '../store/auth'
import type { WsEvent } from '../types'

const WS_URL = 'ws://localhost:3000/cable'

export function useChatChannel(chatId: number | null, onEvent: (event: WsEvent) => void) {
  const currentUser = useAuthStore(s => s.currentUser)
  const wsRef = useRef<WebSocket | null>(null)
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  const subscribe = useCallback(() => {
    if (!chatId || !currentUser) return

    const ws = new WebSocket(`${WS_URL}?user_id=${currentUser.id}`)
    wsRef.current = ws

    ws.onopen = () => {
      ws.send(JSON.stringify({
        command: 'subscribe',
        identifier: JSON.stringify({ channel: 'ChatChannel', chat_id: chatId }),
      }))
    }

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'ping' || data.type === 'welcome' || data.type === 'confirm_subscription') return
      if (data.message) {
        onEventRef.current(data.message as WsEvent)
      }
    }

    ws.onclose = () => {
      // Reconnect after 3s on unexpected close
      setTimeout(subscribe, 3000)
    }
  }, [chatId, currentUser])

  useEffect(() => {
    subscribe()
    return () => {
      wsRef.current?.close()
    }
  }, [subscribe])
}
