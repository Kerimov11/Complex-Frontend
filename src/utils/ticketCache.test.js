import { describe, expect, it } from 'vitest'
import { clearTicketsCache, loadTicketsCache, saveTicketsCache } from './ticketCache'

function login(username) {
  localStorage.setItem('ha_auth', JSON.stringify({ token: 'jwt-token', username }))
}

describe('ticketCache', () => {
  const tickets = [{ ticketCode: 'SAV-AAA-0001' }]

  it('saves and loads the list for the logged-in user', () => {
    login('demo')
    saveTicketsCache('demo', tickets)

    const cached = loadTicketsCache('demo')
    expect(cached.tickets).toEqual(tickets)
    expect(cached.savedAt).toBeGreaterThan(0)
  })

  it('never returns another user’s tickets', () => {
    login('demo')
    saveTicketsCache('demo', tickets)

    expect(loadTicketsCache('someone-else')).toBeNull()
  })

  it('does not write after logout (a request that finishes late must not restore the copy)', () => {
    saveTicketsCache('demo', tickets)
    expect(loadTicketsCache('demo')).toBeNull()

    login('other')
    saveTicketsCache('demo', tickets)
    expect(loadTicketsCache('demo')).toBeNull()
  })

  it('clear removes the copy', () => {
    login('demo')
    saveTicketsCache('demo', tickets)
    clearTicketsCache()
    expect(loadTicketsCache('demo')).toBeNull()
  })
})
