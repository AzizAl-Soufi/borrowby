export const SITE = {
  name: 'Borrowby',
  description: 'Rust courses for programmers who learn by writing code, with small steps, coding tasks and harder challenges.',
  repository: 'https://github.com/AzizAl-Soufi/borrowby',
};

/** Absolute path of the working copy during `npm run dev`. Empty on the published site, which has no exercise files. */
export const WORKSPACE = process.env.NEXT_PUBLIC_WORKSPACE ?? '';
