import { describe, expect, it } from 'vitest'
import { EXACT_MAP, translateString } from './translations'

describe('translateString', () => {
  it('returns the Azerbaijani text unchanged for az', () => {
    expect(translateString('Bileti geri qaytar', 'az')).toBe('Bileti geri qaytar')
  })

  it('translates new exact phrases and keeps surrounding whitespace', () => {
    expect(translateString('Bileti geri qaytar', 'en')).toBe('Refund ticket')
    expect(translateString('  Promo kod ', 'ru')).toBe('  Промокод ')
  })

  it('translates dynamic texts through patterns', () => {
    expect(translateString('Geri qaytarma 14:05-dək mümkündür', 'en')).toBe('Refund available until 14:05')
    expect(translateString('Bilet ləğv edildi və 16.00 AZN ödəniş geri qaytarıldı.', 'en')).toBe(
      'The ticket was cancelled and 16.00 AZN was refunded.'
    )
    expect(translateString('Promo kod YAY20 — 20% endirim', 'ru')).toBe('Промокод YAY20 — скидка 20%')
  })

  it('does not override translations that already existed', () => {
    // "Vaz keç" artıq əsas lüğətdə idi; əlavə lüğət onu əzməməlidir.
    expect(EXACT_MAP['Vaz keç']).toBeDefined()
    expect(translateString('Vaz keç', 'en')).toBe(EXACT_MAP['Vaz keç'][0])
  })

  it('translates backend error messages shown in error boxes', () => {
    expect(translateString('Bu biletin ödənişi artıq geri qaytarılıb.', 'en')).toBe(
      'The payment for this ticket has already been refunded.'
    )
    expect(translateString('Cari şifrə yanlışdır.', 'ru')).toBe('Текущий пароль неверен.')
  })

  it('leaves unknown text as is', () => {
    expect(translateString('Tamamilə naməlum cümlə', 'en')).toBe('Tamamilə naməlum cümlə')
  })
})
