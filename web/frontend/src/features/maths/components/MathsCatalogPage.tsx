import { CurriculumExplorer } from '../../learning/components/CurriculumExplorer';
import { MATHS_MODULES, MATHS_TOPIC_LIST } from '../mathsData';

export function MathsCatalogPage() {
  return (
    <CurriculumExplorer
      subject="Maths"
      title="Build the language of patterns."
      description="The complete 14-chapter Intermediate Maths syllabus for Class 11: 70 lessons covering number systems, matrices, sequences, trigonometry and inverse trigonometry, with clear objectives, worked examples and links to the laboratory work for each topic."
      modules={MATHS_MODULES}
      topics={MATHS_TOPIC_LIST}
      topicBaseHref="/maths/lessons"
      extraHref="/maths/labs"
      extraLabel="Explore 30 interactive Maths Labs"
      extraDescription="Experiment with complex numbers, matrices, trigonometric graphs, triangle solving and inverse functions."
    />
  );
}
