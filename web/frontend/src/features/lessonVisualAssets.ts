import { pythonFeatureAssets } from '../assets/generated/feature-assets/pythonAssets.generated';

import binarySearch from '../../../../assets/educational/programming/nerdlyy-edu-prog-binary-search.svg';
import mergeSort from '../../../../assets/educational/programming/nerdlyy-edu-prog-merge-sort.svg';
import recursionStack from '../../../../assets/educational/programming/nerdlyy-edu-prog-recursion-stack.svg';
import truthTable from '../../../../assets/educational/programming/nerdlyy-edu-prog-truth-table.svg';
import whileLoop from '../../../../assets/educational/flowcharts/nerdlyy-edu-fc-while-loop.svg';
import functionCall from '../../../../assets/educational/flowcharts/nerdlyy-edu-fc-function-call.svg';

import projectileMotion from '../../../../assets/educational/motion/nerdlyy-edu-mot-projectile.svg';
import freeFall from '../../../../assets/educational/motion/nerdlyy-edu-mot-free-fall-strobe.svg';
import pendulum from '../../../../assets/educational/motion/nerdlyy-edu-mot-pendulum.svg';
import velocityTime from '../../../../assets/educational/graphs/nerdlyy-edu-graph-velocity-time.svg';
import vectorComponents from '../../../../assets/educational/vectors/nerdlyy-edu-vec-components.svg';
import waveAnatomy from '../../../../assets/educational/physics/nerdlyy-edu-phys-wave-anatomy.svg';
import waveInterference from '../../../../assets/educational/physics/nerdlyy-edu-phys-wave-interference.svg';
import ohmsLaw from '../../../../assets/educational/physics/nerdlyy-edu-phys-ohms-law-triangle.svg';
import seriesCircuit from '../../../../assets/educational/physics/nerdlyy-edu-phys-circuit-series.svg';
import parallelCircuit from '../../../../assets/educational/physics/nerdlyy-edu-phys-circuit-parallel.svg';

export interface LessonVisualItem {
  src: string;
  alt: string;
}

export interface LessonVisual {
  items: LessonVisualItem[];
  caption: string;
}

function visual(src: string, alt: string, caption: string): LessonVisual {
  return { items: [{ src, alt }], caption };
}

export const computerLessonVisuals: Record<string, LessonVisual> = {
  'ds-lists': visual(
    pythonFeatureAssets.arrayIndex,
    'A list represented as indexed cells, beginning at index zero.',
    'List indexing starts at zero',
  ),
  'fn-defining': visual(
    functionCall.src,
    'A main program calling a function and returning to the main flow.',
    'Function call and return',
  ),
  'py-variables-types': visual(
    pythonFeatureAssets.variableBox,
    'A named variable box holding a value.',
    'A variable stores a named value',
  ),
  'py-boolean-logic': visual(
    truthTable.src,
    'A truth table showing the outcomes of AND and OR logic.',
    'Boolean truth table',
  ),
  'py-conditionals': visual(
    pythonFeatureAssets.conditionalFlow,
    'A decision flowchart splitting into if and else branches.',
    'A condition selects one branch',
  ),
  'py-for-loops': visual(
    pythonFeatureAssets.loopFlow,
    'A counting loop with an increment step.',
    'A for loop repeats over a sequence',
  ),
  'py-while-loops': visual(
    whileLoop.src,
    'A while loop returning to its condition until the condition becomes false.',
    'A while loop repeats while its condition is true',
  ),
  'algo-searching': visual(
    binarySearch.src,
    'Binary search repeatedly halves the remaining sorted search range.',
    'Binary search halves the search space',
  ),
  'algo-sorting': visual(
    mergeSort.src,
    'Merge sort splits data into smaller groups before merging sorted halves.',
    'Merge sort: split, sort and merge',
  ),
  'algo-recursion': visual(
    recursionStack.src,
    'Recursive function calls represented as stacked call frames.',
    'Recursive calls build a call stack',
  ),
};

export const physicsLessonVisuals: Record<string, LessonVisual> = {
  'vector-components': visual(
    vectorComponents.src,
    'A vector resolved into horizontal and vertical components.',
    'Resolving a vector into x and y components',
  ),
  'motion-graphs': visual(
    velocityTime.src,
    'A velocity-time graph showing acceleration, constant velocity and deceleration.',
    'Reading a velocity-time graph',
  ),
  'free-fall': visual(
    freeFall.src,
    'A strobe sequence showing increasing gaps as an object accelerates during free fall.',
    'Equal time intervals reveal increasing speed',
  ),
  'projectile-motion': visual(
    projectileMotion.src,
    'A projectile following a parabolic path with launch velocity and gravity vectors.',
    'Projectile trajectory and its velocity components',
  ),
  'simple-pendulum': visual(
    pendulum.src,
    'A pendulum shown at three positions around its equilibrium point.',
    'Pendulum positions during one oscillation',
  ),
  'wave-parameters': visual(
    waveAnatomy.src,
    'A wave diagram identifying wavelength and amplitude.',
    'Wave anatomy: amplitude and wavelength',
  ),
  'interference': visual(
    waveInterference.src,
    'Two sets of circular wavefronts overlapping to create an interference pattern.',
    'Constructive and destructive wave interference',
  ),
  'ohms-law': visual(
    ohmsLaw.src,
    'A voltage, current and resistance triangle used to rearrange Ohm’s law.',
    'Ohm’s law relationship: voltage, current and resistance',
  ),
  'series-parallel': {
    items: [
      { src: seriesCircuit.src, alt: 'A series circuit with two bulbs in one continuous loop.' },
      { src: parallelCircuit.src, alt: 'A parallel circuit with two branches sharing one battery.' },
    ],
    caption: 'Compare current paths in series and parallel circuits',
  },
};
