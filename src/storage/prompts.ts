export const DAILY_PROMPTS: string[] = [
  'What is one small decision today that will make tomorrow noticeably easier?',
  'Which task are you quietly avoiding, and what is the smallest 5-minute step to start it?',
  'What gave you energy in the last 24 hours, and what quietly drained it?',
  'If you could only finish one meaningful thing today, what would make the day feel complete?',
  'What assumption have you been carrying this week that might be worth questioning?',
  'Describe a moment of stillness or focus you experienced recently.',
  'What habit is currently anchoring your routine best, and why is it working?',
  'What noise or commitment could you subtract from your week to create breathing room?',
  'Write down three ordinary details from today worth remembering a year from now.',
  'Where did you show patience or restraint recently?',
  'What skill or curiosity deserves 20 uninterrupted minutes this week?',
  'Who helped you indirectly or directly lately, and how could you acknowledge them?',
  'What pattern keeps repeating in your days—and do you want to keep or adjust it?',
  'If your attention is a finite budget, where did the biggest share go today?',
  'What does a calm, well-paced evening look like for you tonight?',
  'What friction in your environment could you fix once so it stops slowing you down?',
  'What recent piece of advice or idea has stayed with you?',
  'What would you tell a close friend who was facing your exact schedule today?',
  'Name one thing you finished recently that you did not pause to appreciate.',
  'What boundary protected your focus—or needs reinforcing tomorrow?',
  'How does your body feel right now, and what is it asking for?',
  'What is something complex in your head right now that becomes simpler on paper?',
  'What standard are you holding yourself to that could be gentler and more sustainable?',
  'At the end of this month, what quiet win would you be proud to look back on?',
];

/**
 * Deterministically picks a prompt for a given YYYY-MM-DD date string,
 * optionally offset when the user clicks "Next prompt".
 */
export function getPromptForDate(dateKey: string, offset = 0): string {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const index = (hash + offset) % DAILY_PROMPTS.length;
  return DAILY_PROMPTS[index];
}
