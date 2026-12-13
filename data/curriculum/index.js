export const book = './data/curriculum/hai-ti.pdf';

export const worlds = [
  {name:'The Beginning', months:'Months 1–2', place:'The Savanna Homestead', focus:'Greetings, pronunciation, first sentences, food and drink',
    boss:'Greet Visto for the time of day, introduce yourself, and ask politely for a drink.'},
  {name:'Finding Your Voice', months:'Months 3–4', place:'The Northern Village', focus:'Common verbs, commands, negation and simple conversations',
    boss:'Ask Visto to help you prepare food. Give directions for two steps and say something you do or do not usually do.'},
  {name:'Everyday Life', months:'Months 5–6', place:'The Market Crossing', focus:'Family, shopping, numbers, possessives and noun classes',
    boss:'Role-play a market visit. Ask about prices, buy two items, and tell the seller who in your family they are for.'},
  {name:'Into the Wild', months:'Months 7–9', place:'The Waterhole Trail', focus:'Directions, past and future, time, dates and listening',
    boss:'Ask Visto for directions, explain when you will arrive, and tell her when and where you went yesterday.'},
  {name:'New Horizons', months:'Months 10–12', place:'The Sunset Ridge', focus:'Storytelling, opinions, natural speech and independent conversation',
    boss:'Tell a short true story without reading it. Ask Visto for her opinion and respond to two unprepared questions.'},
];

export const missions = [
  ['Wa lele po?','First Greetings',0,7,10,'Practice a greeting for each time of day. Listen to Visto model the sounds and repeat at a comfortable pace.','Onawa.','See Chapter 1 dialogue E for the response to “Ongaipi?”'],
  ['Onda fya ondjala!','Food & Drink',0,11,12,'Ask for water, a cup, and something to eat. Try the polite request forms.','Onda hala okulya ombelela','Compare your request with the example in Exercise 1.'],
  ['Owa dja peni?','Introducing Yourself',0,13,18,'Greet Visto, exchange names, and ask where each of you is from.','Edina loye olye?','This question appears in Zach and Saima’s conversation.'],
  ['Oshifima oshinyenye','Verbs at the Hearth',1,19,24,'Describe the steps of preparing porridge, then say which foods you habitually eat.','Fulukifa omeva','This instruction appears in the chapter’s porridge recipe.'],
  ['Ovaneumbo vange','Family & Possessives',2,25,30,'Describe your family. Ask Visto a question about her family and listen for a possessive.','Meme wange edina laye oSaima.','This sentence introduces Salom’s mother in the chapter.'],
  ['kOkamba','At the Shop',2,31,36,'Role-play buying two items and asking their prices. Count your change together.','Owa hala shike?','The shopkeeper asks this in the chapter dialogue.'],
  ['Owa uka peni?','Finding Your Way',3,37,40,'Pretend to take a taxi. Give a left turn, a right turn, and say where you’ll get out.','Ohandi di mo apa.','This line tells the driver where the passenger will get out.'],
  ['Oundjolowele','Talking About Health',3,41,52,'Explain how you felt yesterday and how you feel today. Ask Visto one follow-up question.','', ''],
  ['Omafiku nomafimbo','Days & Time',3,53,58,'Arrange a meeting with Visto. Agree on a day and time, then repeat the plan back.','', ''],
  ['Ohema iwa','Clothes & Opinions',4,59,64,'Describe two clothes you own. Practice comparing them and explain which you prefer.','', ''],
  ['mEumbo','Life at Home',4,65,70,'Take a walk around the home, then tell Visto a short story about a daily routine.','', ''],
  ['mOshiwambo!','Across Varieties',4,71,78,'Have a conversation with no script. Ask Visto which expressions she uses and compare them with the chapter.','Nounona?','This is one of the Oshikwanyama lines in the mixed-variety dialogue.'],
].map(([title, label, world, first, last, partner, sentence, note], id) => ({
  id, title, label, world, first, last, partner, sentence, note, pdfPage:first-3,
}));
