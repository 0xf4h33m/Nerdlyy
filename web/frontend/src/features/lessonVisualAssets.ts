import { pythonFeatureAssets } from '../assets/generated/feature-assets/pythonAssets.generated';

import binarySearch from '../assets/repo-assets/educational/programming/nerdlyy-edu-prog-binary-search.svg';
import mergeSort from '../assets/repo-assets/educational/programming/nerdlyy-edu-prog-merge-sort.svg';
import recursionStack from '../assets/repo-assets/educational/programming/nerdlyy-edu-prog-recursion-stack.svg';
import truthTable from '../assets/repo-assets/educational/programming/nerdlyy-edu-prog-truth-table.svg';
import whileLoop from '../assets/repo-assets/educational/flowcharts/nerdlyy-edu-fc-while-loop.svg';
import functionCall from '../assets/repo-assets/educational/flowcharts/nerdlyy-edu-fc-function-call.svg';

import projectileMotion from '../assets/repo-assets/educational/motion/nerdlyy-edu-mot-projectile.svg';
import freeFall from '../assets/repo-assets/educational/motion/nerdlyy-edu-mot-free-fall-strobe.svg';
import pendulum from '../assets/repo-assets/educational/motion/nerdlyy-edu-mot-pendulum.svg';
import velocityTime from '../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-velocity-time.svg';
import vectorComponents from '../assets/repo-assets/educational/vectors/nerdlyy-edu-vec-components.svg';
import waveAnatomy from '../assets/repo-assets/educational/physics/nerdlyy-edu-phys-wave-anatomy.svg';
import waveInterference from '../assets/repo-assets/educational/physics/nerdlyy-edu-phys-wave-interference.svg';
import ohmsLaw from '../assets/repo-assets/educational/physics/nerdlyy-edu-phys-ohms-law-triangle.svg';
import seriesCircuit from '../assets/repo-assets/educational/physics/nerdlyy-edu-phys-circuit-series.svg';
import parallelCircuit from '../assets/repo-assets/educational/physics/nerdlyy-edu-phys-circuit-parallel.svg';

import numberLine from '../assets/repo-assets/educational/math/nerdlyy-edu-math-number-line.svg';
import functionMachine from '../assets/repo-assets/educational/math/nerdlyy-edu-math-function-machine.svg';
import factorTree from '../assets/repo-assets/educational/math/nerdlyy-edu-math-factor-tree.svg';
import longDivision from '../assets/repo-assets/educational/math/nerdlyy-edu-math-long-division.svg';
import multiplicationGrid from '../assets/repo-assets/educational/math/nerdlyy-edu-math-multiplication-grid.svg';
import fractionPie from '../assets/repo-assets/educational/math/nerdlyy-edu-math-fraction-pie-thirds.svg';
import venn2 from '../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-venn-2.svg';
import venn3 from '../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-venn-3.svg';
import scatterGraph from '../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-scatter.svg';
import lineGraph from '../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-line-temperature.svg';
import quadraticFormula from '../assets/repo-assets/educational/equations/nerdlyy-edu-eq-quadratic-formula.svg';
import completingSquare from '../assets/repo-assets/educational/equations/nerdlyy-edu-eq-completing-square.svg';
import quadraticFactoring from '../assets/repo-assets/educational/equations/nerdlyy-edu-eq-quadratic-factoring.svg';
import identityEquation from '../assets/repo-assets/educational/equations/nerdlyy-edu-eq-identity-vs-equation.svg';
import pythagoras from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-pythagoras.svg';
import triangleTypes from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-triangle-types.svg';
import triangleArea from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-area-triangle.svg';
import circleParts from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-circle-parts.svg';
import compassBisector from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-compass-bisector.svg';
import angleSum from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-angle-sum.svg';
import similarTriangles from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-similar-triangles.svg';
import tangentLine from '../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-tangent-line.svg';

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

