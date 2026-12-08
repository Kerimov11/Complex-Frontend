import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, SERVER_WAKE_EVENT, api, requestConfig } from './client'

function jsonResponse(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('request: waiting for a sleeping backend', () => {
  const original = { ...requestConfig }

  beforeEach(() => {
    requestConfig.attemptTimeoutMs = 200
    requestConfig.retryDelaysMs = [5, 5, 5]
    requestConfig.slowNoticeMs = 10
  })

  afterEach(() => {
    Object.assign(requestConfig, original)
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('retries a GET after a network error and returns the data', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(200, { onIce: 3 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.getLive()).resolves.toEqual({ onIce: 3 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('retries a GET while the proxy answers 503 during start-up', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(503, { message: 'starting' }))
      .mockResolvedValueOnce(jsonResponse(502, {}))
      .mockResolvedValueOnce(jsonResponse(200, { onIce: 1 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.getLive()).resolves.toEqual({ onIce: 1 })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('gives up after the last attempt with a clear message', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)

    const error = await api.getLive().catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('never repeats a request that changes data (e.g. payment)', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.createPayment({ amount: 20 })).rejects.toMatchObject({ status: 0 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not retry client errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(404, { message: 'Tapılmadı' }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.getLive()).rejects.toMatchObject({ status: 404, message: 'Tapılmadı' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not wait when the device is offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.getLive()).rejects.toMatchObject({ status: 0 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('announces a slow request and clears the notice when it finishes', async () => {
    const events = []
    const listener = (e) => events.push(e.detail.waking)
    window.addEventListener(SERVER_WAKE_EVENT, listener)
    const fetchMock = vi.fn(
      () => new Promise((resolve) => setTimeout(() => resolve(jsonResponse(200, {})), 40))
    )
    vi.stubGlobal('fetch', fetchMock)

    await api.getLive()
    window.removeEventListener(SERVER_WAKE_EVENT, listener)

    expect(events).toEqual([true, false])
  })
})
