import { CurriculumExplorer } from '../../learning/components/CurriculumExplorer';
import { MATHS_MODULES, MATHS_TOPIC_LIST } from '../mathsData';

export function MathsCatalogPage() {
  return (
    <CurriculumExplorer
      subject="Maths"
      title="Build the language of patterns."
      description="The 14 official PECTAA Grade 11 Mathematics units for the 2026–27 session, with legacy prerequisite and enrichment material kept in clearly separated additional-learning groups. Existing lesson IDs and study records are preserved."
      examSummary="Punjab PECTAA · Grade 11 · Academic Session 2026–27 · BISE Annual Examination 2027. Reduced topics remain in the syllabus with specified sections/exercises removed; deleted content is retained for optional learning, not shown as compulsory exam preparation."
      examSourceHref="https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-Notification-Grade-11.pdf"
      modules={MATHS_MODULES}
      topics={MATHS_TOPIC_LIST}
      topicBaseHref="/maths/lessons"
      extraHref="/maths/labs"
      extraLabel="Explore 30 interactive Maths Labs"
      extraDescription="Experiment with complex numbers, matrices, trigonometric graphs, triangle solving and inverse functions."
    />
  );
}
