import { buildWhatsAppLink, buildWhatsAppMessage, type Client, type ClientMetrics } from '../engine'
import { useStore } from '../lib/store'

export function WhatsAppIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  )
}

export function WhatsAppButton({ client, metrics, compact = false }: { client: Client; metrics: ClientMetrics; compact?: boolean }) {
  const { sender } = useStore()
  const text = buildWhatsAppMessage(client, metrics, sender)
  return (
    <a
      href={buildWhatsAppLink(text, client.phone)}
      target="_blank"
      rel="noopener noreferrer"
      className={`btn bg-[#25D366] text-ink hover:bg-[#1ebe5a] ${compact ? 'px-3' : ''}`}
      title={client.phone ? `Enviar a +${client.phone}: ${text}` : `Elegir contacto en WhatsApp: ${text}`}
    >
      <WhatsAppIcon />
      Enviar por WhatsApp
    </a>
  )
}