export const mathsLessonVisuals: Record<string, LessonVisual> = {
  'real-number-system': visual(
    numberLine.src,
    'A number line showing positive and negative values with zero in the centre.',
    'The real line orders every number',
  ),
  'complex-conjugate-modulus': visual(
    scatterGraph.src,
    'A scatter plot on a coordinate grid, the same layout used for the Argand diagram.',
    'Plotting a complex number as a point',
  ),
  'sets-operations': visual(
    venn2.src,
    'Two overlapping circles showing the union and intersection of two sets.',
    'Union and intersection on a two-set Venn diagram',
  ),
  'venn-counting': visual(
    venn3.src,
    'Three overlapping circles used to count elements in combined sets.',
    'Counting regions in a three-set Venn diagram',
  ),
  'relations-functions': visual(
    functionMachine.src,
    'An input value entering a function machine and an output value leaving it.',
    'A function maps each input to one output',
  ),
  'function-types-composition': visual(
    functionMachine.src,
    'A function machine illustrating how an input is transformed into an output.',
    'Composition chains two function machines',
  ),
  'matrix-operations': visual(
    multiplicationGrid.src,
    'A rectangular multiplication grid showing rows and columns.',
    'Rows and columns combine in matrix multiplication',
  ),
  'quadratic-solutions': visual(
    quadraticFormula.src,
    'The quadratic formula beside the graph of a parabola.',
    'The quadratic formula and its parabola',
  ),
  'discriminant-roots': visual(
    quadraticFormula.src,
    'The quadratic formula, whose discriminant decides how many real roots exist.',
    'The discriminant controls the number of roots',
  ),
  'roots-relations': visual(
    quadraticFactoring.src,
    'A quadratic expression rewritten as a product of two linear factors.',
    'Roots appear as factors of the quadratic',
  ),
  'completing-square': visual(
    completingSquare.src,
    'A quadratic rewritten by completing the square.',
    'Completing the square reveals the vertex',
  ),
  'synthetic-division': visual(
    longDivision.src,
    'A long-division layout for dividing polynomials.',
    'Polynomial division follows the long-division pattern',
  ),
  'reducible-equations': visual(
    quadraticFactoring.src,
    'A quadratic equation factored into two linear expressions.',
    'Reducing a polynomial equation to linear factors',
  ),
  'partial-fractions-intro': visual(
    factorTree.src,
    'A factor tree breaking a number into its prime factors.',
    'Factoring the denominator is the first step',
  ),
  'distinct-linear-factors': visual(
    factorTree.src,
    'A factor tree separating a whole into distinct factors.',
    'Each distinct factor gets its own fraction',
  ),
  'repeated-linear-factors': visual(
    factorTree.src,
    'A factor tree showing repeated factors in a product.',
    'Repeated factors need one term per power',
  ),
  'improper-fractions': visual(
    longDivision.src,
    'A long-division layout used to separate a quotient from a remainder.',
    'Divide first, then decompose the remainder',
  ),
  'arithmetic-progression': visual(
    lineGraph.src,
    'A line graph rising by a constant amount at each step.',
    'An arithmetic sequence has a constant difference',
  ),
  'geometric-progression': visual(
    lineGraph.src,
    'A line graph whose values grow by a constant ratio.',
    'A geometric sequence has a constant ratio',
  ),
  'counting-principle': visual(
    multiplicationGrid.src,
    'A multiplication grid counting combinations row by row.',
    'The multiplication principle counts choices',
  ),
  'permutations': visual(
    multiplicationGrid.src,
    'A grid of ordered arrangements.',
    'Order matters in a permutation',
  ),
  'combinations': visual(
    multiplicationGrid.src,
    'A grid of selections where order does not matter.',
    'Order does not matter in a combination',
  ),
  'probability-basics': visual(
    fractionPie.src,
    'A circle divided into equal thirds to represent a probability.',
    'Probability as a fraction of equally likely outcomes',
  ),
  'probability-laws': visual(
    venn2.src,
    'Two overlapping events on a Venn diagram.',
    'The addition law counts the overlap once',
  ),
  'mathematical-induction': visual(
    factorTree.src,
    'A branching factor tree showing a pattern building step by step.',
    'Induction proves the pattern for every step',
  ),
  'binomial-theorem': visual(
    multiplicationGrid.src,
    'A rectangular grid of products used to expand a binomial power.',
    'Binomial coefficients form a symmetric pattern',
  ),
  'angles-radians': visual(
    circleParts.src,
    'A circle labelled with its radius, arc and central angle.',
    'Radians measure angles by arc length',
  ),
  'arc-sector': visual(
    circleParts.src,
    'A sector of a circle with its radius and arc highlighted.',
    'Arc length and sector area use the same angle',
  ),
  'trig-ratios': visual(
    pythagoras.src,
    'A right triangle with squares drawn on all three sides.',
    'Right-triangle ratios follow Pythagoras',
  ),
  'quadrants-signs': visual(
    angleSum.src,
    'Angles marked around a point on a straight line.',
    'Reference angles locate the quadrant',
  ),
  'exact-values': visual(
    triangleTypes.src,
    'Different triangle types with their angles marked.',
    'Standard triangles give exact trigonometric values',
  ),
  'fundamental-identities': visual(
    identityEquation.src,
    'A comparison between an identity and an equation.',
    'An identity holds for every angle',
  ),
  'proving-identities': visual(
    identityEquation.src,
    'A comparison between an identity and an equation.',
    'Proving an identity transforms one side into the other',
  ),
  'sum-difference': visual(
    identityEquation.src,
    'An identity card showing two equivalent expressions.',
    'Compound-angle formulas combine two angles',
  ),
  'double-half-angle': visual(
    identityEquation.src,
    'An identity card showing equivalent trigonometric forms.',
    'Double-angle formulas relate x and 2x',
  ),
  'product-sum': visual(
    identityEquation.src,
    'An identity card showing two equivalent trigonometric expressions.',
    'Products can be rewritten as sums',
  ),
  'domain-range-period': visual(
    lineGraph.src,
    'A repeating line graph with a marked period.',
    'A periodic graph repeats at fixed intervals',
  ),
  'sine-cosine-graphs': visual(
    lineGraph.src,
    'A smooth wave rising and falling between fixed values.',
    'Sine and cosine trace a repeating wave',
  ),
  'tangent-graph': visual(
    tangentLine.src,
    'A tangent line touching a curve at a single point.',
    'Tangent branches are separated by asymptotes',
  ),
  'graph-transformations': visual(
    lineGraph.src,
    'A line graph shifted and stretched on a coordinate grid.',
    'Amplitude, period and shift transform the wave',
  ),
  'reciprocal-graphs': visual(
    lineGraph.src,
    'A graph with separate branches approaching a vertical asymptote.',
    'Reciprocal functions break at their asymptotes',
  ),
  'law-of-sines': visual(
    triangleTypes.src,
    'A triangle with all three sides and angles labelled.',
    'The sine rule pairs each side with its opposite angle',
  ),
  'law-of-cosines': visual(
    triangleTypes.src,
    'A triangle with all three sides and angles labelled.',
    'The cosine rule extends Pythagoras to any angle',
  ),
  'solving-triangles': visual(
    similarTriangles.src,
    'Two similar triangles with matching angles and proportional sides.',
    'Choosing the right rule solves the triangle',
  ),
  'triangle-area': visual(
    triangleArea.src,
    'A triangle with its base and perpendicular height marked.',
    'Area from two sides and the included angle',
  ),
  'bearings-heights': visual(
    compassBisector.src,
    'A compass construction showing a direction and angle.',
    'Bearings are measured clockwise from north',
  ),
  'inverse-functions': visual(
    functionMachine.src,
    'A function machine run in reverse to recover the input.',
    'An inverse function reverses the mapping',
  ),
  'inverse-sine-cosine': visual(
    scatterGraph.src,
    'A scatter plot on a coordinate grid.',
    'Inverse trigonometric graphs reflect the restricted arcs',
  ),
  'inverse-tangent': visual(
    tangentLine.src,
    'A tangent line approaching a horizontal asymptote.',
    'Inverse tangent approaches its horizontal asymptotes',
  ),
  'principal-values': visual(
    scatterGraph.src,
    'A scatter plot on a coordinate grid.',
    'The principal value is the point inside the restricted range',
  ),
  'inverse-identities': visual(
    identityEquation.src,
    'An identity card showing two equivalent expressions.',
    'Inverse identities hold on their stated domains',
  ),
  'trig-equations': visual(
    identityEquation.src,
    'A comparison between an identity and an equation.',
    'An equation selects particular angles',
  ),
  'general-solutions': visual(
    lineGraph.src,
    'A repeating line graph with several solutions marked.',
    'General solutions repeat with the period',
  ),
  'tangent-equations': visual(
    tangentLine.src,
    'A tangent line touching a curve repeatedly.',
    'Tangent solutions repeat every 180 degrees',
  ),
  'quadratic-trig-equations': visual(
    quadraticFormula.src,
    'The quadratic formula beside a parabola.',
    'Solve the quadratic, then solve each ratio',
  ),
  'multiple-angle-equations': visual(
    lineGraph.src,
    'A compressed wave with several cycles in the same interval.',
    'A multiple angle fits more solutions into one interval',
  ),
};
