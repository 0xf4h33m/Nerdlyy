import { CurriculumExplorer } from '../../learning/components/CurriculumExplorer';
import { COMPUTER_MODULES, COMPUTER_TOPIC_LIST } from '../computerData';

export function ComputerCatalogPage() {
  return (
    <CurriculumExplorer
      subject="Computer Science"
      title="Learn Python by understanding how programs work."
      description="The complete 10-module ICS Part-I Python syllabus is restored, with 35 detailed lessons, worked code examples, key terms, misconceptions and checks for understanding."
      modules={COMPUTER_MODULES}
      topics={COMPUTER_TOPIC_LIST}
      topicBaseHref="/computer/lesson"
      extraHref="/computer/labs"
      extraLabel="Open 219 Computer Labs"
      extraDescription="Practise against the 219 Python challenges across starter, easy, medium, hard, extreme and brutal tiers."
    />
  );
}
