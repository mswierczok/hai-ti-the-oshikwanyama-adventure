export const modes = {
  quick:{name:'Quick', total:15, minutes:[5,5,5]},
  standard:{name:'Standard', total:30, minutes:[10,10,10]},
  full:{name:'Full', total:75, minutes:[20,30,15,10]},
};
export const dailyQuests = [
  {id:'study', title:'Study the current chapter', icon:'book', kind:'study'},
  {id:'words', title:'Learn five new words', icon:'cards', kind:'words'},
  {id:'speak', title:'Speak with Visto', icon:'chat', kind:'speak'},
];
export const conversationTopics = [
  'Talk about this morning. Ask a question and respond to one in return.',
  'Choose three objects in your home and describe them to each other.',
  'Act out a visit to a local shop with no written dialogue.',
  'Describe where you went recently and where you plan to go next.',
  'Tell each other about a favorite meal or a favorite memory.',
];

export function immersionQuest(state,today,media) {
  const sources=media.filter(item=>!item.religious);
  const localDay=new Date(today+'T12:00:00');
  const ordinal=Math.floor(Date.UTC(localDay.getFullYear(),localDay.getMonth(),localDay.getDate())/86400000);
  const pick = group => group[Math.floor(ordinal/8)%group.length];
  const story=pick(sources.filter(item=>item.readingLevel===1));
  const shorts=sources.filter(item=>item.category==='Cartoons'&&item.duration<=360);
  const cartoon=pick(shorts);
  const film=pick(sources.filter(item=>item.category==='Films'));
  const episode=pick(sources.filter(item=>item.category==='Series'&&item.episodeVerified&&item.playback!=='sign-in'));
  const recent=shorts.find(item=>{
    const stamp=state.ledger['media:'+item.id]?.date;
    return stamp && Date.parse(today)-Date.parse(stamp)===86400000;
  });
  const calendar=[
    [story,'Read a short story','book','Look at the illustrations, read the story, and say one sentence aloud.',true],
    [cartoon,'Watch a short cartoon','chat','Find the matching title on NamToons and watch it once for the action and context.',true],
    [story,'Recognise three familiar words','cards','Read again and note any three familiar words. Try predicting their meanings from the illustrations.'],
    [film,'Watch part of a film','star','Spend 10–15 minutes on the film. Use Film sessions to save the playback position.'],
    [episode,'Complete a series episode','flag','Watch the episode and sum up one scene in your own words.',true],
    [story,'Save five expressions','scroll','Find five useful expressions in the story and save them in your notebook. Ask your partner about unfamiliar meanings.'],
    [story,'Ask Visto to explain a scene','chat','Read or watch with your real-life partner. Ask her to explain a scene and try retelling it yourself.'],
    [recent??story,recent?'Repeat yesterday’s cartoon':'Retell a short story','chat','Go back through the story. Pause after one scene and describe what happened.'],
  ];
  let [item,title,icon,instructions,logCompletion]=calendar[ordinal%calendar.length];
  const lessons=Object.keys(state.ledger).filter(key=>key.startsWith('lesson:')).length;
  if (!item || (lessons<3 && [3,4].includes(ordinal%calendar.length))) {
    [item,title,icon,instructions,logCompletion]=calendar[0];
  }
  return {id:'immersion',kind:'immersion',mediaId:item.id,title,icon,instructions,logCompletion};
}
