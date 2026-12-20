import type { Root, SolveResult } from './math/solve'

// One line of text per answer.
export function formatResult(result: SolveResult): string[] {
  switch (result.kind) {
    case 'roots': return result.roots.map(root => formatRoot(result.variable, root))
    case 'everyNumber': return ['Every number is a solution']
    case 'noSolution': return ['No solution']
    case 'unsupported': return [result.reason]
  }
}

function formatRoot(variable: string, root: Root): string {
  switch (root.kind) {
    case 'fraction': return `${variable} = ${root.value}`
    case 'decimal': return `${variable} ≈ ${Number(root.value.toPrecision(10))}`
  }
}
