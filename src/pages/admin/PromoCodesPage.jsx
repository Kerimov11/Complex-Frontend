import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminNotice from '../../components/admin/AdminNotice'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import StatCard from '../../components/admin/StatCard'
import { formatMoney } from '../../components/admin/formatters'
import { adminApi } from '../../services/api/adminApi'

const STATUS_META = {
  ACTIVE: {
    label: 'Aktiv',
    className: 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100',
  },
  DISABLED: {
    label: 'Deaktiv',
    className: 'border-white/15 bg-white/5 text-frost/60',
  },
  SCHEDULED: {
    label: 'Başlamayıb',
    className: 'border-sky-300/35 bg-sky-400/15 text-sky-100',
  },
  EXPIRED: {
    label: 'Müddəti bitib',
    className: 'border-red-400/35 bg-red-500/15 text-red-100',
  },
  EXHAUSTED: {
    label: 'Limit bitib',
    className: 'border-amber-300/35 bg-amber-400/15 text-amber-100',
  },
}

const EMPTY_FORM = {
  code: '',
  type: 'PERCENT',
  discountValue: '',
  maxUses: '',
  maxUsesPerUser: '1',
  validFrom: '',
  validUntil: '',
  description: '',
}

const INPUT_CLASS =
  'w-full rounded-xl border border-white/15 bg-night-900/80 px-3.5 py-2 text-base text-white placeholder-frost/35 outline-none focus:border-ice-300/50 sm:text-sm'
const LABEL_CLASS =
  'mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/55'

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

function randomCode() {
  let out = 'ICE-'
  for (let i = 0; i < 6; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  }
  return out
}

function valueLabel(promo) {
  const n = Number(promo.discountValue)
  if (!Number.isFinite(n)) return '—'
  return promo.type === 'PERCENT' ? `${n}%` : formatMoney(n)
}

function dateLabel(value) {
  if (!value) return '—'
  const [y, m, d] = String(value).slice(0, 10).split('-')
  return d && m && y ? `${d}.${m}.${y}` : value
}

