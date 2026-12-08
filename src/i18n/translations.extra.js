/**
 * Geri qaytarma, promo kod və oflayn rejim (PWA) ilə əlavə olunan mətnlərin tərcümələri.
 * translations.js bunları EXACT_MAP və PATTERNS-ə qoşur.
 * Format: 'Azərbaycanca mətn': ['English', 'Русский']
 */

export const EXTRA_EXACT = {
  // Biletlərim: geri qaytarma
  'Bileti geri qaytar': ['Refund ticket', 'Вернуть билет'],
  'Bəli, geri qaytar': ['Yes, refund', 'Да, вернуть'],
  'Geri qaytarılır…': ['Refunding…', 'Возврат…'],
  'Vaz keç': ['Cancel', 'Отмена'],
  'Geri qaytarılıb': ['Refunded', 'Возвращено'],
  'Ödəniş geri qaytarılıb': ['Payment refunded', 'Оплата возвращена'],
  'Geri qaytarılacaq məbləğ': ['Amount to be refunded', 'Сумма к возврату'],
  'Buza girməzdən əvvəl istənilən vaxt geri qaytara bilərsiniz.': [
    'You can refund it at any time before entering the ice.',
    'Вернуть билет можно в любое время до выхода на лёд.',
  ],
  'Bilet ləğv olunacaq və ödənilmiş məbləğ geri qaytarılacaq.': [
    'The ticket will be cancelled and the amount paid will be refunded.',
    'Билет будет аннулирован, а оплаченная сумма возвращена.',
  ],
  'Pulsuz bilet ləğv olunacaq.': [
    'The free ticket will be cancelled.',
    'Бесплатный билет будет аннулирован.',
  ],
  'Konkini artıq təhvil almısınızsa, onu könüllü heyətinə qaytarın.': [
    'If you have already received your skates, please return them to the volunteer staff.',
    'Если вы уже получили коньки, верните их волонтёрам.',
  ],
  'Bu əməliyyatı geri almaq mümkün deyil.': [
    'This action cannot be undone.',
    'Это действие нельзя отменить.',
  ],
  'Bilet geri qaytarıldı.': ['The ticket has been refunded.', 'Билет возвращён.'],

  // Biletlərim: oflayn rejim və quraşdırma
  '📲 Tətbiq kimi quraşdır': ['📲 Install as app', '📲 Установить как приложение'],
  'Oflayn rejimdəsiniz.': ['You are offline.', 'Вы не в сети.'],
  'QR biletləriniz bu cihazda saxlanılıb və internet olmadan da açılır. Konki rezervasiyası və geri qaytarma üçün internet lazımdır.':
    [
      'Your QR tickets are saved on this device and open without internet. Skate reservation and refunds require an internet connection.',
      'Ваши QR-билеты сохранены на этом устройстве и открываются без интернета. Для брони коньков и возврата нужен интернет.',
    ],

  // Server oyanır bildirişi
  'Server oyanır…': ['Server is waking up…', 'Сервер просыпается…'],
  'Bir müddət istifadə olunmayanda server yatır və oyanması 1–3 dəqiqə çəkə bilər. Səhifəni bağlamayın, məlumat avtomatik yüklənəcək.':
    [
      'The server sleeps after a period of inactivity and can take 1–3 minutes to wake up. Keep the page open; the data will load automatically.',
      'После простоя сервер засыпает, и пробуждение может занять 1–3 минуты. Не закрывайте страницу, данные загрузятся автоматически.',
    ],
  'Server cavab vermədi. Server yuxudan oyanırsa bu 1–3 dəqiqə çəkə bilər; bir az sonra yenidən cəhd edin.': [
    'The server did not respond. If it is waking up this can take 1–3 minutes; please try again shortly.',
    'Сервер не ответил. Если он просыпается, это может занять 1–3 минуты; повторите попытку чуть позже.',
  ],
  'Sistemlə əlaqə yoxdur. Bir az sonra yenidən cəhd edin.': [
    'No connection to the system. Please try again shortly.',
    'Нет связи с системой. Повторите попытку чуть позже.',
  ],

  // Qaydalar səhifəsi
  'Onlayn biletinizi buza girməzdən əvvəl istənilən vaxt «Biletlərim» bölməsindən geri qaytara bilərsiniz. Buza girişdən sonra da ilk 10 dəqiqə ərzində geri qaytarma mümkündür; bu müddət bitdikdən sonra ödəniş geri qaytarılmır.':
    [
      'You can refund your online ticket from "My Tickets" at any time before entering the ice. A refund is also possible during the first 10 minutes after entering the ice; after that, the payment is not refunded.',
      'Онлайн-билет можно вернуть в разделе «Мои билеты» в любое время до выхода на лёд. Возврат возможен и в первые 10 минут после выхода на лёд; по истечении этого срока оплата не возвращается.',
    ],

  // Sifariş yekunu: promo kod
  'Promo kod': ['Promo code', 'Промокод'],
  'Promo kodu daxil edin': ['Enter promo code', 'Введите промокод'],
  'Tətbiq et': ['Apply', 'Применить'],
  'Tətbiq olundu': ['Applied', 'Применён'],
  'Tətbiq olunmadı': ['Not applied', 'Не применён'],
  'Promo kodu istifadə etmək üçün hesabınıza daxil olun.': [
    'Sign in to use a promo code.',
    'Войдите в аккаунт, чтобы использовать промокод.',
  ],
  'Əvvəlcə seans seçilməlidir.': ['Please select a session first.', 'Сначала выберите сеанс.'],
  'Bu promo kod hazırkı sifarişə tətbiq olunmadı: digər endirim daha sərfəlidir.': [
    'This promo code was not applied to the current order: another discount is more favourable.',
    'Этот промокод не применён к текущему заказу: другая скидка выгоднее.',
  ],
  'Promo kod tapılmadı və ya aktiv deyil.': [
    'Promo code not found or inactive.',
    'Промокод не найден или неактивен.',
  ],
  'Bu promo kodun müddəti bitib.': ['This promo code has expired.', 'Срок действия промокода истёк.'],
  'Bu promo kodun istifadə limiti bitib.': [
    'This promo code has reached its usage limit.',
    'Лимит использования промокода исчерпан.',
  ],
  'Bu promo kodu artıq istifadə etmisiniz.': [
    'You have already used this promo code.',
    'Вы уже использовали этот промокод.',
  ],

  // Admin: promo kodlar
  'Promo kodlar': ['Promo Codes', 'Промокоды'],
  'Endirim kodları': ['Discount codes', 'Коды скидок'],
  'Endirimlər': ['Discounts', 'Скидки'],
  'Müştərilər bilet alarkən daxil edə biləcəyi promo kodlar yaradın. Promo kod digər endirimlərlə toplanmır: müştəri üçün ən sərfəli variant seçilir.':
    [
      'Create promo codes customers can enter when buying tickets. A promo code is not combined with other discounts: the most favourable option for the customer is applied.',
      'Создавайте промокоды, которые клиенты вводят при покупке билетов. Промокод не суммируется с другими скидками: применяется наиболее выгодный для клиента вариант.',
    ],
  'Aktiv kodlar': ['Active codes', 'Активные коды'],
  'Hazırda istifadə oluna bilənlər': ['Currently usable', 'Доступны сейчас'],
  'Ümumi istifadə': ['Total uses', 'Всего использований'],
  'Promo ilə verilmiş sifarişlər': ['Orders placed with promo codes', 'Заказы с промокодами'],
  'Verilmiş endirim': ['Discount given', 'Предоставлено скидок'],
  'Uğurlu ödənişlər üzrə cəmi': ['Total across successful payments', 'Итого по успешным платежам'],
  'Yeni promo kod': ['New promo code', 'Новый промокод'],
  'Kod': ['Code', 'Код'],
  'Boş = avtomatik': ['Empty = automatic', 'Пусто = автоматически'],
  'Təsadüfi kod yarat': ['Generate random code', 'Сгенерировать код'],
  'Endirim növü': ['Discount type', 'Тип скидки'],
  'Faiz (%)': ['Percent (%)', 'Процент (%)'],
  'Sabit məbləğ (AZN)': ['Fixed amount (AZN)', 'Фиксированная сумма (AZN)'],
  'Faiz (1-100)': ['Percent (1-100)', 'Процент (1-100)'],
  'Məbləğ (AZN)': ['Amount (AZN)', 'Сумма (AZN)'],
  'Ümumi limit': ['Total limit', 'Общий лимит'],
  'Boş = limitsiz': ['Empty = unlimited', 'Пусто = без лимита'],
  'Hər müştəri üçün limit': ['Limit per customer', 'Лимит на клиента'],
  'Başlama tarixi': ['Start date', 'Дата начала'],
  'Bitmə tarixi': ['End date', 'Дата окончания'],
  'Daxili qeyd': ['Internal note', 'Внутренняя заметка'],
  'məs. Yay kampaniyası': ['e.g. Summer campaign', 'напр. Летняя акция'],
  'Limit sifariş sayı ilə hesablanır: bir sifariş neçə nəfərlik olsa da bir istifadə sayılır. Ödənişi uğursuz olan və ya geri qaytarılan sifarişlər limiti azad edir.':
    [
      'The limit counts orders: one order counts as one use however many people it includes. Orders with a failed or refunded payment free up the limit.',
      'Лимит считается по заказам: один заказ — одно использование, сколько бы человек он ни включал. Заказы с неудачной или возвращённой оплатой освобождают лимит.',
    ],
  'Promo kod yarat': ['Create promo code', 'Создать промокод'],
  'Yaradılır…': ['Creating…', 'Создание…'],
  'Hələ promo kod yaradılmayıb.': ['No promo codes created yet.', 'Промокоды ещё не созданы.'],
  'Kodu kopyala': ['Copy code', 'Скопировать код'],
  'İstifadə': ['Usage', 'Использование'],
  'Hər müştəri üçün': ['Per customer', 'На клиента'],
  'Limitsiz': ['Unlimited', 'Без лимита'],
  'Başlama': ['Starts', 'Начало'],
  'Bitmə': ['Ends', 'Окончание'],
  'Deaktiv et': ['Deactivate', 'Деактивировать'],
  'Aktivləşdir': ['Activate', 'Активировать'],
  'Aktiv': ['Active', 'Активен'],
  'Deaktiv': ['Inactive', 'Неактивен'],
  'Başlamayıb': ['Not started', 'Не начался'],
  'Müddəti bitib': ['Expired', 'Истёк'],
  'Limit bitib': ['Limit reached', 'Лимит исчерпан'],
  'Geri qaytarılma tarixi': ['Refund date', 'Дата возврата'],
  'Bu sifarişə tətbiq olunmuş promo kod': [
    'Promo code applied to this order',
    'Промокод, применённый к этому заказу',
  ],
  'Bilet geri qaytarma': ['Ticket refund', 'Возврат билета'],
  'Promo kod yaradıldı': ['Promo code created', 'Промокод создан'],
  'Promo kod deaktiv': ['Promo code disabled', 'Промокод деактивирован'],
}

