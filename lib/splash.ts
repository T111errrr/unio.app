/** Layar pemuatan (splash) saat aplikasi dibuka. Tampil sekali per sesi browser/aplikasi. */
export const SPLASH_KEY = "unio-splash";
/** Lama minimum splash tampil (ms) pada pembukaan pertama sesi. */
export const SPLASH_MIN_MS = 1100;

/**
 * Jalan sebelum halaman digambar (seperti skrip tema):
 * - `?ulang=1` mengulang dari awal: menghapus status onboarding + penanda splash (berguna untuk menguji Intro lagi).
 * - bila splash sudah tampil di sesi ini, sembunyikan langsung lewat atribut `data-splash="off"` (tanpa kedip).
 */
export const SPLASH_INIT_SCRIPT = `(function(){try{if(location.search.indexOf("ulang=1")>-1){localStorage.removeItem("unio-onboarding");localStorage.removeItem("unio-notifications");sessionStorage.removeItem("${SPLASH_KEY}")}if(sessionStorage.getItem("${SPLASH_KEY}"))document.documentElement.setAttribute("data-splash","off")}catch(e){}})();`;
