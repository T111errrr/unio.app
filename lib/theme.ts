export const THEME_KEY = "unio-theme";
export const MOTION_KEY = "unio-reduce-motion";

export type Theme = "system" | "light" | "dark";

export function parseTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

/**
 * Skrip kecil yang dijalankan sebelum halaman digambar, supaya tema tersimpan langsung dipakai
 * (tanpa kedip terang → gelap). Harus tetap kecil dan tidak boleh melempar galat.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var d=document.documentElement,t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark"||t==="system")d.setAttribute("data-theme",t);if(localStorage.getItem("${MOTION_KEY}")==="1")d.setAttribute("data-reduce-motion","true")}catch(e){}})();`;

export const LOCALE_KEY = "unio-locale";

/**
 * Bahasa pilihan pengguna disimpan di browser. Skrip ini jalan sebelum halaman digambar: bila bahasa
 * tersimpan berbeda dari halaman yang dibuka (mis. buka "/" padahal terakhir memilih Inggris),
 * pengguna langsung dialihkan ke versi bahasanya. Indonesia di "/", Inggris di "/en".
 */
export const LOCALE_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("${LOCALE_KEY}"),l=document.documentElement.lang,p=location.pathname,r=location.search+location.hash;if(s==="en"&&l==="id"){location.replace("/en"+(p==="/"?"":p)+r)}else if(s==="id"&&l==="en"){location.replace((p.slice(3)||"/")+r)}}catch(e){}})();`;

/** Simpan bahasa pilihan pengguna. Bila penyimpanan diblokir, bahasa tetap berganti tapi tidak diingat. */
export function rememberLocale(locale: string) {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    /* diabaikan */
  }
}
