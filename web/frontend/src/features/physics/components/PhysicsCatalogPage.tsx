import { CurriculumExplorer } from '../../learning/components/CurriculumExplorer';
import { PHYSICS_MODULES, PHYSICS_TOPIC_LIST } from '../physicsData';

export function PhysicsCatalogPage() {
  return (
    <CurriculumExplorer
      subject="Physics"
      title="Understand the laws. Explore the experiments."
      description="The full 12-chapter Intermediate Physics syllabus is back: 129 lessons, clear learning objectives, worked explanations, equations and links to the laboratory work for each topic."
      modules={PHYSICS_MODULES}
      topics={PHYSICS_TOPIC_LIST}
      topicBaseHref="/physics/lessons"
      extraHref="/physics/labs"
      extraLabel="Open the complete Physics laboratory catalogue"
      extraDescription="Browse 139 interactive experiments, from measurement and mechanics to electromagnetism, optics and modern physics."
    />
  );
}
