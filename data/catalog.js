/*
 * Catalog of books. Lesson files live at:
 *   data/<kind>/<book id>/lesson-NN.js
 * `available` is the number of lessons that exist (lessons 1..available);
 * `total` is the number of lessons in the book (the rest show as "soon").
 */
window.NIHONGO_CATALOG = {
  vocab: [
    { id: "irodori-1", name: "Irodori 1", jp: "いろどり1", sub: "入門 · Starter",       label: "第{n}課",    color: "#33506A", badge: "1", total: 18, available: 18 },
    { id: "irodori-2", name: "Irodori 2", jp: "いろどり2", sub: "初級1 · Elementary 1", label: "第{n}課",    color: "#A2403B", badge: "2", total: 18, available: 18 },
    { id: "irodori-3", name: "Irodori 3", jp: "いろどり3", sub: "初級2 · Elementary 2", label: "第{n}課",    color: "#B4893F", badge: "3", total: 18, available: 18 },
    { id: "minna-1",   name: "Minna no Nihongo 1", jp: "みんなの日本語 I", sub: "みんなの日本語 I", label: "Lesson {n}", color: "#6B7F4F", badge: "M", total: 25, available: 25 },
    { id: "verbs",     name: "Verbs", jp: "動詞", sub: "動詞 · 167 verbs", label: "Lesson {n}", color: "#5B4A8A", badge: "V", total: 1, available: 1 }
  ],
  grammar: [
    { id: "irodori-1", name: "Irodori 1", jp: "いろどり1", sub: "入門 · Sentence patterns",  label: "第{n}課", color: "#D1477A", badge: "1", total: 18, available: 0 },
    { id: "irodori-2", name: "Irodori 2", jp: "いろどり2", sub: "初級1 · Sentence patterns", label: "第{n}課", color: "#C97A2B", badge: "2", total: 18, available: 0 },
    { id: "irodori-3", name: "Irodori 3", jp: "いろどり3", sub: "初級2 · Sentence patterns", label: "第{n}課", color: "#B59B1D", badge: "3", total: 18, available: 18 }
  ]
};
