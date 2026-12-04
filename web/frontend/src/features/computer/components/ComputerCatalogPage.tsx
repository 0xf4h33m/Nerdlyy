import { CurriculumExplorer } from '../../learning/components/CurriculumExplorer';
import { COMPUTER_MODULES, COMPUTER_TOPIC_LIST } from '../computerData';

export function ComputerCatalogPage() {
  return (
    <CurriculumExplorer
      subject="Computer Science and Entrepreneurship"
      title="The complete PECTAA Class XI curriculum — beyond Python."
      description="Explore all nine official PECTAA units through 72 structured lessons: software development, Python, algorithms, computational structures, data analytics, emerging technologies, law and ethics, digital research, and entrepreneurship. Existing Python examples and the 219 coding challenges remain integrated."
      examSummary="Punjab PECTAA · Grade 11 · Academic Session 2026–27 · BISE Annual Examination 2027. Deleted topic sections are marked separately from optional enrichment; deleted textbook exercise questions are governed by the official notification and are not all represented as whole-topic exclusions."
      examSourceHref="https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-Notification-Grade-11.pdf"
      modules={COMPUTER_MODULES}
      topics={COMPUTER_TOPIC_LIST}
      topicBaseHref="/computer/lesson"
      extraHref="/computer/labs"
      extraLabel="Open 219 Computer Labs"
      extraDescription="Practise with 219 Python challenges across starter, easy, medium, hard, extreme and brutal tiers."
    />
  );
}