export default function PromoCodesPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const list = await adminApi.getPromoCodes()
      setItems(Array.isArray(list) ? list : [])
    } catch (err) {
      setError(err?.message || 'Promo kodlar yüklənə bilmədi.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(
    () => ({
      active: items.filter((p) => p.status === 'ACTIVE').length,
      uses: items.reduce((sum, p) => sum + (Number(p.usedCount) || 0), 0),
      given: items.reduce((sum, p) => sum + (Number(p.totalDiscountGiven) || 0), 0),
    }),
    [items]
  )

  const setField = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }))

  async function handleCreate(event) {
    event.preventDefault()
    if (submitting) return
    setError('')
    setNotice('')

    const value = Number(form.discountValue)
    if (!Number.isFinite(value) || value <= 0) {
      setError('Endirim dəyəri 0-dan böyük olmalıdır.')
      return
    }
    if (form.type === 'PERCENT' && value > 100) {
      setError('Faiz 100-dən çox ola bilməz.')
      return
    }

    setSubmitting(true)
    try {
      const created = await adminApi.createPromoCode({
        code: form.code.trim() || null,
        description: form.description.trim() || null,
        type: form.type,
        discountValue: value,
        maxUses: form.maxUses === '' ? null : Number(form.maxUses),
        maxUsesPerUser: form.maxUsesPerUser === '' ? null : Number(form.maxUsesPerUser),
        validFrom: form.validFrom || null,
        validUntil: form.validUntil || null,
      })
      setItems((prev) => [created, ...prev])
      setForm(EMPTY_FORM)
      setNotice(`Promo kod yaradıldı: ${created.code}`)
    } catch (err) {
      setError(err?.message || 'Promo kod yaradıla bilmədi.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggle(promo) {
    setBusyId(promo.id)
    setError('')
    setNotice('')
    try {
      const updated = await adminApi.setPromoCodeActive(promo.id, !promo.active)
      setItems((prev) => prev.map((p) => (p.id === promo.id ? updated : p)))
      setNotice(
        updated.active
          ? `${updated.code} aktivləşdirildi.`
          : `${updated.code} deaktiv edildi.`
      )
    } catch (err) {
      setError(err?.message || 'Status dəyişdirilə bilmədi.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(promo) {
    if (!window.confirm(`${promo.code} promo kodunu silmək istədiyinizə əminsiniz?`)) return
    setBusyId(promo.id)
    setError('')
    setNotice('')
    try {
      await adminApi.deletePromoCode(promo.id)
      setItems((prev) => prev.filter((p) => p.id !== promo.id))
      setNotice('Promo kod silindi.')
    } catch (err) {
      setError(err?.message || 'Promo kod silinə bilmədi.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleCopy(code) {
    try {
      await navigator.clipboard.writeText(code)
      setNotice(`Kopyalandı: ${code}`)
    } catch {
      setNotice(`Kod: ${code}`)
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Endirimlər"
        title="Promo kodlar"
        description="Müştərilər bilet alarkən daxil edə biləcəyi promo kodlar yaradın. Promo kod digər endirimlərlə toplanmır: müştəri üçün ən sərfəli variant seçilir."
        actions={
          <button type="button" onClick={load} className="btn-ghost !px-4 !py-2 text-xs">
            Yenilə
          </button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Aktiv kodlar"
          value={stats.active}
          hint="Hazırda istifadə oluna bilənlər"
          tone="success"
          icon="🏷"
        />
        <StatCard
          label="Ümumi istifadə"
          value={stats.uses}
          hint="Promo ilə verilmiş sifarişlər"
          icon="✓"
        />
        <StatCard
          label="Verilmiş endirim"
          value={formatMoney(stats.given)}
          hint="Uğurlu ödənişlər üzrə cəmi"
          icon="₼"
        />
      </div>

      <form
        onSubmit={handleCreate}
        className="glass-strong mb-5 space-y-4 rounded-xl border border-white/10 p-4 sm:p-5"
      >
        <p className="font-display text-sm font-bold uppercase tracking-wider text-ice-200">
          Yeni promo kod
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={LABEL_CLASS} htmlFor="promo-code">
              Kod
            </label>
            <div className="flex gap-2">
              <input
                id="promo-code"
                type="text"
                value={form.code}
                onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                placeholder="Boş = avtomatik"
                className={`${INPUT_CLASS} font-mono uppercase tracking-wider`}
              />
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, code: randomCode() }))}
                className="btn-ghost shrink-0 !px-3 !py-2 text-xs"
                title="Təsadüfi kod yarat"
              >
                🎲
              </button>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="promo-type">
              Endirim növü
            </label>
            <select
              id="promo-type"
              value={form.type}
              onChange={setField('type')}
              className={INPUT_CLASS}
            >
              <option value="PERCENT">Faiz (%)</option>
              <option value="FIXED_AMOUNT">Sabit məbləğ (AZN)</option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="promo-value">
              {form.type === 'PERCENT' ? 'Faiz (1-100)' : 'Məbləğ (AZN)'}
            </label>
            <input
              id="promo-value"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.discountValue}
              onChange={setField('discountValue')}
              placeholder={form.type === 'PERCENT' ? 'məs. 15' : 'məs. 5'}
              className={INPUT_CLASS}
              required
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="promo-max">
              Ümumi limit
            </label>
            <input
              id="promo-max"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={form.maxUses}
              onChange={setField('maxUses')}
              placeholder="Boş = limitsiz"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="promo-per-user">
              Hər müştəri üçün limit
            </label>
            <input
              id="promo-per-user"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={form.maxUsesPerUser}
              onChange={setField('maxUsesPerUser')}
              placeholder="Boş = limitsiz"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="promo-from">
              Başlama tarixi
            </label>
            <input
              id="promo-from"
              type="date"
              value={form.validFrom}
              onChange={setField('validFrom')}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="promo-until">
              Bitmə tarixi
            </label>
            <input
              id="promo-until"
              type="date"
              value={form.validUntil}
              onChange={setField('validUntil')}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="promo-desc">
              Daxili qeyd
            </label>
            <input
              id="promo-desc"
              type="text"
              value={form.description}
              onChange={setField('description')}
              maxLength={200}
              placeholder="məs. Yay kampaniyası"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] leading-relaxed text-frost/50">
            Limit sifariş sayı ilə hesablanır: bir sifariş neçə nəfərlik olsa da bir istifadə sayılır.
            Ödənişi uğursuz olan və ya geri qaytarılan sifarişlər limiti azad edir.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary !px-5 !py-2.5 text-xs font-bold disabled:opacity-50"
          >
            {submitting ? 'Yaradılır…' : 'Promo kod yarat'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4">
          <AdminNotice tone="error">{error}</AdminNotice>
        </div>
      )}
      {notice && (
        <div className="mb-4">
          <AdminNotice tone="success">{notice}</AdminNotice>
        </div>
      )}

      {loading ? (
        <div className="glass rounded-xl p-8 text-center text-sm text-frost/60">Yüklənir…</div>
      ) : items.length === 0 ? (
        <div className="glass-strong rounded-xl p-10 text-center text-sm text-frost/60">
          Hələ promo kod yaradılmayıb.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((promo) => {
            const meta = STATUS_META[promo.status] || STATUS_META.DISABLED
            const limit = promo.maxUses == null ? '∞' : promo.maxUses
            return (
              <article
                key={promo.id}
                className="glass-strong min-w-0 rounded-xl border border-white/15 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(promo.code)}
                      title="Kodu kopyala"
                      className="break-all text-left font-mono text-xl font-bold tracking-wider text-white hover:text-ice-200"
                    >
                      {promo.code}
                    </button>
                    {promo.description && (
                      <p className="mt-1 text-xs text-frost/60">{promo.description}</p>
                    )}
                  </div>
                  <span className={`chip border !py-1 text-[10px] uppercase ${meta.className}`}>
                    {meta.label}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-frost/40">Endirim</dt>
                    <dd className="font-semibold text-white">{valueLabel(promo)}</dd>
                  </div>
                  <div>
                    <dt className="text-frost/40">İstifadə</dt>
                    <dd className="font-semibold text-white">{`${promo.usedCount ?? 0} / ${limit}`}</dd>
                  </div>
                  <div>
                    <dt className="text-frost/40">Hər müştəri üçün</dt>
                    <dd className="font-semibold text-white">
                      {promo.maxUsesPerUser == null ? 'Limitsiz' : `${promo.maxUsesPerUser} dəfə`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-frost/40">Verilmiş endirim</dt>
                    <dd className="font-semibold text-white">{formatMoney(promo.totalDiscountGiven)}</dd>
                  </div>
                  <div>
                    <dt className="text-frost/40">Başlama</dt>
                    <dd className="font-semibold text-white">{dateLabel(promo.validFrom)}</dd>
                  </div>
                  <div>
                    <dt className="text-frost/40">Bitmə</dt>
                    <dd className="font-semibold text-white">{dateLabel(promo.validUntil)}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    disabled={busyId === promo.id}
                    onClick={() => handleToggle(promo)}
                    className="btn-ghost !px-4 !py-2 text-xs disabled:opacity-50"
                  >
                    {promo.active ? 'Deaktiv et' : 'Aktivləşdir'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === promo.id}
                    onClick={() => handleDelete(promo)}
                    className="rounded-xl border border-red-300/30 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-200 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                  >
                    Sil
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
