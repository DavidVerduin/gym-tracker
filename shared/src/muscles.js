/** Los 17 músculos del catálogo, con el nombre que se enseña. @type {Record<string, string>} */
export const MUSCLES = {
  chest: 'Pecho', shoulders: 'Hombros', triceps: 'Tríceps', lats: 'Dorsales', 'middle-back': 'Espalda media', traps: 'Trapecios', biceps: 'Bíceps', forearms: 'Antebrazos', neck: 'Cuello',
  quadriceps: 'Cuádriceps', hamstrings: 'Isquiotibiales', glutes: 'Glúteos', calves: 'Gemelos', adductors: 'Aductores', abductors: 'Abductores', abdominals: 'Abdominales', 'lower-back': 'Lumbares',
};
/** Los que se tienen en cuenta si no se dice otra cosa, por importancia. Los demás se trabajan de paso con estos. */
export const MAIN = ['chest', 'lats', 'quadriceps', 'shoulders', 'hamstrings', 'middle-back', 'glutes', 'triceps', 'biceps', 'abdominals', 'calves'];
/** Se guardan como texto separado por comas: así dos listas iguales son el mismo valor. @param {string | null | undefined} t */
export const muscleList = (t) => (t ? t.split(',') : []);
/** Los que vigila el aviso, por importancia: los elegidos o, si nunca se ha elegido, los principales. @param {string | null | undefined} t */
export const watched = (t) => (t === undefined || t === null ? MAIN : [...new Set([...MAIN, ...Object.keys(MUSCLES)])].filter((m) => muscleList(t).includes(m)));
/** @param {unknown} v */
export const isMuscleList = (v) => typeof v === 'string' && (v === '' || (v.split(',').every((m) => Object.hasOwn(MUSCLES, m)) && new Set(v.split(',')).size === v.split(',').length));
