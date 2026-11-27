'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { uiAssets } from '../../../assets/assetRegistry';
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
}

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
}: CurriculumExplorerProps) {
  const [activeModule, setActiveModule] = useState<string>(modules[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const subjectIcon = subject.toLowerCase() === 'physics' ? uiAssets.icons.atom : uiAssets.icons.codeBrackets;

  const active = modules.find((module) => module.id === activeModule) ?? modules[0];
  const visibleTopics = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return topics.filter((topic) => {
      const inModule = !activeModule || topic.module === activeModule;
      const matches = !q || (topic.name + ' ' + topic.short + ' ' + (topic.num ?? '')).toLocaleLowerCase().includes(q);
      return inModule && matches;
    });
  }, [topics, activeModule, query]);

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
                      <strong>{module.name}</strong>
                      <small>{count} lessons</small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                );
              })}
            </div>
          </aside>

          <main className={styles.content}>
            <div className={styles.contentHead}>
              <div>
                <p className={styles.eyebrow}>Chapter {active?.code ?? active?.num ?? ''}</p>
                <h2>{active?.name ?? 'Explore the curriculum'}</h2>
                <p>{active?.blurb}</p>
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

            <div className={styles.topicGrid}>
              {visibleTopics.map((topic) => (
                <Link className={styles.topicCard} href={topicBaseHref + '/' + topic.id} key={topic.id}>
                  <div className={styles.topicMeta}>
                    <span>{topic.num ?? 'Lesson'}</span>
                    {topic.supplemental ? <span className={styles.supplemental}>Supplemental</span> : null}
                  </div>
                  <h3>{topic.name}</h3>
                  <p>{topic.short}</p>
                  <span className={styles.topicLink}>Open lesson <ArrowRight size={15} /></span>
                </Link>
              ))}
              {visibleTopics.length === 0 && (
                <div className={styles.empty} role="status">
                  <img src={uiAssets.illustrations.noSearchResults} alt="" aria-hidden="true" loading="lazy" decoding="async" />
                  <strong>No matching lessons</strong>
                  <p>Try a different keyword or clear your search to see the chapter again.</p>
                </div>
              )}
            </div>

          </main>
        </div>
      </div>
    </div>
  );
}
