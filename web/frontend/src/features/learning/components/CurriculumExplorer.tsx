'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { RichText } from '../../../components/ui/RichText';
import { plainText } from '../../../components/ui/rich-text-utils';
import { uiAssets } from '../../../assets/assetRegistry';
import { isTopicStudied, useStudyProgress, type StudySubject } from '../../progress/studyProgress';
import styles from './CurriculumExplorer.module.css';

export type SyllabusStatus = 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
export type SyllabusImportance = 'important' | 'high-priority';

export interface CatalogModule {
  id: string;
  num: number;
  code?: string;
  name: string;
  blurb: string;
  category?: 'official' | 'additional';
  examStatus?: SyllabusStatus;
  examNote?: string;
  examYear?: number;
  examSession?: string;
  importance?: SyllabusImportance | null;
  importanceNote?: string;
  examProfile?: { mcqs: number; shortAnswerQuestions: number; source?: string };
}

export interface CatalogTopic {
  id: string;
  module: string | null;
  num?: string;
  name: string;
  short: string;
  supplemental?: boolean;
  examStatus?: SyllabusStatus;
  examNote?: string;
  examYear?: number;
  examSession?: string;
  sourceSection?: string;
  importance?: SyllabusImportance;
  prerequisite?: boolean;
}

type ProgressFilter = 'all' | 'not-started' | 'studied';
type SyllabusFilter = 'all' | 'included' | 'important' | 'high-priority' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';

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
  examSourceHref?: string;
  practicalSourceHref?: string;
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
  examSourceHref,
  practicalSourceHref,
}: CurriculumExplorerProps) {
  const [activeModule, setActiveModule] = useState<string>(modules[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('all');
  const [syllabusFilter, setSyllabusFilter] = useState<SyllabusFilter>('all');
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
      const importance = topic.importance ?? active?.importance;
      const matchesSyllabus = syllabusFilter === 'all'
        || (syllabusFilter === 'included' && topic.examStatus === 'included')
        || (syllabusFilter === 'important' && importance === 'important' && (topic.examStatus === 'included' || topic.examStatus === 'reduced'))
        || (syllabusFilter === 'high-priority' && importance === 'high-priority' && (topic.examStatus === 'included' || topic.examStatus === 'reduced'))
        || (syllabusFilter === 'reduced' && (topic.examStatus === 'reduced' || (active?.examStatus === 'reduced' && topic.examStatus === 'included')))
        || (syllabusFilter === 'excluded' && topic.examStatus === 'excluded')
        || (syllabusFilter === 'optional' && topic.examStatus === 'optional')
        || (syllabusFilter === 'prerequisite' && (topic.examStatus === 'prerequisite' || topic.prerequisite));
      return matches && matchesProgress && matchesSyllabus && (!activeModule || topic.module === activeModule);
    });
  }, [topics, activeModule, active, query, progress, progressSubject, progressFilter, syllabusFilter]);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{subject} curriculum</p>
            <h1>{title}</h1>
            <p className={styles.intro}>{description}</p>
            <div className={styles.metrics}>
              <div><strong>{modules.filter((module) => module.category !== 'additional').length}</strong><span>Exam units</span></div>
              <div><strong>{topics.length}</strong><span>Lessons</span></div>
              <div><strong>{modules.filter((module) => module.category === 'additional').length}</strong><span>Additional groups</span></div>
            </div>
            {examSummary ? <p className={styles.examSummary}>{examSummary}</p> : null}
            {(examSourceHref || practicalSourceHref) ? (
              <div className={styles.examSources}>
                {examSourceHref ? <a href={examSourceHref} target="_blank" rel="noreferrer">Official PECTAA Grade 11 notification · 6 Nov 2026</a> : null}
                {practicalSourceHref ? <a href={practicalSourceHref} target="_blank" rel="noreferrer">Physics-11 practical exclusions · 14 Nov 2026</a> : null}
              </div>
            ) : null}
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
            <span>{String(modules.filter((module) => module.category !== 'additional').length).padStart(2, '0')}</span>
          </div>
        </header>

        <div className={styles.browser}>
          <aside className={styles.sidebar} aria-label="Curriculum chapters">
            <div className={styles.sidebarHead}>
              <span>Exam units · additional groups</span>
              <span>{modules.filter((module) => module.category !== 'additional').length} · {modules.filter((module) => module.category === 'additional').length}</span>
            </div>
            <div className={styles.moduleList}>
              {modules.map((module, moduleIndex) => {
                const count = topics.filter((topic) => topic.module === module.id).length;
                const selected = module.id === activeModule;
                const previousModule = modules[moduleIndex - 1];
                const showAdditionalDivider = module.category === 'additional' && previousModule?.category !== 'additional';
                return (
                  <div className={styles.moduleGroup} key={module.id}>
                    {showAdditionalDivider ? <p className={styles.moduleGroupHeading}>Additional learning · outside the numbered exam units</p> : null}
                    <button
                      type="button"
                      className={selected ? styles.moduleActive : styles.moduleButton}
                      onClick={() => setActiveModule(module.id)}
                      aria-pressed={selected}
                    >
                      <span className={styles.moduleNumber}>{module.code ?? String(module.num).padStart(2, '0')}</span>
                      <span className={styles.moduleText}>
                        <strong><RichText value={module.name} /></strong>
                        {module.examStatus ? <span className={styles.moduleExamStatus} data-status={module.examStatus}>{module.examStatus === 'included' ? 'Included' : module.examStatus === 'reduced' ? 'Reduced' : module.examStatus === 'excluded' ? 'Excluded from exam' : module.examStatus === 'optional' ? 'Additional learning' : 'Prerequisite'}</span> : null}
                        <small>{topics.filter((topic) => topic.module === module.id && isTopicStudied(progress, progressSubject, topic.id)).length} of {count} studied</small>
                        {module.examProfile ? <small>Published paper: {module.examProfile.mcqs} MCQs · {module.examProfile.shortAnswerQuestions} short-answer questions</small> : null}
                        {module.importance ? <small>{module.importance === 'high-priority' ? 'High exam priority' : 'Exam important'}</small> : null}
                      </span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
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
                {active?.examNote ? <p className={styles.chapterNotice}>{active.examNote}</p> : null}
                {active?.examProfile ? <p className={styles.pairingNote}>Published examination format for this chapter: {active.examProfile.mcqs} MCQs and {active.examProfile.shortAnswerQuestions} short-answer questions. This is the official paper blueprint; it does not mean this individual lesson contains short-answer practice questions.</p> : null}
                {active?.importanceNote && active.importance ? <p className={styles.importanceNote}>{active.importance === 'high-priority' ? 'High priority' : 'Important'} · {active.importanceNote}</p> : null}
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

            <div className={styles.topicToolbar} aria-label="Filter lessons">
              <span className={styles.topicCount} aria-live="polite">{visibleTopics.length} of {activeTopics.length} lessons</span>
              <div className={styles.filterGroups}>
                <div className={styles.progressFilters} role="group" aria-label="Syllabus status">
                  {([
                    ['all', 'All'],
                    ['included', 'Included'],
                    ['important', 'Important'],
                    ['high-priority', 'High priority'],
                    ['reduced', 'Reduced'],
                    ['excluded', 'Excluded from exam'],
                    ['optional', 'Optional'],
                    ['prerequisite', 'Prerequisites'],
                  ] as Array<[SyllabusFilter, string]>).map(([value, label]) => (
                    <button key={value} type="button" className={syllabusFilter === value ? styles.filterActive : styles.filterButton} onClick={() => setSyllabusFilter(value)} aria-pressed={syllabusFilter === value}>{label}</button>
                  ))}
                </div>
                <div className={styles.progressFilters} role="group" aria-label="Study progress">
                  <button type="button" className={progressFilter === 'all' ? styles.filterActive : styles.filterButton} onClick={() => setProgressFilter('all')} aria-pressed={progressFilter === 'all'}>Any progress</button>
                  <button type="button" className={progressFilter === 'not-started' ? styles.filterActive : styles.filterButton} onClick={() => setProgressFilter('not-started')} aria-pressed={progressFilter === 'not-started'}>Not started</button>
                  <button type="button" className={progressFilter === 'studied' ? styles.filterActive : styles.filterButton} onClick={() => setProgressFilter('studied')} aria-pressed={progressFilter === 'studied'}>Studied</button>
                </div>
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
                      {topic.examStatus ? (
                        <span
                          className={styles.examStatus}
                          data-status={topic.examStatus}
                          title={topic.examNote ?? topic.sourceSection ?? topic.examStatus}
                        >
                          {topic.examStatus === 'included' ? 'Included' : null}
                          {topic.examStatus === 'reduced' ? 'Reduced' : null}
                          {topic.examStatus === 'excluded' ? 'Excluded from exam' : null}
                          {topic.examStatus === 'optional' ? 'Optional' : null}
                          {topic.examStatus === 'prerequisite' ? 'Prerequisite' : null}
                        </span>
                      ) : null}
                      {(topic.importance ?? active?.importance) === 'high-priority' ? <span className={styles.highPriority}>Chapter high priority</span> : null}
                      {(topic.importance ?? active?.importance) === 'important' ? <span className={styles.important}>Chapter important</span> : null}
                      {topic.supplemental && !topic.examStatus ? <span className={styles.supplemental}>Additional learning</span> : null}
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
