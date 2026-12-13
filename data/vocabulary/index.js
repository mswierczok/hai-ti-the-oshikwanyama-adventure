// The English glosses and Oshikwanyama entries below are from the cited pages.
const entries = [
  [8, ['Wa lele po?','Good morning'],['Nawa','Good'],['Ongula','Morning'],['Onguloshi','Evening'],['Oufiku','Night'],['Ehee','Yes'],['Ahowe','No'],['Enda po nawa','Go well'],['Kala po nawa','Stay well'],['Wa uhala po?','Good afternoon'],['Wa tokelwa po?','Good evening']],
  [12,['Omeva','Water'],['Okakopi','Cup'],['Okukofa','To sleep'],['Okulya','To eat'],['Oshiyaxa','Basin'],['Obiila','Beer'],['Okalexita','Candle'],['Kandi shi shii',"I don't know"]],
  [16,['Edina loye olye?','What is your name?'],['Oshi li ngaipi?','How is it going?'],['Oshi li nawa.','It is going well.'],['Owa dja peni?','Where are you from?'],['Oshi liwete nale, kaume.','See you later, friend.'],['Ou na eedula ngapi?','How old are you?']],
  [20,['Oshifima','Traditional porridge'],['Ombelela','Meat'],['Oufila','Flour'],['Omahangu','Millet'],['Omboloto','Bread'],['Omaadi','Oil'],['Osuuka','Sugar'],['Omongwa','Salt']],
  [26,['Tate','My father'],['Meme','My mother'],['Omumwamememati','My brother'],['Omumwamemekadona','My sister'],['Omumwameme','My sibling'],['Tatekulu','Grandfather'],['Oshiveli','First-born'],['Onghelo','Last-born']],
  [32,['Oimaliwa','Money'],['Oshendja','Change'],['Okasilepa','Receipt'],['Ondilo','Expensive'],['Ombilixa','Cheap'],['Ofitola','Store'],['Ingapi?','How much?'],['Opuwo!','Enough!']],
  [38,['Apa','Here'],['Kokule','Far'],['Kolumosho','To the left'],['Kolulyo','To the right'],['Ombesa','Bus'],['Omalobota','Stop light'],['Ondjila','Path'],['Londa','Get in']],
  [42,['Omutwe','Head'],['Omesho','Eyes'],['Eyulu','Nose'],['Okanya','Mouth'],['Omiti','Medicine'],['Okapangelo','Clinic'],['Oshipangelo','Hospital'],['Omukolo','Cough']],
  [54,['Omaandaxa','Monday'],['Etivali','Tuesday'],['Etitatu','Wednesday'],['Etine','Thursday'],['Efiku','Day'],['Oshivike','Week'],['Omwedi','Month'],['Efimbo','Time']],
  [60,['Oikutu','Clothes'],['Ohema','Shirt'],['Okambidja','T-shirt'],['Oufulukweva','Skirt'],['Eetapa','Flip-flops'],['Embale','Hat'],['Omuya','Belt'],['Ovili','Watch']],
  [66,['Eumbo','House'],['Onduda yokunangala','Bedroom'],['Epata','Kitchen (outside)'],['Oshikunino','Garden'],['Omundilo','Fire'],['Omulonga','River'],['Oshana','Seasonal (water) pan'],['Ongobe','Cow']],
  // Chapter 12 revisits these Oshikwanyama words from the Chapter 11 table.
  [66,['Ongobe','Cow'],['Oshikombo','Goat'],['Oxuxwa','Chicken'],['Ombwa','Dog'],['Ondoongi','Donkey'],['Okambishi','Cat']],
];

export const vocabulary = entries.flatMap(([page,...pairs], mission) =>
  pairs.map(([term, gloss], i) => ({id:`v-${mission}-${i}`,mission,term,gloss,page})));
