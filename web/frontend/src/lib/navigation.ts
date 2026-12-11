export interface NavItem {
  label: string;
  to: string;
}

export const primaryNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Subjects', to: '/subjects' },
  { label: 'Python IDE', to: '/ide' },
  { label: 'Live Arena', to: '/arena' },
  { label: 'Nerdlyy Paths', to: '/paths' },
  { label: 'Nerdlyy Focus', to: '/focus' },
  { label: 'Test Yourself', to: '/test-yourself' },
  { label: 'Nerdlyy Connect', to: '/connect' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Classroom', to: '/room' },
  { label: 'About', to: '/about' },
];

export const footerNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Subjects', to: '/subjects' },
  { label: 'Physics', to: '/physics' },
  { label: 'Maths', to: '/maths' },
  { label: 'Maths Labs', to: '/maths/labs' },
  { label: 'Computer Science', to: '/computer-science' },
  { label: 'Python IDE', to: '/ide' },
  { label: 'Python Track', to: '/python-track' },
  { label: 'Live Arena', to: '/arena' },
  { label: 'Nerdlyy Paths', to: '/paths' },
  { label: 'Test Yourself', to: '/test-yourself' },
  { label: 'Nerdlyy Connect', to: '/connect' },
  { label: 'Leaderboard', to: '/leaderboard' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Achievements', to: '/achievements' },
  { label: 'Classroom', to: '/room' },
  { label: 'About', to: '/about' },
  { label: 'Sign in', to: '/signin' },
];

// Footer links grouped into scannable columns; every footerNavigation entry
// appears exactly once.
export const footerGroups: { title: string; items: NavItem[] }[] = [
  {
    title: 'Learn',
    items: [
      { label: 'Home', to: '/' },
      { label: 'Subjects', to: '/subjects' },
      { label: 'Physics', to: '/physics' },
      { label: 'Maths', to: '/maths' },
      { label: 'Computer Science', to: '/computer-science' },
      { label: 'Classroom', to: '/room' },
    ],
  },
  {
    title: 'Practice',
    items: [
      { label: 'Python IDE', to: '/ide' },
      { label: 'Python Track', to: '/python-track' },
      { label: 'Maths Labs', to: '/maths/labs' },
      { label: 'Test Yourself', to: '/test-yourself' },
      { label: 'Live Arena', to: '/arena' },
    ],
  },
  {
    title: 'Platform',
    items: [
      { label: 'Nerdlyy Paths', to: '/paths' },
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'Achievements', to: '/achievements' },
    ],
  },
  {
    title: 'Community & Company',
    items: [
      { label: 'Leaderboard', to: '/leaderboard' },
      { label: 'Nerdlyy Connect', to: '/connect' },
      { label: 'About', to: '/about' },
      { label: 'Sign in', to: '/signin' },
    ],
  },
];
