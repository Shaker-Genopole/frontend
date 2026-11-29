import { toast } from 'sonner'
import { type Command } from './model'
import { useDemoStore } from './store'

export function act(command: Command, message?: string) {
  try {
    useDemoStore.getState().dispatch(command)
    if (message) toast.success(message)
    return true
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : 'This action could not be completed.'
    )
    return false
  }
}

export function downloadJson(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            environment: 'sandbox',
            exportedAt: new Date().toISOString(),
            data,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    )
  )
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function formatTime(value: string) {
  const date = new Date(value)
  const time = date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  return date.toDateString() === new Date().toDateString()
    ? time
    : `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`
}
