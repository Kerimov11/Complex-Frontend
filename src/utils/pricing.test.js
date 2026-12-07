import { describe, expect, it } from 'vitest'
import { priceFromQuote } from './pricing'

describe('priceFromQuote', () => {
  it('returns null without a quote so the local estimate is used', () => {
    expect(priceFromQuote(null, 'hour')).toBeNull()
  })

  it('maps a backend promo quote to the UI price model', () => {
    const price = priceFromQuote(
      {
        originalPrice: 20,
        discountAmount: 4,
        finalPrice: 16,
        appliedDiscountType: 'PROMO',
        appliedDiscountLabel: 'Promo kod YAY20 — 20% endirim',
        unitPrice: 16,
        quantity: 1,
        freeTickets: 0,
        dayType: 'weekday',
        lines: [
          { label: 'Standart giriş', quantity: 1, unitPrice: 20, total: 20 },
          { label: 'Promo kod endirimi (YAY20)', quantity: 1, unitPrice: -4, total: -4 },
        ],
        notes: [],
      },
      'hour'
    )

    expect(price.payable).toBe(16)
    expect(price.baseTotal).toBe(20)
    expect(price.saved).toBe(4)
    expect(price.appliedDiscountType).toBe('PROMO')
    expect(price.applied).toMatchObject({ key: 'promo', type: 'PROMO' })
    expect(price.lines).toEqual([
      { label: 'Standart giriş', each: 20, qty: 1, total: 20 },
      { label: 'Promo kod endirimi (YAY20)', each: -4, qty: 1, total: -4 },
    ])
  })

  it('treats NONE as no discount', () => {
    const price = priceFromQuote(
      { originalPrice: 25, discountAmount: 0, finalPrice: 25, appliedDiscountType: 'NONE', quantity: 1 },
      'hour'
    )
    expect(price.applied).toBeNull()
    expect(price.payable).toBe(25)
  })
})
