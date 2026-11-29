import { CurriculumExplorer } from '../../learning/components/CurriculumExplorer';
import { COMPUTER_MODULES, COMPUTER_TOPIC_LIST } from '../computerData';

export function ComputerCatalogPage() {
  return (
    <CurriculumExplorer
      subject="Computer Science and Entrepreneurship"
      title="The complete PECTAA Class XI curriculum — beyond Python."
      description="Explore all nine official PECTAA units through 72 structured lessons: software development, Python, algorithms, computational structures, data analytics, emerging technologies, law and ethics, digital research, and entrepreneurship. Existing Python examples and the 219 coding challenges remain integrated."
      examSummary="PECTAA Smart Syllabus 2026–27 · Board examination 2027. Topic badges identify the sections excluded from this year's exam; separately deleted textbook exercise questions are also governed by the official notification."
      modules={COMPUTER_MODULES}
      topics={COMPUTER_TOPIC_LIST}
      topicBaseHref="/computer/lesson"
      extraHref="/computer/labs"
      extraLabel="Open 219 Computer Labs"
      extraDescription="Practise with 219 Python challenges across starter, easy, medium, hard, extreme and brutal tiers."
    />
  );
}
