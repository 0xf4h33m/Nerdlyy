import { describe, expect, it } from 'vitest';
import { getNerdlyyKnowledgeContext, getNerdlyyKnowledgeStats } from './nerdlyy-knowledge';

describe('Nerdlyy first-party knowledge retrieval', () => {
  it('indexes every course, topic, public challenge and interactive lab source', () => {
    const stats = getNerdlyyKnowledgeStats();
    expect(stats.documentCount).toBe(743);
    expect(stats.bySubject.physics).toEqual({ units: 12, topics: 130, labs: 139, challenges: 0 });
    expect(stats.bySubject.maths).toEqual({ units: 19, topics: 87, labs: 30, challenges: 0 });
    expect(stats.bySubject.computer).toEqual({ units: 9, topics: 72, labs: 0, challenges: 219 });
    expect(stats.bySubject.python).toEqual({ units: 5, topics: 3, labs: 0, challenges: 0 });
    expect(stats.byKind.challenge).toBe(219);
    expect(stats.byKind.unit).toBe(45);
    expect(stats.byKind.topic).toBe(292);
    expect(stats.byKind.lab).toBe(169);
    expect(stats.byKind.feature).toBe(18);
  });

  it('retrieves the exact logical fifth line of a named Maths topic in Unit 10', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'I did not understand Unit 10, Proving Identities, especially its fifth line.',
    });
    expect(context).toContain('[maths:topic:proving-identities]');
    expect(context).toContain('Line 5 [Learning objective]: Avoid treating an identity as an equation.');
    expect(context).toContain('src/features/maths/data/lesson-content.json');
  });

  it('retrieves Physics Unit 10 source material and its requested fifth line', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'Explain the fifth line in Unit 10, Lenz’s Law.',
      subjectHint: 'Physics',
    });
    expect(context).toContain('[physics:topic:lenzs-law]');
    expect(context).toContain('Line 5 [Learning objective]');
  });

  it('uses current subject route context to disambiguate course unit numbers', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'Explain Unit 10 and its fifth line.',
      pathname: '/maths/lessons/proving-identities',
    });
    expect(context).toContain('[maths:topic:proving-identities]');
    expect(context).toContain('Line 5 [Learning objective]: Avoid treating an identity as an equation.');
    expect(context).not.toContain('ask whether the learner means Physics, Mathematics, or Computer Science');
  });

  it('asks for the topic before resolving a numbered line within a multi-topic unit', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'I do not understand Mathematics Unit 10 line 5.',
    });
    expect(context).toContain('did not identify a specific topic');
    expect(context).toContain('Ask for the topic title or topic number');
  });

  it('resolves an exact topic number before retrieving the requested line', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'Explain Unit 10 topic 10.2 line 5.',
      pathname: '/maths/curriculum',
    });
    expect(context).toContain('[maths:topic:proving-identities]');
    expect(context).toContain('Line 5 [Learning objective]: Avoid treating an identity as an equation.');
  });

  it('asks for a subject rather than guessing when Unit 10 is ambiguous', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'I do not understand Unit 10 and its fifth line.',
    });
    expect(context).toContain('The unit number matches more than one subject.');
    expect(context).toContain('[physics:unit:');
    expect(context).toContain('[maths:unit:');
  });

  it('retrieves full Physics laboratory instructions from the published lab page', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'How do I use the electric field lines experiment?',
      pathname: '/physics/labs/efield-3d',
    });
    expect(context).toContain('[physics:lab:efield-3d]');
    expect(context).toContain('Interactive lab content');
    expect(context).toContain('public/physics-legacy/labs/efield-3d.html');
  });


  it('understands a written unit number and a subject mentioned in the question', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'I need help with Mathematics Unit ten, Proving Identities, especially line 5.',
    });
    expect(context).toContain('[maths:topic:proving-identities]');
    expect(context).toContain('Line 5 [Learning objective]: Avoid treating an identity as an equation.');
  });

  it('retrieves Computer Labs coding challenges from the actual Computer Labs route', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'I need help understanding the 0/1 Knapsack coding challenge.',
      pathname: '/computer/labs',
    });
    expect(context).toContain('[computer:challenge:brutal-001]');
    expect(context).toContain('Challenge brief');
    expect(context).toContain('/computer/labs');
  });

  it('resolves follow-up references using recent conversation context', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'I still do not understand its fifth line.',
      conversationContext: 'Learner: I am studying Mathematics Unit 10, Proving Identities. Teacher: Let us work through the lesson.',
    });
    expect(context).toContain('[maths:topic:proving-identities]');
    expect(context).toContain('Line 5 [Learning objective]: Avoid treating an identity as an equation.');
  });

  it('indexes the standalone Python Track separately from Computer Science', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'Explain the fifth line in Python Track Unit 1.',
      pathname: '/python-track',
    });
    expect(context).toContain('[python:topic:intro-what-python]');
    expect(context).toContain('src/features/python/curriculumData.ts');
  });

  it('does not invent a Computer Science Unit 10 that is not in the curriculum', () => {
    const context = getNerdlyyKnowledgeContext({
      message: 'Explain Unit 10 line 5.',
      pathname: '/computer/curriculum',
    });
    expect(context).toContain('The requested Unit 10 does not exist in the selected computer curriculum.');
  });
});
