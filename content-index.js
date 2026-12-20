/* 把三个年级的单元组合起来；Free talk 作为所有年级共用的热身话题。 */

const G4_UNITS = G4_RAW.slice(0, 6).map((u) => ({ ...u, id: "g4-" + u.id }));
const FREE_TALK = { ...G4_RAW[6], id: "free-talk", free: true };

const GRADE_BOOKS = [
  { id: "g4", label: "四年级", book: "四年级上册", short: "四上", units: G4_UNITS },
  { id: "g5", label: "五年级", book: "五年级上册", short: "五上", units: G5_UNITS },
  { id: "g6", label: "六年级", book: "六年级上册", short: "六上", units: G6_UNITS }
];

window.GRADE_BOOKS = GRADE_BOOKS;
window.FREE_TALK = FREE_TALK;
