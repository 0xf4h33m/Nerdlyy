import { CurriculumExplorer } from '../../learning/components/CurriculumExplorer';
import { PHYSICS_MODULES, PHYSICS_TOPIC_LIST } from '../physicsData';

export function PhysicsCatalogPage() {
  return (
    <CurriculumExplorer
      subject="Physics"
      title="Understand the laws. Explore the experiments."
      description="Explore the 12 PECTAA Grade 11 Physics chapters through 130 lessons, equations, learning objectives and 139 linked laboratory activities. Topic status distinguishes included, reduced and excluded examination content."
      examSummary="Punjab PECTAA · Grade 11 · Academic Session 2026–27 · BISE Annual Examination 2027. Topic-level reductions are identified separately from complete exclusions; practical exclusions are marked on matching lab records only."
      examSourceHref="https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-Notification-Grade-11.pdf"
      practicalSourceHref="https://pectaa.edu.pk/wp-content/uploads/2026/11/ALPs-Notification-14.11.2026-1258-2.pdf"
      modules={PHYSICS_MODULES}
      topics={PHYSICS_TOPIC_LIST}
      topicBaseHref="/physics/lessons"
      extraHref="/physics/labs"
      extraLabel="Open the complete Physics laboratory catalogue"
      extraDescription="Browse 139 interactive experiments, from measurement and mechanics to electromagnetism, optics and modern physics."
    />
  );
}
