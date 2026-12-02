'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { RichText } from '../../../components/ui/RichText';
import { plainText } from '../../../components/ui/rich-text-utils';
import { uiAssets } from '../../../assets/assetRegistry';
import { isTopicStudied, useStudyProgress, type StudySubject } from '../../progress/studyProgress';
import styles from './CurriculumExplorer.module.css';

export interface CatalogModule {
  id: string;
  num: number;
  code?: string;
  name: string;
  blurb: string;
}

export interface CatalogTopic {
  id: string;
  module: string | null;
  num?: string;
  name: string;
  short: string;
  supplemental?: boolean;
  examStatus?: 'included' | 'excluded';
  examNote?: string;
  examYear?: number;
}

type ProgressFilter = 'all' | 'not-started' | 'studied';

interface CurriculumExplorerProps {
  subject: string;
  title: string;
  description: string;
  modules: CatalogModule[];
  topics: CatalogTopic[];
  topicBaseHref: string;
  extraHref?: string;
  extraLabel?: string;
  extraDescription?: string;
  examSummary?: string;
}

export function CurriculumExplorer({
  subject,
  title,
  description,
  modules,
  topics,
  topicBaseHref,
  extraHref,
  extraLabel,
  extraDescription,
  examSummary,
}: CurriculumExplorerProps) {
  const [activeModule, setActiveModule] = useState<string>(modules[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('all');
  const subjectKey = subject.toLowerCase();
  const progress = useStudyProgress();
  const progressSubject: StudySubject = subjectKey.includes('computer') ? 'computer' : subjectKey === 'maths' ? 'maths' : 'physics';
  const subjectIcon = subjectKey === 'physics'
    ? uiAssets.icons.atom
    : subjectKey === 'maths'
      ? uiAssets.icons.formula
      : uiAssets.icons.codeBrackets;

  const active = modules.find((module) => module.id === activeModule) ?? modules[0];
  const activeTopics = useMemo(
    () => topics.filter((topic) => !activeModule || topic.module === activeModule),
    [topics, activeModule],
  );
  const visibleTopics = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return topics.filter((topic) => {
      const matches = !q || plainText(topic.name + ' ' + topic.short + ' ' + (topic.num ?? '')).toLocaleLowerCase().includes(q);
      const studied = isTopicStudied(progress, progressSubject, topic.id);
      const matchesProgress = progressFilter === 'all'
        || (progressFilter === 'studied' && studied)
        || (progressFilter === 'not-started' && !studied);
      return matches && matchesProgress && (!activeModule || topic.module === activeModule);
    });
  }, [topics, activeModule, query, progress, progressSubject, progressFilter]);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{subject} curriculum</p>
            <h1>{title}</h1>
            <p className={styles.intro}>{description}</p>
            <div className={styles.metrics}>
              <div><strong>{modules.length}</strong><span>Chapters</span></div>
              <div><strong>{topics.length}</strong><span>Lessons</span></div>
              <div><strong>Structured</strong><span>Learning path</span></div>
            </div>
            {examSummary ? <p className={styles.examSummary}>{examSummary}</p> : null}
            {extraHref && extraLabel ? (
              <Link className={styles.heroAction} href={extraHref}>
                <span className={styles.heroActionIcon}>LABS</span>
                <span className={styles.heroActionCopy}>
                  <strong>{extraLabel}</strong>
                  <small>{extraDescription}</small>
                </span>
                <ArrowRight size={19} aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          <div className={styles.heroArt} aria-hidden="true">
            <img className={styles.heroArtIcon} src={subjectIcon} alt="" />
            <span>{String(modules.length).padStart(2, '0')}</span>
          </div>
        </header>

        <div className={styles.browser}>
          <aside className={styles.sidebar} aria-label="Curriculum chapters">
            <div className={styles.sidebarHead}>
              <span>Chapters</span>
              <span>{modules.length}</span>
            </div>
            <div className={styles.moduleList}>
              {modules.map((module) => {
                const count = topics.filter((topic) => topic.module === module.id).length;
                const selected = module.id === activeModule;
                return (
                  <button
                    key={module.id}
                    type="button"
                    className={selected ? styles.moduleActive : styles.moduleButton}
                    onClick={() => setActiveModule(module.id)}
                    aria-pressed={selected}
                  >
                    <span className={styles.moduleNumber}>{String(module.num).padStart(2, '0')}</span>
                    <span className={styles.moduleText}>
                      <strong><RichText value={module.name} /></strong>
                      <small>{topics.filter((topic) => topic.module === module.id && isTopicStudied(progress, progressSubject, topic.id)).length} of {count} studied</small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                );
              })}
            </div>
          </aside>

          <section className={styles.content}>
            <div className={styles.contentHead}>
              <div>
                <p className={styles.eyebrow}>Chapter {active?.code ?? active?.num ?? ''}</p>
                <h2><RichText value={active?.name ?? 'Explore the curriculum'} /></h2>
                <p><RichText value={active?.blurb ?? ''} /></p>
              </div>
              <label className={styles.search}>
                <Search size={17} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Find a lesson"
                  aria-label="Search lessons"
                />
              </label>
            </div>

            <div className={styles.topicToolbar} aria-label="Filter lessons by study progress">
              <span className={styles.topicCount} aria-live="polite">{visibleTopics.length} of {activeTopics.length} lessons</span>
              <div className={styles.progressFilters} role="group" aria-label="Study progress">
                <button type="button" className={progressFilter === 'all' ? styles.filterActive : styles.filterButton} onClick={() => setProgressFilter('all')} aria-pressed={progressFilter === 'all'}>All</button>
                <button type="button" className={progressFilter === 'not-started' ? styles.filterActive : styles.filterButton} onClick={() => setProgressFilter('not-started')} aria-pressed={progressFilter === 'not-started'}>Not started</button>
                <button type="button" className={progressFilter === 'studied' ? styles.filterActive : styles.filterButton} onClick={() => setProgressFilter('studied')} aria-pressed={progressFilter === 'studied'}>Studied</button>
              </div>
            </div>

            <div className={styles.topicGrid}>
              {visibleTopics.map((topic) => (
                <Link className={styles.topicCard} href={topicBaseHref + '/' + topic.id} key={topic.id}>
                  <div className={styles.topicMeta}>
                    <span>{topic.num ?? 'Lesson'}</span>
                    <span className={isTopicStudied(progress, progressSubject, topic.id) ? `${styles.topicProgress} ${styles.topicStudied}` : styles.topicProgress}>
                      {isTopicStudied(progress, progressSubject, topic.id) ? 'Studied' : 'Not started'}
                    </span>
                    <span className={styles.topicBadges}>
                      {topic.examStatus && !topic.supplemental ? (
                        <span
                          className={topic.examStatus === 'excluded' ? styles.examExcluded : styles.examIncluded}
                          title={topic.examNote ?? (topic.examStatus === 'excluded' ? 'Not included in the 2027 Grade 11 board examination.' : 'Included in the 2027 Grade 11 board examination.')}
                        >
                          {topic.examStatus === 'excluded' ? 'Not in 2027 exam' : '2027 exam'}
                        </span>
                      ) : null}
                      {topic.supplemental ? <span className={styles.supplemental}>Supplemental</span> : null}
                    </span>
                  </div>
                  <h3><RichText value={topic.name} /></h3>
                  <p><RichText value={topic.short} /></p>
                  <span className={styles.topicLink}>Open lesson <ArrowRight size={15} /></span>
                </Link>
              ))}
              {visibleTopics.length === 0 && (
                <div className={styles.empty} role="status">
                  <img src={uiAssets.illustrations.noSearchResults} alt="" aria-hidden="true" loading="lazy" decoding="async" />
                  <strong>No matching lessons</strong>
                  <p>{progressFilter !== 'all' ? 'Try another progress filter or choose All to see every lesson.' : 'Try a different keyword or clear your search to see the chapter again.'}</p>
                </div>
              )}
            </div>

          </section>
        </div>
      </div>
    </div>
  );
}
