/**
 * Backend-in qaytardığı sabit xəta/məlumat mesajlarının tərcümələri.
 * Bu mesajlar səhifədə xəta qutusunda göstərilir və DOM tərcüməçisi onları bu lüğətlə EN/RU-ya çevirir.
 * Mesaj backend-də dəyişərsə, burada da yenilənməlidir (əks halda sadəcə Azərbaycanca görünür).
 * Format: 'Azərbaycanca mesaj': ['English', 'Русский']
 */
export const SERVER_EXACT = {
  // Ümumi / sistem
  'Sistem xətası baş verdi. Bir az sonra yenidən cəhd edin.': [
    'A system error occurred. Please try again later.',
    'Произошла системная ошибка. Повторите попытку позже.',
  ],
  'Sessiya bitib və ya giriş tələb olunur. Zəhmət olmasa yenidən daxil olun.': [
    'Your session has ended or sign-in is required. Please sign in again.',
    'Сессия истекла или требуется вход. Пожалуйста, войдите снова.',
  ],
  'Bu əməliyyat üçün icazəniz yoxdur.': [
    'You do not have permission for this action.',
    'У вас нет прав на это действие.',
  ],
  'Sorğudakı məlumatlar düzgün deyil.': ['The request data is invalid.', 'Данные запроса неверны.'],
  'Sorğulanan ünvan tapılmadı.': ['The requested address was not found.', 'Запрошенный адрес не найден.'],
  'Sorğunun məzmun tipi dəstəklənmir.': [
    'The request content type is not supported.',
    'Тип содержимого запроса не поддерживается.',
  ],
  'Sorğunun məzmunu və ya parametrləri düzgün deyil.': [
    'The request body or parameters are invalid.',
    'Тело или параметры запроса неверны.',
  ],
  'Bu ünvan üçün bu HTTP metodu dəstəklənmir.': [
    'This HTTP method is not supported for this address.',
    'Этот HTTP-метод не поддерживается для данного адреса.',
  ],
  'Bu əməliyyat mövcud məlumatla toqquşur və ya başqa qeydlərə bağlıdır.': [
    'This action conflicts with existing data or is linked to other records.',
    'Это действие конфликтует с существующими данными или связано с другими записями.',
  ],
  'Məlumat eyni anda başqa əməliyyatla dəyişdirildi. Zəhmət olmasa yenidən cəhd edin.': [
    'The data was changed by another action at the same time. Please try again.',
    'Данные одновременно изменены другой операцией. Повторите попытку.',
  ],
  'İstifadəçi tapılmadı.': ['User not found.', 'Пользователь не найден.'],

  // Hesab və profil
  'Bu istifadəçi adı artıq mövcuddur.': ['This username already exists.', 'Это имя пользователя уже занято.'],
  'Bu e-poçt ünvanı ilə artıq hesab mövcuddur.': [
    'An account with this e-mail already exists.',
    'Аккаунт с этим e-mail уже существует.',
  ],
  'Bu telefon nömrəsi ilə artıq hesab mövcuddur.': [
    'An account with this phone number already exists.',
    'Аккаунт с этим номером телефона уже существует.',
  ],
  'Bu e-poçt artıq istifadə olunur.': ['This e-mail is already in use.', 'Этот e-mail уже используется.'],
  'Bu e-poçt ünvanı artıq istifadə olunur.': ['This e-mail is already in use.', 'Этот e-mail уже используется.'],
  'Bu e-poçt ünvanı artıq başqa hesabda istifadə olunur.': [
    'This e-mail is already used by another account.',
    'Этот e-mail уже используется другим аккаунтом.',
  ],
  'Bu telefon nömrəsi artıq başqa hesabda istifadə olunur.': [
    'This phone number is already used by another account.',
    'Этот номер телефона уже используется другим аккаунтом.',
  ],
  'Bu e-poçt domeni mövcud deyil və ya poçt qəbul etmir.': [
    'This e-mail domain does not exist or does not accept mail.',
    'Этот почтовый домен не существует или не принимает почту.',
  ],
  'E-poçt ünvanı düzgün formatda deyil (məs: ad@gmail.com).': [
    'The e-mail address is not valid (e.g. name@gmail.com).',
    'Неверный формат e-mail (например: name@gmail.com).',
  ],
  'Mobil nömrə düzgün formatda deyil (məs: +994 50 123 45 67).': [
    'The mobile number is not valid (e.g. +994 50 123 45 67).',
    'Неверный формат номера (например: +994 50 123 45 67).',
  ],
  'Telefon nömrəsi tələb olunur.': ['Phone number is required.', 'Требуется номер телефона.'],
  'Telefon nömrəsini düzgün daxil edin.': [
    'Please enter a valid phone number.',
    'Введите корректный номер телефона.',
  ],
  'Zəhmət olmasa e-poçt ünvanınızı daxil edin.': [
    'Please enter your e-mail address.',
    'Пожалуйста, введите ваш e-mail.',
  ],
  'Doğum tarixi tələb olunur.': ['Date of birth is required.', 'Требуется дата рождения.'],
  'Doğum tarixi düzgün deyil.': ['The date of birth is not valid.', 'Неверная дата рождения.'],
  'Doğum tarixi gələcək tarix ola bilməz.': [
    'The date of birth cannot be in the future.',
    'Дата рождения не может быть в будущем.',
  ],
  'Doğum tarixi gələcəkdə ola bilməz.': [
    'The date of birth cannot be in the future.',
    'Дата рождения не может быть в будущем.',
  ],
  'Cari şifrə yanlışdır.': ['The current password is incorrect.', 'Текущий пароль неверен.'],
  'Yeni şifrə cari şifrədən fərqli olmalıdır.': [
    'The new password must differ from the current one.',
    'Новый пароль должен отличаться от текущего.',
  ],
  'Yeni şifrə və təkrarı eyni deyil.': [
    'The new password and its confirmation do not match.',
    'Новый пароль и подтверждение не совпадают.',
  ],
  'Yeni şifrə ən azı 6 simvoldan ibarət olmalıdır.': [
    'The new password must be at least 6 characters.',
    'Новый пароль должен содержать не менее 6 символов.',
  ],
  'Şifrə ən azı 6 simvol olmalıdır.': [
    'The password must be at least 6 characters.',
    'Пароль должен содержать не менее 6 символов.',
  ],

  // Şəxsiyyət və şəkillər
  'Şəxsiyyət vəsiqəsinin təsdiqi tələb olunur.': [
    'Identity card confirmation is required.',
    'Требуется подтверждение удостоверения личности.',
  ],
  'Şəxsiyyət vəsiqəsi və ya sənəd ilə foto təsdiqi tələb olunur.': [
    'A photo with your ID card or document is required.',
    'Требуется фото с удостоверением личности или документом.',
  ],
  'Şəkil tələb olunur.': ['A photo is required.', 'Требуется фотография.'],
  'Şəkil formatı düzgün deyil (base64 tələb olunur).': [
    'The image format is invalid.',
    'Неверный формат изображения.',
  ],
  'Şəkil base64 məlumatı oxuna bilmədi.': ['The image could not be read.', 'Не удалось прочитать изображение.'],
  'Yüklənən şəkil boşdur.': ['The uploaded image is empty.', 'Загруженное изображение пустое.'],
  'Yüklənən şəkil 2 MB limitini aşır (maksimum 2 MB).': [
    'The uploaded image exceeds the 2 MB limit.',
    'Загруженное изображение превышает лимит 2 МБ.',
  ],
  'Yalnız JPEG, PNG və ya WebP formatlı şəkillər qəbul olunur.': [
    'Only JPEG, PNG or WebP images are accepted.',
    'Принимаются только изображения JPEG, PNG или WebP.',
  ],

  // Bilet alışı və seanslar
  'Bu seans hazırda bloklanıb.': ['This session is currently blocked.', 'Этот сеанс сейчас заблокирован.'],
  'Bu seans üçün boş bilet yeri qalmayıb.': [
    'There are no free places left for this session.',
    'На этот сеанс не осталось свободных мест.',
  ],
  'Hazırda aktiv və ya uyğun açıq sessiya tapılmadı.': [
    'No active or suitable open session was found.',
    'Активный или подходящий открытый сеанс не найден.',
  ],
  'Bilet müddəti yalnız 30 və ya 60 dəqiqə ola bilər.': [
    'The ticket duration can only be 30 or 60 minutes.',
    'Длительность билета может быть только 30 или 60 минут.',
  ],
  'İştirakçının yaşı 4 ilə 120 arasında olmalıdır.': [
    'The participant must be between 4 and 120 years old.',
    'Возраст участника должен быть от 4 до 120 лет.',
  ],
  'İştirakçı sayı 1–1000 aralığında olmalıdır.': [
    'The number of participants must be between 1 and 1000.',
    'Количество участников должно быть от 1 до 1000.',
  ],
  'Tarix, başlama vaxtı, müddət və iştirakçı sayı tələb olunur.': [
    'Date, start time, duration and number of participants are required.',
    'Требуются дата, время начала, длительность и количество участников.',
  ],
  'Başqa istifadəçi adına rezervasiya yaratmaq olmaz.': [
    'You cannot create a reservation for another user.',
    'Нельзя создать бронь от имени другого пользователя.',
  ],
  'Bilet kodunun formatı düzgün deyil.': ['The ticket code format is invalid.', 'Неверный формат кода билета.'],
  'Bu bilet kodu artıq istifadə olunub. Zəhmət olmasa yenidən cəhd edin.': [
    'This ticket code has already been used. Please try again.',
    'Этот код билета уже использован. Повторите попытку.',
  ],
  'Konki ölçüsü düzgün deyil.': ['The skate size is invalid.', 'Неверный размер коньков.'],
  'Rezervasiyada konki ölçüsü göstərilməyib.': [
    'No skate size is set on the reservation.',
    'В брони не указан размер коньков.',
  ],
  'Rezervasiyanın sessiyası tapılmadı.': ['The reservation session was not found.', 'Сеанс брони не найден.'],
  'Bu rezervasiya sizə aid deyil.': ['This reservation does not belong to you.', 'Эта бронь вам не принадлежит.'],
  'PUSH30 qeydiyyat telefon nömrəsini düzgün daxil edin.': [
    'Please enter the phone number registered with PUSH30.',
    'Введите номер телефона, зарегистрированный в PUSH30.',
  ],
  'Qazi endirimi üçün ad və soyad tələb olunur.': [
    'Name and surname are required for the veteran discount.',
    'Для скидки ветерана требуются имя и фамилия.',
  ],

  // Ödəniş
  'Ödəniş məbləği düzgün deyil.': ['The payment amount is invalid.', 'Неверная сумма оплаты.'],
  'Ödəniş məbləği 0-dan böyük olmalıdır.': [
    'The payment amount must be greater than 0.',
    'Сумма оплаты должна быть больше 0.',
  ],
  'Ödəniş statusu tələb olunur.': ['Payment status is required.', 'Требуется статус оплаты.'],
  'Bu ödəniş artıq emal olunub.': ['This payment has already been processed.', 'Этот платёж уже обработан.'],
  'Bu ödəniş sizə aid deyil.': ['This payment does not belong to you.', 'Этот платёж вам не принадлежит.'],

  // Biletlərim: konki və geri qaytarma
  'Bilet kodu tələb olunur.': ['Ticket code is required.', 'Требуется код билета.'],
  'Bilet tapılmadı.': ['Ticket not found.', 'Билет не найден.'],
  'Bu bilet sizə aid deyil.': ['This ticket does not belong to you.', 'Этот билет вам не принадлежит.'],
  'Bu bilet sizin hesabınıza aid deyil.': [
    'This ticket does not belong to your account.',
    'Этот билет не принадлежит вашему аккаунту.',
  ],
  'Bu bilet artıq istifadə edilib.': ['This ticket has already been used.', 'Этот билет уже использован.'],
  'Bu bilet artıq ləğv edilib.': ['This ticket has already been cancelled.', 'Этот билет уже аннулирован.'],
  'Bu bilet üçün konki rezervasiyası tapılmadı.': [
    'No skate reservation was found for this ticket.',
    'Для этого билета бронь коньков не найдена.',
  ],
  'Konki rezervasiyası artıq aktivdir.': [
    'The skate reservation is already active.',
    'Бронь коньков уже активна.',
  ],
  'Konki artıq müştəriyə təhvil verilib.': [
    'The skates have already been handed to the customer.',
    'Коньки уже выданы клиенту.',
  ],
  'Konki artıq təhvil verilib.': ['The skates have already been handed out.', 'Коньки уже выданы.'],
  'Bilet kassir tərəfindən hələ təsdiqlənməyib. Konki təhvil verilə bilməz.': [
    'The ticket has not been approved by the cashier yet. Skates cannot be handed out.',
    'Билет ещё не подтверждён кассиром. Коньки выдать нельзя.',
  ],
  'Bilet turniketdə təsdiqlənməyib. Giriş qeydə alınmadan konki təhvil verilə bilməz.': [
    'The ticket has not been checked at the turnstile. Skates cannot be returned before entry is recorded.',
    'Билет не подтверждён на турникете. Без регистрации входа коньки сдать нельзя.',
  ],
  'Ləğv edilmiş və ya ödənişi tamamlanmamış bilet üzrə konki təhvil verilə bilməz.': [
    'Skates cannot be returned for a cancelled or unpaid ticket.',
    'Нельзя сдать коньки по аннулированному или неоплаченному билету.',
  ],
  'Bu bilet üzrə konkilər artıq anbara təhvil verilib.': [
    'The skates for this ticket have already been returned.',
    'Коньки по этому билету уже сданы на склад.',
  ],
  'Bu bilet üzrə stokdan çıxılmış aktiv konki yoxdur.': [
    'There are no skates taken from stock for this ticket.',
    'По этому билету нет выданных со склада коньков.',
  ],
  'Bu bilet üçün tamamlanmış ödəniş tapılmadı.': [
    'No completed payment was found for this ticket.',
    'Для этого билета не найдена завершённая оплата.',
  ],
  'Bu biletin ödənişi artıq geri qaytarılıb.': [
    'The payment for this ticket has already been refunded.',
    'Оплата за этот билет уже возвращена.',
  ],
  'Yalnız ödənişi tamamlanmış bilet geri qaytarıla bilər.': [
    'Only a paid ticket can be refunded.',
    'Вернуть можно только оплаченный билет.',
  ],
  'Ödənişi tamamlanmamış bilet geri qaytarıla bilməz.': [
    'An unpaid ticket cannot be refunded.',
    'Неоплаченный билет вернуть нельзя.',
  ],

  // Promo kod
  'Promo kodu daxil edin.': ['Please enter a promo code.', 'Введите промокод.'],
  'Bu promo kod artıq mövcuddur.': ['This promo code already exists.', 'Этот промокод уже существует.'],
  'Faiz 0-dan böyük və 100-dən çox olmayan olmalıdır.': [
    'The percentage must be greater than 0 and not more than 100.',
    'Процент должен быть больше 0 и не больше 100.',
  ],
  'Sabit endirim məbləği 0-dan böyük olmalıdır.': [
    'The fixed discount must be greater than 0.',
    'Фиксированная скидка должна быть больше 0.',
  ],
  'Ümumi istifadə limiti 1-dən az ola bilməz.': [
    'The total usage limit cannot be less than 1.',
    'Общий лимит не может быть меньше 1.',
  ],
  'Bir istifadəçi üçün limit 1-dən az ola bilməz.': [
    'The per-user limit cannot be less than 1.',
    'Лимит на пользователя не может быть меньше 1.',
  ],
  'Başlama tarixi bitmə tarixindən sonra ola bilməz.': [
    'The start date cannot be after the end date.',
    'Дата начала не может быть позже даты окончания.',
  ],
  'Bitmə tarixi keçmişdə ola bilməz.': ['The end date cannot be in the past.', 'Дата окончания не может быть в прошлом.'],
  'Promo kod yaradıla bilmədi, yenidən cəhd edin.': [
    'The promo code could not be created, please try again.',
    'Не удалось создать промокод, повторите попытку.',
  ],

  // Rəy
  'Geri dönüş məlumatları boş ola bilməz.': ['Feedback cannot be empty.', 'Отзыв не может быть пустым.'],
  'Zəhmət olmasa rəy və ya təklifinizi ən azı 5 simvol ilə qeyd edin.': [
    'Please write your feedback or suggestion with at least 5 characters.',
    'Пожалуйста, напишите отзыв или предложение не короче 5 символов.',
  ],
  'Mətn həddindən artıq uzundur (maksimum 2000 simvol).': [
    'The text is too long (maximum 2000 characters).',
    'Текст слишком длинный (максимум 2000 символов).',
  ],
  'Cavab mətni boş ola bilməz.': ['The reply cannot be empty.', 'Ответ не может быть пустым.'],
}
