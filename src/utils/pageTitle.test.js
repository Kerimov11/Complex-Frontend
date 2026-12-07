import { describe, expect, it } from 'vitest'
import { pageTitleFor } from './pageTitle'

describe('pageTitleFor', () => {
  it('gives every public page its own title', () => {
    expect(pageTitleFor('/bilet')).toBe('Onlayn bilet al | HƏİKK Buz Arenası')
    expect(pageTitleFor('/qaydalar')).toContain('Qaydalar')
    expect(pageTitleFor('/')).toContain('Buz Arenası')
  })

  it('uses one title for staff panels and falls back to the home title', () => {
    expect(pageTitleFor('/admin/promo-codes')).toBe('İdarəetmə paneli | HƏİKK Buz Arenası')
    expect(pageTitleFor('/volunteer/reservations')).toBe('İdarəetmə paneli | HƏİKK Buz Arenası')
    expect(pageTitleFor('/naməlum')).toBe(pageTitleFor('/'))
  })
})
