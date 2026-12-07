import { Link } from 'react-router-dom'
import IdentityVerificationFields from './IdentityVerificationFields'
import { RULES } from '../../data/config'
import { formatDateAZ, formatDurationAZ } from '../../utils/datetime'

/** Sağ sütun: sifariş yekunu, promo kod, yaş/şəxsiyyət təsdiqi və ödəniş düyməsi. */
export default function OrderSummary({
  agreeTerms,
  applyPromo,
  bookingDob,
  duration,
  error,
  finCode,
  handleCheckout,
  identityConfirmedCheck,
  identityDocumentNumber,
  identityPhotoData,
  isAuthenticated,
  isCustomer,
  now,
  openAuth,
  price,
  promoChecking,
  promoCode,
  promoError,
  promoInput,
  qty,
  quote,
  quoteLoading,
  removePromo,
  setAgreeTerms,
  setBookingDob,
  setFinCode,
  setIdentityConfirmedCheck,
  setIdentityDocumentNumber,
  setIdentityPhotoData,
  setPromoInput,
  skatesError,
  skatesLoading,
  skatesSorted,
  submitting,
  todayISO,
  user,
}) {
  return (
    <div className="h-fit min-w-0 lg:sticky lg:top-24">
      <div className="glass-strong rounded-xl p-4 sm:p-6">
        <p className="font-display text-sm font-bold uppercase tracking-wider text-ice-200">
          Sifariş yekunu
        </p>

        <div className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between text-frost/70">
            <span>Tarix</span>
            <span className="font-semibold text-white">
              {formatDateAZ(todayISO)}
            </span>
          </div>
          <div className="flex justify-between text-frost/70">
            <span>Saat</span>
            <span className="font-semibold text-white">
              {`${String(new Date(now).getHours()).padStart(2, '0')}:${String(new Date(now).getMinutes()).padStart(2, '0')}`}
            </span>
          </div>
          <div className="flex justify-between text-frost/70">
            <span>Müddət</span>
            <span className="font-semibold text-white">
              {formatDurationAZ(duration)}
            </span>
          </div>
          <div className="flex justify-between text-frost/70">
            <span>Nəfər</span>
            <span className="font-semibold text-white">{qty}</span>
          </div>
          <div className="flex justify-between text-frost/70">
            <span>Orijinal məbləğ</span>
            <span className="font-semibold text-white">
              {Math.round(Number(price.baseTotal ?? 0) * 100) / 100} AZN
            </span>
          </div>
          <div className="flex justify-between text-frost/70">
            <span>Vahid qiymət</span>
            <span className="font-semibold text-white">
              {price.unitPrice} AZN
            </span>
          </div>
          {price.freeCount > 0 && (
            <div className="flex justify-between font-semibold text-emerald-300">
              <span>Pulsuz</span>
              <span>{price.freeCount} nəfər</span>
            </div>
          )}
          {price.applied && (
            <div className="flex justify-between text-ice-200">
              <span>Endirim</span>
              <span className="text-right">
                -{Math.round(Number(price.saved ?? 0) * 100) / 100} AZN
              </span>
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-frost/45">
              Hesablama
            </p>
            <div className="mt-2 space-y-1.5">
              {(price.lines || []).map((line, index) => (
                <div
                  key={`${line.label}-${index}`}
                  className="flex justify-between gap-3 text-xs text-frost/65"
                >
                  <span>
                    {line.label} × {line.qty}
                  </span>
                  <span className="shrink-0 font-semibold text-white">
                    {Math.round(Number(line.total) * 100) / 100} AZN
                  </span>
                </div>
              ))}
              {quoteLoading && (
                <p className="text-[11px] text-frost/45">
                  Qiymət yoxlanılır…
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-frost/45">
            Promo kod
          </p>
          {promoCode ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-bold text-emerald-200">{promoCode}</span>
              <span
                className={
                  quote?.promoApplied ? 'font-semibold text-emerald-200' : 'font-semibold text-amber-200'
                }
              >
                {quote?.promoApplied ? 'Tətbiq olundu' : 'Tətbiq olunmadı'}
              </span>
              <button
                type="button"
                onClick={removePromo}
                className="font-bold text-frost/60 underline underline-offset-2 hover:text-white"
              >
                Sil
              </button>
            </div>
          ) : (
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    applyPromo()
                  }
                }}
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                placeholder="Promo kodu daxil edin"
                aria-label="Promo kod"
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-night-900/80 px-3 py-2 text-base uppercase tracking-wider text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:text-sm"
              />
              <button
                type="button"
                onClick={applyPromo}
                disabled={!promoInput.trim() || promoChecking}
                className="btn-ghost shrink-0 !px-3.5 !py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
              >
                {promoChecking ? '…' : 'Tətbiq et'}
              </button>
            </div>
          )}
          {!isAuthenticated && (
            <p className="mt-2 text-[11px] text-frost/45">
              Promo kodu istifadə etmək üçün hesabınıza daxil olun.
            </p>
          )}
          {promoError && (
            <p className="mt-2 text-xs font-semibold text-amber-200">{promoError}</p>
          )}
        </div>

        <div className="mt-5 border-t border-dashed border-white/20 pt-4">
          <div className="flex items-end justify-between">
            <span className="text-sm text-frost/60">Ödəniləcək</span>
            <span className="font-display text-3xl font-bold text-white">
              {price.payable === 0
                ? 'Pulsuz'
                : `${Math.round(price.payable * 100) / 100} AZN`}
            </span>
          </div>
          {(price.notes || []).map((note) => (
            <p key={note} className="mt-2 text-xs text-frost/50">
              {note}
            </p>
          ))}
        </div>

        {!isAuthenticated && (
          <p className="mt-5 rounded-xl border border-ice-300/25 bg-ice-400/10 px-4 py-3 text-xs leading-relaxed text-frost/65">
            Konki rezervasiyası avtomatik yaradılacaq.{' '}
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="font-bold text-ice-200 underline decoration-ice-300/40 underline-offset-4 hover:text-white"
            >
              Hesabınıza daxil olun
            </button>{' '}
            və ya demo hesabla davam edin.
          </p>
        )}

        <button
          type="button"
          onClick={handleCheckout}
          disabled={
            submitting ||
            quoteLoading ||
            skatesLoading ||
            Boolean(skatesError) ||
            skatesSorted.length === 0
          }
          className={`btn-primary mt-3 w-full text-center sm:whitespace-nowrap ${
            submitting ||
            quoteLoading ||
            skatesLoading ||
            Boolean(skatesError) ||
            skatesSorted.length === 0
              ? 'cursor-not-allowed opacity-50'
              : ''
          }`}
        >
          {submitting
            ? 'Ödəniş emal olunur…'
            : quoteLoading
              ? 'Qiymət yoxlanılır…'
              : price.payable === 0
                ? 'Pulsuz bileti al'
                : 'Ödəniş et və bilet al'}
        </button>

        {error && (
          <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">
            {error}
          </p>
        )}

        <div className="mt-5 space-y-1.5 text-[11px] leading-relaxed text-frost/45">
          {RULES.map((r) => (
            <p key={r}>• {r}</p>
          ))}
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-4">
          <input
            type="checkbox"
            id="agreeTerms"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-ice-300"
          />
          <label
            htmlFor="agreeTerms"
            className="cursor-pointer text-xs leading-relaxed text-frost/75"
          >
            İstifadə şərtlərini, qayda və qadağaları, habelə müştəri
            öhdəliklərini oxudum, onlara əməl etməyi öz üzərimə götürürəm.{' '}
            <Link
              to="/qaydalar"
              className="font-semibold text-ice-200 underline decoration-ice-300/40 underline-offset-4 hover:text-white"
            >
              Ətraflı oxu
            </Link>
          </label>
        </div>

        {isAuthenticated &&
          isCustomer &&
          (!user?.ageVerified || !user?.identityConfirmed) && (
            <div className="mt-4 rounded-lg border border-ice-300/30 bg-ice-400/10 p-4">
              <p className="font-display text-sm font-bold text-white">
                18+ yaş və şəxsiyyət vəsiqəsinin təsdiqi
              </p>
              <p className="mt-2 text-xs leading-relaxed text-frost/65">
                18+ bilet alışı üçün məlumatlarınızı bir dəfə təsdiqləyin.
                Növbəti bilet alışlarında bu təsdiq təkrar tələb olunmayacaq.
              </p>

              {!user?.ageVerified && (
                <div className="mt-3">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/60">
                    Doğum tarixiniz (18+ tələbi)
                  </label>
                  <input
                    type="date"
                    value={bookingDob}
                    min="1900-01-01"
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setBookingDob(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-night-900/80 px-4 py-2.5 text-base text-white outline-none transition-colors focus:border-ice-300/60 [color-scheme:dark] sm:text-sm"
                  />
                </div>
              )}

              {!user?.identityConfirmed && (
                <div className="mt-3">
                  <IdentityVerificationFields
                    documentNumber={identityDocumentNumber}
                    onDocumentNumberChange={setIdentityDocumentNumber}
                    finCode={finCode}
                    onFinCodeChange={setFinCode}
                    photoData={identityPhotoData}
                    onPhotoDataChange={setIdentityPhotoData}
                    confirmed={identityConfirmedCheck}
                    onConfirmedChange={setIdentityConfirmedCheck}
                    rejectionReason={user?.identityRejectionReason || ''}
                  />
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  )
}
