import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useFetch } from './hooks'

function Probe({ load }: { load: (signal: AbortSignal) => Promise<string> }) {
  const request = useFetch(load, [])
  return <span>{request.loading ? 'loading' : request.data}</span>
}

describe('request lifecycle', () => {
  it('aborts an in-flight request when its consumer unmounts', () => {
    let receivedSignal: AbortSignal | undefined
    const load = vi.fn((signal: AbortSignal) => {
      receivedSignal = signal
      return new Promise<string>(() => undefined)
    })
    const view = render(<Probe load={load}/>)
    expect(receivedSignal?.aborted).toBe(false)
    view.unmount()
    expect(receivedSignal?.aborted).toBe(true)
  })
})
