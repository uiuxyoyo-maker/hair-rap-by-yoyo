// Constants for Hair Rap by Yoyo Break Management System

export const DEPARTMENTS = [
  { id: 'fashion_design', label: 'Fashion Design' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'it', label: 'IT' },
  { id: 'hr', label: 'HR' },
  { id: 'other', label: 'Other' }
] as const;

export type DepartmentId = typeof DEPARTMENTS[number]['id'];

export const BREAK_CONFIGS = {
  lunch: {
    id: 'lunch' as const,
    label: 'Lunch Break',
    maxMinutes: 30,
    icon: 'Utensils',
    colorClass: 'amber',
    bgLight: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
    accentColor: '#f59e0b'
  },
  tea_coffee: {
    id: 'tea_coffee' as const,
    label: 'Tea / Coffee',
    maxMinutes: 15,
    icon: 'Coffee',
    colorClass: 'blue',
    bgLight: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
    accentColor: '#3b82f6'
  },
  smoke: {
    id: 'smoke' as const,
    label: 'Smoke Break',
    maxMinutes: 10,
    icon: 'Flame',
    colorClass: 'purple',
    bgLight: 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400',
    accentColor: '#a855f7'
  },
  washroom: {
    id: 'washroom' as const,
    label: 'Washroom Break',
    maxMinutes: null, // No limit
    icon: 'Bath',
    colorClass: 'teal',
    bgLight: 'bg-teal-500/10 border-teal-500/20 text-teal-600 dark:text-teal-400',
    accentColor: '#14b8a6'
  }
};

export type BreakTypeId = keyof typeof BREAK_CONFIGS;

export const WELLNESS_NUDGES = [
  "💧 Time to hydrate! Drink a glass of water.",
  "👁️ Rest your eyes. Look at something 20 feet away for 20 seconds.",
  "🧘 Take a deep breath. Stretch your shoulders.",
  "🚶 A short walk can boost your creativity."
];

export const MOTIVATIONAL_QUOTES = {
  fashion_design: [
    "Creativity is intelligence having fun. Let's design something extraordinary today!",
    "Fashion is about dressing according to what's fashionable. Style is about being yourself.",
    "Every stitch tells a story. What story will you tell today?",
    "The details are not the details. They make the design.",
    "Elegance is not standing out, but being remembered."
  ],
  marketing: [
    "Great marketing makes the customer feel like the hero of the story.",
    "Content is fire, social media is gasoline. Let's ignite something amazing!",
    "The best marketing doesn't feel like marketing. Make it memorable.",
    "People don't buy products, they buy better versions of themselves.",
    "In a world of noise, be the signal."
  ],
  it: [
    "Code is poetry. Write something beautiful today.",
    "The best error message is the one that never shows up. Let's build something reliable.",
    "Simplicity is the ultimate sophistication. Keep it clean.",
    "First, solve the problem. Then, write the code.",
    "Any fool can write code that a computer can understand. Good programmers write code that humans can understand."
  ],
  hr: [
    "Behind every great company is a great team. You build the foundation.",
    "People are a company's greatest asset. You make sure they shine.",
    "Culture is not just a buzzword. You create it every day.",
    "The best HR doesn't manage people, they empower them.",
    "Every interaction is an opportunity to make someone's day better."
  ],
  other: [
    "Excellence is not a skill, it's an attitude. Bring your best today!",
    "Small progress is still progress. Keep moving forward.",
    "The only way to do great work is to love what you do.",
    "Success is the sum of small efforts repeated day in and day out.",
    "Your potential is endless. Go do what you were created to do."
  ]
};
