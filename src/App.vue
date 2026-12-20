<script setup lang="ts">
import { ref } from 'vue'
import { formatResult } from './formatResult'
import { parseEquation } from './math/converter'
import { solve } from './math/solve'

const equation = ref('')
const answers = ref<string[]>([])
const error = ref('')

function submit() {
  answers.value = []
  error.value = ''
  try {
    answers.value = formatResult(solve(parseEquation(equation.value)))
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
}
</script>

<template>
  <main>
    <h1>Polynomial Solver</h1>
    <form @submit.prevent="submit">
      <label for="equation">Equation</label>
      <input
        id="equation"
        v-model="equation"
        placeholder="x^2 = 4"
        autocomplete="off"
      >
      <button type="submit">
        Solve
      </button>
    </form>
    <ul
      v-if="answers.length"
      aria-live="polite"
    >
      <li
        v-for="(answer, index) in answers"
        :key="index"
      >
        {{ answer }}
      </li>
    </ul>
    <p
      v-if="error"
      role="alert"
    >
      {{ error }}
    </p>
  </main>
</template>
