export const prompts = [
  {
    title: 'Build a one-button game',
    text: 'My game idea is [idea]. Ask what I want the player to feel. Then pitch three ways to play a 30-second round with one button. Give each a goal, a way to lose and a tiny prototype I can test for fun. Wait for me to choose before writing code.',
  },
  {
    title: 'Catch a slippery bug',
    text: 'Since [change], I get [result] when I expect [behavior]. Help me reproduce it. Separate observations from guesses and suggest one test that distinguishes the two likeliest causes. Wait for my results, then propose a small fix and a regression test.',
  },
  {
    title: 'Cut a scene for suspense',
    text: 'Here’s my shot list [shots and timings]. Find the moment when the audience should feel something shift. Cut the same footage twice, once for suspense and once for surprise. Give each shot a duration. Write one question I can ask a viewer to choose between the cuts.',
  },
]

type Pack = {
  title: string
  description: string
  preview: string
  file: string
  price: string
  checkout: string
  sprites?: string[]
  terms?: string
}

export const packs: Pack[] = [
  {
    title: 'Lab 01',
    description: 'Eight transparent sprites, each 24 × 24 pixels. Pick a PNG below or download the full set in PNG and SVG.',
    sprites: ['Flask', 'Crystal', 'DNA', 'Chip', 'Microscope', 'Test tubes', 'Robot', 'Battery'],
    terms: 'Use, modify and redistribute these icons in personal or commercial projects. Credit is optional.',
    preview: './packs/preview.png',
    file: './packs/labo.zip',
    price: 'Free',
    checkout: '',
  },
]

export const tours: { title: string; songs: string[] }[] = [
  { title: 'Burning asphalt', songs: ['Plein phare', 'La Meute', 'Marteau-Pilon'] },
  { title: 'Polar nights', songs: ['Sous la cendre', 'Proue de givre', 'Neige noire'] },
  { title: 'High voltage', songs: ['Turbine', 'Orage magnétique', 'La Comète écarlate'] },
  { title: 'The last mass', songs: ['La Nef de rouille', 'L’Ossuaire', 'Le Dernier Titan'] },
]

// Map a song title to an audio file when the creator makes a preview available.
export const previews: Record<string, string> = {}
