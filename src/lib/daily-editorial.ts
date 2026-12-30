// Short editorial notes that rotate each day on story pages.
// Each note fits any guide in its category. No new facts are added; the note
// only gives the reader a fresh way to look at the guide.

import { dayIndex } from '@/lib/daily';

const generalNotes = [
  'Some traditions are best understood slowly. Read this guide once for the story, then again for the details that stayed with you.',
  'Look for the people behind the practice. Every craft and custom here lives because someone chose to carry it forward.',
  'Notice how place shapes practice. The same art form can change with the soil, the season and the community around it.',
  'A living tradition is never finished. Ask yourself what this practice looks like today, and who is shaping its next chapter.',
];

export const editorialNotes: Record<string, string[]> = {
  'PERFORMING ARTS': [
    'A performance is more than a sequence of movements. Watch for the small choices that turn training into expression.',
    'Every stage carries a history. Notice how costume, music and gesture work together to tell a story without words.',
    'The body remembers what books cannot hold. This guide invites you to read the art form through the people who practise it.',
    'Tradition travels. Ask how this form changes when it moves from its home village or temple to a new stage.',
  ],
  MUSIC: [
    'Listen for the space between the notes. In Indian music, silence is often part of the sentence.',
    'A raga is a mood, a grammar and a memory at once. Notice how the guide links sound to place and feeling.',
    'Every concert is a conversation between teacher, student and listener. This guide follows that line of learning.',
    'Music here is not only heard. It marks seasons, rituals and gatherings, and it keeps a community in time.',
  ],
  'HANDLOOM & TEXTILES': [
    'Cloth is a record of time. A single weave can hold the season, the hand of the weaver and the taste of a family.',
    'Patterns are never only decoration. Look for the meanings that travel with motifs across generations.',
    'Behind every saree or shawl is a chain of hands. This guide helps you see the labour and knowledge inside the loom.',
    'Ask who wears this cloth today. The answer often shows how a craft stays alive in a changing market.',
  ],
  CRAFT: [
    'Craft is knowledge held in the hand. Notice how the guide describes skill that is learned by watching and doing.',
    'A material shapes the maker. Clay, wood, metal and thread each ask for their own patience and rhythm.',
    'Objects carry memory. Look for the small marks that show this was made by a person, not a machine.',
    'The work of a craft is also the life of a community. Follow the thread from the workshop to the world outside.',
  ],
  ARCHITECTURE: [
    'A building is a way of seeing the world. Notice how this structure answers its landscape, climate and beliefs.',
    'Look at how space is arranged. Doors, courtyards and towers often tell you what a community values.',
    'Buildings age, but they do not stop speaking. This guide asks what these places mean to the people around them now.',
    'Design is never neutral. Every carved surface and shadowed corridor carries a decision made long ago.',
  ],
  'FOOD & CUISINE': [
    'Food is memory served on a plate. Notice how this dish connects households, seasons and celebrations.',
    'A recipe is also a history lesson. Look for the ingredients that show trade, climate and migration at work.',
    'The everyday meal can be the deepest archive. This guide looks at the ordinary dishes that hold a place together.',
    'Ask who cooks this food and for whom. The answer shows how a cuisine changes while staying itself.',
  ],
  FOOD: [
    'Food is memory served on a plate. Notice how this dish connects households, seasons and celebrations.',
    'A recipe is also a history lesson. Look for the ingredients that show trade, climate and migration at work.',
    'The everyday meal can be the deepest archive. This guide looks at the ordinary dishes that hold a place together.',
    'Ask who cooks this food and for whom. The answer shows how a cuisine changes while staying itself.',
  ],
  LITERATURE: [
    'A text outlives its moment. Notice how this writing still speaks to readers far from its first audience.',
    'Stories travel by voice before they reach paper. This guide follows the routes of memory and language.',
    'Look for the local in the literary. Dialect, landscape and custom give a page its particular music.',
    'Reading is a kind of meeting. Ask what this work asks of you, and what you bring to it.',
  ],
  LANGUAGES: [
    'A language is a living map of a community. Notice how words carry place, memory and belonging.',
    'Every language holds a different way of seeing. This guide reminds us what is lost when a voice goes quiet.',
    'Speech changes with use. Look for how young speakers are shaping old languages in new settings.',
    'To listen is also to preserve. This guide invites you to see language as a shared inheritance, not a museum piece.',
  ],
  FESTIVALS: [
    'A festival is a calendar made visible. Notice how this celebration marks time, season and community.',
    'Ritual and play sit close together. Look for the joy and the meaning woven into the same event.',
    'Festivals change as towns and families change. Ask what this celebration keeps, and what it makes new.',
    'The streets become a stage. This guide looks at how public space turns into shared memory during a festival.',
  ],
  'LIVING HERITAGE': [
    'Heritage is not only what remains. It is what people choose to keep practising every day.',
    'A tradition stays alive when it is used. Look for how this practice fits into work, worship and family life.',
    'Memory lives in places and people. This guide follows both to show how a legacy is carried forward.',
    'Ask who keeps this heritage going. The answer is often a small group with a large responsibility.',
  ],
  MUSEUMS: [
    'A museum is a conversation between objects and visitors. This guide asks you to look beyond the label.',
    'Collections are built by choices. Notice what a museum chooses to show, and what that tells you about its time.',
    'An object on display has travelled far. Follow its path from maker to collector to gallery.',
    'The best museum visit is a slow one. Let this guide help you find the one detail you would have walked past.',
  ],
  'CONTEMPORARY CULTURE': [
    'Contemporary practice is in motion. Notice how this work responds to the past while speaking to the present.',
    'New work often begins with an old question. This guide looks at how artists today reshape familiar forms.',
    'Culture is made every day. Ask how this example shows tradition changing in the hands of living makers.',
    'Look for the link between the local and the global. Contemporary Indian culture lives at that crossing.',
  ],
};

export function dailyEditorialNote(category: string, day: number = dayIndex()): string {
  const notes = editorialNotes[category] || generalNotes;
  return notes[((day % notes.length) + notes.length) % notes.length];
}
