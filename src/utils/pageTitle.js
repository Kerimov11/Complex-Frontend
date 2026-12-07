// Hər marşrut üçün brauzer tabında və axtarış nəticələrində görünən başlıq.
const SITE = 'HƏİKK Buz Arenası'

const TITLES = {
  '/': `Heydər Əliyev İdman və Konsert Kompleksi (HƏİKK) | Buz Arenası`,
  '/qiymetler': `Qiymətlər və endirimlər | ${SITE}`,
  '/bilet': `Onlayn bilet al | ${SITE}`,
  '/canli': `Canlı yayım | ${SITE}`,
  '/biletlerim': `Biletlərim | ${SITE}`,
  '/hesabim': `Hesabım | ${SITE}`,
  '/haqqimizda': `Haqqımızda | ${SITE}`,
  '/fealiyyetler': `Fəaliyyətlər | ${SITE}`,
  '/elaqe': `Əlaqə | ${SITE}`,
  '/qaydalar': `Qaydalar və istifadə şərtləri | ${SITE}`,
}

export function pageTitleFor(pathname) {
  if (TITLES[pathname]) return TITLES[pathname]
  if (pathname.startsWith('/admin') || pathname.startsWith('/volunteer')) {
    return `İdarəetmə paneli | ${SITE}`
  }
  return TITLES['/']
}
