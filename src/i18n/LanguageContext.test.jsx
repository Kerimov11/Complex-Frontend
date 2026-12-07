import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { LanguageProvider, useLanguage } from './LanguageContext'

function Probe() {
  const { setLang, t } = useLanguage()
  return (
    <div>
      <p>Bileti geri qaytar</p>
      <input placeholder="Promo kodu daxil edin" aria-label="promo" />
      <span data-testid="t-value">{t('Tətbiq et')}</span>
      <button type="button" onClick={() => setLang('en')}>to-en</button>
      <button type="button" onClick={() => setLang('az')}>to-az</button>
    </div>
  )
}

describe('LanguageProvider', () => {
  it('loads the dictionary on demand and translates text, attributes and t()', async () => {
    const user = userEvent.setup()
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>
    )
    expect(screen.getByText('Bileti geri qaytar')).toBeInTheDocument()

    await user.click(screen.getByText('to-en'))

    expect(await screen.findByText('Refund ticket')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText('promo')).toHaveAttribute('placeholder', 'Enter promo code')
    )
    await waitFor(() => expect(screen.getByTestId('t-value')).toHaveTextContent('Apply'))
    expect(localStorage.getItem('ha_ice_lang')).toBe('en')

    await user.click(screen.getByText('to-az'))
    expect(await screen.findByText('Bileti geri qaytar')).toBeInTheDocument()
  })

  it('starts in the saved language', async () => {
    localStorage.setItem('ha_ice_lang', 'ru')
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>
    )
    expect(await screen.findByText('Вернуть билет')).toBeInTheDocument()
  })
})
