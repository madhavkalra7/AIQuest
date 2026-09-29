// Single source of truth for Explorer Ellie's DASHBOARD tour narration text.
// Both the dashboard (to show steps) and the voice generator import this, so the
// spoken audio always matches the on-screen captions.
export const DASHBOARD_TOUR_TEXT: string[] = [
  "Hi explorer! I'm Ellie, your guide. Welcome to AIQuest — where you LEARN AI by building real AI. Let me show you around!",
  'This is your Quest Map. Each floating island is a WORLD that teaches one big AI idea — start at World 1 and unlock the rest as you go!',
  'Earn XP by finishing missions. Level up from AI Explorer all the way to AI Master — watch this bar climb!',
  'Coins are your reward money. Spend them in the Shop on robot skins and cool workspace themes.',
  'This is your player card — your avatar, rank, streak and badges all live here. Keep your streak alive daily!',
  'Use these tabs to jump between the map, lessons, leaderboard, shop and achievements.',
  "When you tap a world, your missions appear here. Pick one and hit Launch to start a game — I'll pop in to guide you!",
  "That's the tour! Tap a world, pick a mission, and let's build some real AI together. You've got this! 🚀",
];

export const WORLD6_FINALE_TEXT = [
  'Wait... the world is coming apart. The map is gone. What is happening?',
  'Oh! I see it now. This is the final world. You get to create your own imaginative website or game. Let us open Genetix and build something only you could dream up!',
  'This is your prompt box. Write what you want your website or game to be. Be as creative and specific as you like.',
  'When your prompt is ready, click Launch to start creating it.',
  'Or click Browse Templates. You can start from a pre-built template and make it your own.'
] as const;
