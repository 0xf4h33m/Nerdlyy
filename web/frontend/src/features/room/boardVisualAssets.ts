import arrayIndex from '../../assets/repo-assets/educational/programming/nerdlyy-edu-prog-array-index.svg';
import binarySearch from '../../assets/repo-assets/educational/programming/nerdlyy-edu-prog-binary-search.svg';
import mergeSort from '../../assets/repo-assets/educational/programming/nerdlyy-edu-prog-merge-sort.svg';
import recursionStack from '../../assets/repo-assets/educational/programming/nerdlyy-edu-prog-recursion-stack.svg';
import truthTable from '../../assets/repo-assets/educational/programming/nerdlyy-edu-prog-truth-table.svg';
import variableBox from '../../assets/repo-assets/educational/programming/nerdlyy-edu-prog-variable-box.svg';
import ifElse from '../../assets/repo-assets/educational/flowcharts/nerdlyy-edu-fc-if-else.svg';
import forLoop from '../../assets/repo-assets/educational/flowcharts/nerdlyy-edu-fc-for-loop.svg';
import whileLoop from '../../assets/repo-assets/educational/flowcharts/nerdlyy-edu-fc-while-loop.svg';
import functionCall from '../../assets/repo-assets/educational/flowcharts/nerdlyy-edu-fc-function-call.svg';
import projectile from '../../assets/repo-assets/educational/motion/nerdlyy-edu-mot-projectile.svg';
import freeFall from '../../assets/repo-assets/educational/motion/nerdlyy-edu-mot-free-fall-strobe.svg';
import pendulum from '../../assets/repo-assets/educational/motion/nerdlyy-edu-mot-pendulum.svg';
import velocityTime from '../../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-velocity-time.svg';
import venn2 from '../../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-venn-2.svg';
import venn3 from '../../assets/repo-assets/educational/graphs/nerdlyy-edu-graph-venn-3.svg';
import numberLine from '../../assets/repo-assets/educational/math/nerdlyy-edu-math-number-line.svg';
import functionMachine from '../../assets/repo-assets/educational/math/nerdlyy-edu-math-function-machine.svg';
import factorTree from '../../assets/repo-assets/educational/math/nerdlyy-edu-math-factor-tree.svg';
import longDivision from '../../assets/repo-assets/educational/math/nerdlyy-edu-math-long-division.svg';
import multiplicationGrid from '../../assets/repo-assets/educational/math/nerdlyy-edu-math-multiplication-grid.svg';
import fractionPie from '../../assets/repo-assets/educational/math/nerdlyy-edu-math-fraction-pie-thirds.svg';
import quadraticFormula from '../../assets/repo-assets/educational/equations/nerdlyy-edu-eq-quadratic-formula.svg';
import completingSquare from '../../assets/repo-assets/educational/equations/nerdlyy-edu-eq-completing-square.svg';
import quadraticFactoring from '../../assets/repo-assets/educational/equations/nerdlyy-edu-eq-quadratic-factoring.svg';
import pythagoras from '../../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-pythagoras.svg';
import triangleTypes from '../../assets/repo-assets/educational/geometry/nerdlyy-edu-geo-triangle-types.svg';
import waveAnatomy from '../../assets/repo-assets/educational/physics/nerdlyy-edu-phys-wave-anatomy.svg';
import waveInterference from '../../assets/repo-assets/educational/physics/nerdlyy-edu-phys-wave-interference.svg';
import ohmsLaw from '../../assets/repo-assets/educational/physics/nerdlyy-edu-phys-ohms-law-triangle.svg';
import seriesCircuit from '../../assets/repo-assets/educational/physics/nerdlyy-edu-phys-circuit-series.svg';
import parallelCircuit from '../../assets/repo-assets/educational/physics/nerdlyy-edu-phys-circuit-parallel.svg';
import vectorComponents from '../../assets/repo-assets/educational/vectors/nerdlyy-edu-vec-components.svg';

const approvedBoardVisualAssets: Record<string, string> = {
  'edu-prog-array-index': arrayIndex.src,
  'edu-prog-binary-search': binarySearch.src,
  'edu-prog-merge-sort': mergeSort.src,
  'edu-prog-recursion-stack': recursionStack.src,
  'edu-prog-truth-table': truthTable.src,
  'edu-prog-variable-box': variableBox.src,
  'edu-fc-if-else': ifElse.src,
  'edu-fc-for-loop': forLoop.src,
  'edu-fc-while-loop': whileLoop.src,
  'edu-fc-function-call': functionCall.src,
  'edu-mot-projectile': projectile.src,
  'edu-mot-free-fall-strobe': freeFall.src,
  'edu-mot-pendulum': pendulum.src,
  'edu-graph-velocity-time': velocityTime.src,
  'edu-graph-venn-2': venn2.src,
  'edu-graph-venn-3': venn3.src,
  'edu-math-number-line': numberLine.src,
  'edu-math-function-machine': functionMachine.src,
  'edu-math-factor-tree': factorTree.src,
  'edu-math-long-division': longDivision.src,
  'edu-math-multiplication-grid': multiplicationGrid.src,
  'edu-math-fraction-pie-thirds': fractionPie.src,
  'edu-eq-quadratic-formula': quadraticFormula.src,
  'edu-eq-completing-square': completingSquare.src,
  'edu-eq-quadratic-factoring': quadraticFactoring.src,
  'edu-geo-pythagoras': pythagoras.src,
  'edu-geo-triangle-types': triangleTypes.src,
  'edu-phys-wave-anatomy': waveAnatomy.src,
  'edu-phys-wave-interference': waveInterference.src,
  'edu-phys-ohms-law-triangle': ohmsLaw.src,
  'edu-phys-circuit-series': seriesCircuit.src,
  'edu-phys-circuit-parallel': parallelCircuit.src,
  'edu-vec-components': vectorComponents.src,
};

export function resolveBoardVisualAsset(assetId: string): string | undefined {
  return approvedBoardVisualAssets[assetId];
}
