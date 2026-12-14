// "why is it hard to start?" → the strategy that helps.
// `strategy` entries run on /start; `to` entries link to their own page.
export const START_NEEDS = [
  {
    id: "begin",
    emoji: "⏱",
    title: "2-minute start",
    desc: "Do it for just 2 minutes.",
    strategy: "timer",
  },
  {
    id: "big",
    emoji: "🪜",
    title: "Break it down",
    desc: "Split it into small, doable steps.",
    strategy: "breakdown",
  },
  {
    id: "unclear",
    emoji: "🌱",
    title: "Make it easy",
    desc: "Find the smallest first step and start there.",
    strategy: "smallest",
  },
  {
    id: "momentum",
    emoji: "🏃",
    title: "Build momentum",
    desc: "Do a smaller, unrelated task first to get moving.",
    strategy: "momentum",
  },
  // {
  //   id: "breathe",
  //   emoji: "🫁",
  //   title: "Guided breathing",
  //   desc: "One minute of box breathing to settle the nerves.",
  //   strategy: "breather",
  // },
  {
    id: "halfass",
    emoji: "🙃",
    title: "Half-ass it",
    desc: "Give yourself permission to do it badly.",
    strategy: "halfass",
  },
  {
    id: "exposure",
    emoji: "🪶",
    title: "Exposure",
    desc: "Expose yourself to the task to work through the anxiety slowly: just open the doc, read the email, etc.",
    strategy: "exposure",
  },
  {
    id: "rebel",
    emoji: "😤",
    title: "Reverse psychology",
    desc: "Tell yourself you're Not actually going to do it.",
    strategy: "rebel",
  },
  {
    id: "rough",
    emoji: "✏️",
    title: "Plan it out",
    desc: "Identify concrete areas of improvement as its own  task. You don't have to do it all now.",
    strategy: "refine",
  },
  {
    id: "transition",
    emoji: "🔀",
    title: "Ease the transition",
    desc: "What can you compromise to make starting easier? (listen to music, go outside in pajamas, etc.)",
    strategy: "transition",
  },
  {
    id: "choose",
    emoji: "🎡",
    title: "Task Wheel",
    desc: "Let the wheel choose what you start on.",
    to: "/wheel",
  },
  {
    id: "full",
    emoji: "🧠",
    title: "Brain Dump",
    desc: "Dump every thought, then pick 1–3 for today.",
    to: "/braindump",
  },
];

export function startNeedLink(need) {
  return need.to || `/start?need=${need.id}`;
}
