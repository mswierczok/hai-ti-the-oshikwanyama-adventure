import { vocabulary } from '../vocabulary/index.js';

export function exerciseSet(mission) {
  const words = vocabulary.filter(card => card.mission === mission.id);
  const [first, second, third, fourth] = words;
  const source = `Hai ti! · p. ${first.page}`;
  return [
    {type:'choice', prompt:`What does “${first.term}” mean?`, answer:first.gloss, options:[second.gloss,first.gloss,third.gloss], source},
    {type:'translate', prompt:`Write “${second.gloss}” in Oshikwanyama.`, answer:second.term,source},
    {type:'match', prompt:'Match the Oshikwanyama words with their meanings.', pairs:[first,third,fourth],source},
    ...(mission.sentence ? [{
      type:'build', prompt:'Put the words from this chapter in order.',
      answer:mission.sentence, hint:mission.note, source:`Hai ti! · pp. ${mission.first}–${mission.last}`,
    }] : []),
    {type:'blank', prompt:`Complete the Oshikwanyama entry for “${third.gloss}”.`,
      stem:third.term.slice(0, Math.max(1, Math.floor(third.term.length / 2)))+'…',answer:third.term,source},
  ].map((exercise,i) => ({...exercise,id:`m-${mission.id}-${i}`}));
}

export function quickQuiz(words) {
  return words.slice(0,5).map((w,i) => ({
    id:w.id, type:'choice', prompt:`What does “${w.term}” mean?`,
    answer:w.gloss, source:`Hai ti! · p. ${w.page}`,
    options:[w.gloss,words[(i+2)%words.length].gloss,words[(i+3)%words.length].gloss]
      .sort((a,b) => a.localeCompare(b)),
  }));
}
