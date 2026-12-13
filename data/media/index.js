import { tracks } from './music.js';
import { additions, collections } from './additions.js';
import { stories } from './stories.js';

export const varieties = ['Confirmed Oshikwanyama','Oshindonga','Other Oshiwambo variety','Variety not verified'];
export const levels = ['Beginner','Intermediate','Advanced'];
export const locations = [
  {category:'Cartoons', name:'Cartoon Hut', icon:'chat', line:'Let the characters and their actions give you clues. Come back for a second watch once the story feels familiar.'},
  {category:'Films', name:'Cinema', icon:'star', line:'Bring a long film here in small pieces. Note where you stop so you can pick up the story next time.'},
  {category:'Series', name:'Series Corner', icon:'flag', line:'Follow the same characters across episodes. Notice the expressions that come back.'},
  {category:'Stories', name:'Storytelling Tree', icon:'book', line:'Start with the pictures, then read the Oshikwanyama aloud with your real-life partner.'},
  {category:'Music', name:'Music Village', icon:'music', line:'Listen for familiar words and rhythms. Some tracks come from varieties you may hear outside the village.'},
];
export const xpType = {Music:'song',Cartoons:'cartoon',Films:'film',Series:'episode',Stories:'story'};
const rewards = {Music:10,Cartoons:20,Films:50,Series:25,Stories:20};
const verifiedOn = '2026-12-13';

const music = tracks.map(({url,preview,...track})=>({
  ...track,category:'Music',directUrl:url,sourceUrl:url,preview,playback:'external',
  audio:preview?'Preview available':'Unknown',
}));

const illustrated = stories.map(story=>({
  ...story,category:'Stories',creator:story.author,sourceUrl:story.directUrl,playback:'reading',
  kind:'Illustrated story',language:'Oshiwambo',variety:'Confirmed Oshikwanyama',
  verification:'Storybooks Namibia language label',subtitles:'Not applicable',
  difficulty:levels[story.readingLevel<=2?0:story.readingLevel===3?1:2],
  difficultyStatus:'Publisher reading level with suggested app grouping',
}));

function entry(item) {
  return {
    kind:item.category,seriesId:null,episode:null,episodeVerified:false,duration:null,durationStatus:'Unknown',
    language:'Unknown',variety:'Variety not verified',verification:'Unverified',
    subtitles:'Unknown',audio:'Unknown',difficulty:'Unknown',difficultyStatus:'Unknown',
    thumbnail:null,directUrl:null,fallbackUrl:null,sourceUrl:null,preview:null,
    religious:false,completionStatus:'Not started',watchCount:0,
    ...item, xp:item.playback==='sample'?null:rewards[item.category],lastVerified:verifiedOn,
  };
}
export const media = [...music,...illustrated,...additions].map(entry);
export const byMediaId = new Map(media.map(item=>[item.id,item]));
export { collections };
