import type { Save } from "./types";

/** The story of the Hollow Archive. A new chapter opens as your lifetime pages grow, and each one points at the next. */
export interface Chapter { id: number; title: string; at: number; gems: number; text: string[]; teaser: string }

export const CHAPTERS: Chapter[] = [
  {
    id: 1, title: "The Keys", at: 0, gems: 3,
    text: [
      "The envelope arrived on the last day of term, addressed in handwriting that looked like it had been written during an earthquake. Inside: a brass key, a train ticket, and a single line. \"The Archive chooses its keeper. It chose you. Come before the lights fail. -O. Vane\"",
      "You had never heard of an O. Vane. You had also never been chosen for anything, so you went.",
      "The Hollow Archive sits at the end of Quill Street, wedged between a shuttered bakery and a wall of ivy that seems to be holding the building up. The key turns on the first try. Inside, three hundred thousand books turn to look at you. Books can't do that. You decide not to think about it yet.",
    ],
    teaser: "Somewhere in the dark, something is already copying out pages. You should start reading.",
  },
  {
    id: 2, title: "Candlelight", at: 300, gems: 3,
    text: [
      "You read aloud, badly, to an empty room. The pages you finish don't stay finished. They lift off the paper like moths and drift toward the ceiling, where a candle you did not light is burning.",
      "Then a voice from behind the desk: \"Careful. It feeds on attention, and you are very loud.\" A girl about your age is sitting on the returns trolley, swinging her boots. She is wearing a lanyard that says WREN - STAFF - DECEASED (PROBATIONARY).",
      "\"I've been keeping the place since 1987,\" she says. \"Your great-aunt hired me. Dying was not in the contract. Do you want the tour or the warning first?\"",
    ],
    teaser: "Wren says the warning is shorter. She will not say what it is until the Archive has paid you back.",
  },
  {
    id: 3, title: "Staff Meeting", at: 3_000, gems: 4,
    text: [
      "The Archive pays in people. You hire your first scribes and a Night Reader who only wakes after midnight, and Wren makes you sit through a staff meeting where no one speaks and everyone takes notes.",
      "\"Rule one,\" Wren says. \"Never let the shelves rearrange themselves while you are standing between them. Rule two: if a book asks your name, lie.\"",
      "You ask what happens if you tell the truth. Wren does not answer. She looks at the east wing, where a door you did not notice before has appeared in the wall. It is very slightly open.",
    ],
    teaser: "The east door is open a little wider each hour. Whatever is behind it knows you are getting stronger.",
  },
  {
    id: 4, title: "Overdue", at: 30_000, gems: 4,
    text: [
      "Someone has been borrowing books without signing them out. Wren finds the evidence first: a trail of wet footprints that begins in the Poetry aisle and ends in the middle of a wall.",
      "You wait up all night with a torch and a hot chocolate that goes cold. Near dawn the wall hums, and a boy in a charcoal coat steps through it as if it were a curtain. He has ink to the elbows and a face like he has not slept since the nineties.",
      "\"Cassian Thorne,\" he says, not even a little embarrassed. \"Society of Closed Books. You have something that belongs to us, and I'm afraid it is the whole building.\"",
    ],
    teaser: "Cassian leaves a card on the desk. It lists a time, a place and the words: \"Hear us out. Then decide who the villain is.\"",
  },
  {
    id: 5, title: "The Society", at: 300_000, gems: 5,
    text: [
      "The Society of Closed Books meets in the back room of a laundromat, which Cassian says is the best place to hide anything magic. Eleven people sit in plastic chairs. They all have ink on their hands, and none of them look like villains. They look tired.",
      "\"The Archive does not just store stories,\" Cassian says. \"It eats them. Every page you read goes into the walls, and the walls are getting hungry. Your great-aunt kept it fed by reading until she faded. We closed the books to starve it. Wren will have told you we're the bad guys.\"",
      "Wren had, in fact, told you exactly that. You are no longer sure she was telling the whole truth.",
    ],
    teaser: "When you get back, the east door is standing wide open, and Wren is standing in front of it.",
  },
  {
    id: 6, title: "Wren's Secret", at: 3_000_000, gems: 5,
    text: [
      "\"I didn't lie,\" Wren says, before you can ask. \"I left a bit out. I am not staff, I am a story. Your great-aunt wrote me in 1987 to keep the Archive company. I have been keeping something else, too.\"",
      "She steps aside. Behind the door is a reading room made entirely of unfinished sentences. At the centre, on a lectern, lies a book with no cover and no title. Its first page is blank. Its last page has your name on it.",
      "\"The Last Page,\" Wren says quietly. \"Whoever finishes it decides what the Archive becomes. Your aunt could not do it. I do not think I can either. I think you can.\"",
    ],
    teaser: "The blank page stirs as you read. Something is writing back.",
  },
  {
    id: 7, title: "Marginalia", at: 30_000_000, gems: 6,
    text: [
      "The Last Page answers in the margins. Small, neat, slanted handwriting appears overnight beside the things you read, correcting you, teasing you, once drawing a very rude cat.",
      "It knows your favourite chapter. It knows the one you have never finished because it hurt. It writes: \"You don't have to be brave. You only have to keep turning the page.\"",
      "You show Cassian. He goes pale. \"That's not the Archive talking,\" he says. \"That is the first keeper. She never left. She has been waiting for someone who would read the whole book instead of burning it.\"",
    ],
    teaser: "Cassian has found a map in the Society's vault. One room on it is circled three times and labelled: INFINITE.",
  },
  {
    id: 8, title: "The Closed Stacks", at: 300_000_000, gems: 6,
    text: [
      "The three of you go down together: you, Wren and Cassian, who has stopped pretending he is only here to stop you. The Closed Stacks are older than the building. Books here are chained, and the chains are made of sentences that start with \"Never.\"",
      "Halfway down, the shelves begin to whisper. They do not say anything frightening. They say things you almost remember. Your first library card. The day someone read to you. The book you hid under the covers.",
      "Cassian stops. \"It is showing us what it is made of,\" he says. \"It's not hunger. It is homesickness.\"",
    ],
    teaser: "At the bottom there is a door with no handle, and a keyhole shaped exactly like the key from your envelope.",
  },
  {
    id: 9, title: "The Infinite Archive", at: 3_000_000_000, gems: 8,
    text: [
      "The door opens on every book that was never written. Shelf after shelf of stories that nearly were: the novel a teenager abandoned in chapter three, the letter nobody sent, the song someone hummed once and forgot.",
      "\"This is what it has been feeding on,\" Wren says, and her voice cracks. \"Not your pages. Everyone's maybes. And it kept them safe. It just never learned to let anyone read them.\"",
      "The first keeper appears at last, a woman made of lamplight and margin notes, and she looks at you the way you wish someone had looked at you in the first week of every new school. \"Finish the book,\" she says. \"Choose the ending.\"",
    ],
    teaser: "You pick up the pen. The Last Page is waiting, and so is everyone who ever believed in you.",
  },
  {
    id: 10, title: "The Last Page", at: 30_000_000_000, gems: 15,
    text: [
      "You do not burn the Archive, and you do not feed it. You open it.",
      "You write one sentence, the best one you have: that every unfinished story in the building is now free to be read, borrowed and finished by anyone who walks in. Quill Street is suddenly full of people. The shuttered bakery reopens. Wren's lanyard changes. It now says WREN - STAFF - ALIVE (IN A WAY).",
      "Cassian is already putting up a sign: LIBRARY CARDS, FREE FOR EVERYONE. At the bottom someone has added, in slanted handwriting: \"Well read, Keeper.\"",
      "The door in the east wall closes quietly behind you. The first chapter is over. The Archive, however, has a lot of shelves left, and it has started whispering about a sequel.",
    ],
    teaser: "The sign on the door has a second line now, in handwriting you do not recognise: \"Book Two begins when you are ready.\"",
  },
  {
    id: 11, title: "Open Doors", at: 300_000_000_000, gems: 8,
    text: [
      "A free library turns out to be a very loud library. By October there is a queue down Quill Street, a toddler story hour in the Closed Stacks, and a retired sailor who reads aloud to the ivy. Wren has a clipboard now. She hates the clipboard. She also never puts it down.",
      "Cassian runs the Society's old vault as a lost-property desk for abandoned stories. \"People bring them in,\" he says, holding up a half-finished poem written on a bus ticket. \"They just want someone to look after the ending.\"",
      "You are good at this, you realise. Not the magic. The part where a nervous person walks in, and you find them the right book.",
    ],
    teaser: "On Friday, a stranger returns a book that was never borrowed. It is warm to the touch, and it has your handwriting inside.",
  },
  {
    id: 12, title: "The Returned Book", at: 3_000_000_000_000, gems: 8,
    text: [
      "The book is a diary. Your diary, in your handwriting, with dates that have not happened yet. The first entry is tomorrow. It says: \"Do not trust the nice new librarian.\"",
      "The nice new librarian arrived on Monday. Her name is Ms Ashgrove. She brings biscuits and knows where everything is, including things you have never shown anyone. Wren will not stand in the same room as her.",
      "\"She is not lying,\" Wren says, very quietly. \"That's what frightens me. Every sentence she has told us is true.\"",
    ],
    teaser: "Ms Ashgrove has been shelving books at night. The books she shelves do not have any words in them.",
  },
  {
    id: 13, title: "The Unwritten Wing", at: 30_000_000_000_000, gems: 10,
    text: [
      "Ms Ashgrove does not deny it. She leads you down a corridor that was not on the map and opens a door on a wing made of blank books, thousands of them, each bound in the pale grey of an unspent sentence.",
      "\"I am an editor,\" she says. \"Not an enemy. Every library needs someone to say no. Stories left to grow wild get cruel and long. I trim them. I keep the good ones small and safe, so nobody gets lost.\"",
      "It is a kind speech. It is the kindest argument you have ever heard for never letting a story end badly, or end at all.",
    ],
    teaser: "Wren is missing. Her lanyard is on the desk, and her name on it is slowly being erased.",
  },
  {
    id: 14, title: "Erasure", at: 300_000_000_000_000, gems: 10,
    text: [
      "You find Wren in the Unwritten Wing, sitting very still on a shelf, getting fainter by the minute. Ms Ashgrove has not hurt her. She has simply stopped writing her. \"A character with no scenes is only a rumour,\" she says. \"I am sorry. It is the editing.\"",
      "Cassian wants to storm the desk. You do something harder. You sit down beside Wren and read her out loud. Every scene you remember: the returns trolley, the staff meeting with no speaking, the laundromat, the night she said you could do it.",
      "Colour comes back into her sleeves first. Then her boots. Then, furious and half laughing: \"Stop narrating, it is embarrassing. Keep going.\"",
    ],
    teaser: "Ms Ashgrove watches you read, and for the first time she does not look sure of herself.",
  },
  {
    id: 15, title: "The Editor's Pen", at: 3_000_000_000_000_000, gems: 12,
    text: [
      "\"I was a keeper once,\" Ms Ashgrove says at last, and her voice is smaller. \"A long time before your great-aunt. I loved a story so much I could not bear for it to end, so I stopped it. Then I stopped the next one. It gets easier. That is what is terrible about it.\"",
      "She sets her red pen on the desk. It has been worn down to a stub. \"I do not know how to stop. Will you teach me how to let a book be finished?\"",
      "You have been a reader, a keeper and a librarian. It turns out the last job is the hardest: forgiving someone who was only trying to keep things safe.",
    ],
    teaser: "The blank books in the Unwritten Wing are beginning to fill with words. Nobody wrote them yet. They are writing themselves.",
  },
  {
    id: 16, title: "Book Two", at: 30_000_000_000_000_000, gems: 20,
    text: [
      "By spring, the Unwritten Wing is the busiest room in the Archive. Children dictate their first stories to Ms Ashgrove, who has swapped the red pen for a green one and edits only to say, \"Yes. And then?\" Wren runs the tours. Cassian has stopped pretending he is not a librarian.",
      "The first keeper never reappears. She does not need to. On the last page of the guestbook, in slanted handwriting, a new line appears each morning, and each one is a little more ordinary: \"Lovely shelves.\" \"Tell the cat I said hi.\" \"Proud of you.\"",
      "You pin the brass key above the desk where everyone can see it. Outside, Quill Street is bright with lamps, and the ivy has finally let go of the wall.",
      "This is the end of the story, or the beginning of the next one. The Archive is open late. There is always one more book.",
    ],
    teaser: "That is the whole story so far. The shelves are still growing, and so is your library.",
  },
];

/** How many chapters your lifetime pages have opened. */
export const storyUnlocked = (s: Save): number => CHAPTERS.filter((c) => s.lifePages >= c.at).length;

/** Chapters that are open but not read yet. */
export const storyUnread = (s: Save): number => Math.max(0, storyUnlocked(s) - s.story.read);

/** Reads the next open chapter and pays its gems. */
export function readChapter(s: Save): { save: Save; chapter: Chapter } | null {
  if (storyUnread(s) < 1) return null;
  const chapter = CHAPTERS[s.story.read];
  return { save: { ...s, gems: s.gems + chapter.gems, story: { read: s.story.read + 1 } }, chapter };
}

/** What the next locked chapter is waiting for, for a progress line. */
export function nextChapter(s: Save): Chapter | null {
  return CHAPTERS[storyUnlocked(s)] ?? null;
}
