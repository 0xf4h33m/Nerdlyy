import type { MetadataRoute } from 'next';
import { COMPUTER_TOPIC_LIST } from '../src/features/computer/computerData';
import { challengeBank } from '../src/features/arena/challengeBank';
import { getComputerPracticeOnlyIds } from '../src/features/computer/computerPracticeSeo';
import { MATHS_LAB_LIST, MATHS_TOPIC_LIST } from '../src/features/maths/mathsData';
import { PHYSICS_LAB_LIST, PHYSICS_TOPIC_LIST } from '../src/features/physics/physicsData';
import { SITE_URL } from '../src/lib/seo';

type Frequency = NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;

function page(path: string, priority: number, changeFrequency: Frequency = 'monthly'): MetadataRoute.Sitemap[number] {
  return {
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const publicPages = [
    page('/', 1, 'weekly'),
    page('/about', 0.55, 'yearly'),
    page('/connect/guidelines', 0.4, 'yearly'),
    page('/privacy', 0.35, 'yearly'),
    page('/terms', 0.35, 'yearly'),
    page('/cookies', 0.35, 'yearly'),
    page('/subjects', 0.9, 'monthly'),
    page('/physics', 0.9, 'weekly'),
    page('/physics/formulas', 0.75, 'monthly'),
    page('/physics/labs', 0.8, 'monthly'),
    page('/maths', 0.9, 'weekly'),
    page('/maths/formulas', 0.75, 'monthly'),
    page('/maths/labs', 0.8, 'monthly'),
    page('/computer-science', 0.9, 'weekly'),
    page('/python-track', 0.75, 'monthly'),
    page('/challenges', 0.8, 'monthly'),
    page('/labs', 0.75, 'monthly'),
    // These curriculum hubs are public, self-canonical routes and should be
    // discoverable independently of the shorter subject landing pages.
    page('/physics/curriculum', 0.7, 'monthly'),
    page('/maths/curriculum', 0.7, 'monthly'),
    page('/computer/curriculum', 0.7, 'monthly'),
  ];

  const physicsLessons = PHYSICS_TOPIC_LIST.map((topic) =>
    page(`/physics/lessons/${encodeURIComponent(topic.id)}`, 0.75),
  );
  const physicsLabs = PHYSICS_LAB_LIST.map((lab) =>
    page(`/physics/labs/${encodeURIComponent(lab.id)}`, 0.7),
  );

  const mathsLessons = MATHS_TOPIC_LIST.map((topic) =>
    page(`/maths/lessons/${encodeURIComponent(topic.id)}`, 0.75),
  );
  const mathsLabs = MATHS_LAB_LIST.map((lab) =>
    page(`/maths/labs/${encodeURIComponent(lab.id)}`, 0.7),
  );

  const computerLessons = COMPUTER_TOPIC_LIST.map((topic) =>
    page(`/computer/lesson/${encodeURIComponent(topic.id)}`, 0.75),
  );

  // ComputerChallengeBank renders cs-computer-public.json (170 items), while
  // the arena metadata source contains 165. Include the five practice-only ids.
  const practiceOnlyIds = getComputerPracticeOnlyIds(Object.keys(challengeBank.byId));
  const pythonChallenges = [...Object.keys(challengeBank.byId), ...practiceOnlyIds].map((id) =>
    page('/computer/labs/' + encodeURIComponent(id), 0.65),
  );

  const entries = [
    ...publicPages,
    ...physicsLessons,
    ...physicsLabs,
    ...mathsLessons,
    ...mathsLabs,
    ...computerLessons,
    ...pythonChallenges,
  ];

  // Keep sitemap output deterministic and avoid duplicate canonical URLs.
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const canonicalUrl = new URL(entry.url).toString();
    if (seen.has(canonicalUrl)) return false;
    seen.add(canonicalUrl);
    return true;
  });
}