export const EXTRA_PATTERNS = [
  {
    re: /^Son yenilənmə:\s*(.+)$/,
    en: (_, t) => `Last updated: ${t}`,
    ru: (_, t) => `Последнее обновление: ${t}`,
  },
  {
    re: /^Geri qaytarma (\d{2}:\d{2})-dək mümkündür$/,
    en: (_, t) => `Refund available until ${t}`,
    ru: (_, t) => `Возврат возможен до ${t}`,
  },
  {
    re: /^Geri qaytarılan məbləğ:\s*(.+)$/,
    en: (_, a) => `Amount refunded: ${a}`,
    ru: (_, a) => `Возвращённая сумма: ${a}`,
  },
  {
    re: /^Bilet ləğv edildi və ([\d.,]+) AZN ödəniş geri qaytarıldı\.$/,
    en: (_, a) => `The ticket was cancelled and ${a} AZN was refunded.`,
    ru: (_, a) => `Билет аннулирован, ${a} AZN возвращено.`,
  },
  {
    re: /^Buza girişdən (\d+) dəqiqə keçdiyi üçün bu bileti geri qaytarmaq mümkün deyil\.$/,
    en: (_, n) => `This ticket can no longer be refunded because ${n} minutes have passed since entering the ice.`,
    ru: (_, n) => `Этот билет больше нельзя вернуть: с момента выхода на лёд прошло более ${n} минут.`,
  },
  {
    re: /^Promo kod endirimi \((.+)\)$/,
    en: (_, c) => `Promo code discount (${c})`,
    ru: (_, c) => `Скидка по промокоду (${c})`,
  },
  {
    re: /^Promo kod (\S+) — (.+) endirim$/,
    en: (_, c, v) => `Promo code ${c} — ${v} discount`,
    ru: (_, c, v) => `Промокод ${c} — скидка ${v}`,
  },
  {
    re: /^Promo kod \((.+)\) tətbiq olunmadı: seçilmiş digər endirim daha sərfəlidir\.$/,
    en: (_, c) => `Promo code (${c}) was not applied: the selected other discount is more favourable.`,
    ru: (_, c) => `Промокод (${c}) не применён: выбранная другая скидка выгоднее.`,
  },
  {
    re: /^Promo kod yaradıldı:\s*(.+)$/,
    en: (_, c) => `Promo code created: ${c}`,
    ru: (_, c) => `Промокод создан: ${c}`,
  },
  {
    re: /^([A-Z0-9][A-Z0-9_-]{2,39}) aktivləşdirildi\.$/,
    en: (_, c) => `${c} activated.`,
    ru: (_, c) => `${c} активирован.`,
  },
  {
    re: /^([A-Z0-9][A-Z0-9_-]{2,39}) deaktiv edildi\.$/,
    en: (_, c) => `${c} deactivated.`,
    ru: (_, c) => `${c} деактивирован.`,
  },
  {
    re: /^Kopyalandı:\s*(.+)$/,
    en: (_, c) => `Copied: ${c}`,
    ru: (_, c) => `Скопировано: ${c}`,
  },
  {
    re: /^(\d+) dəfə$/,
    en: (_, n) => `${n} time(s)`,
    ru: (_, n) => `${n} раз`,
  },
]
