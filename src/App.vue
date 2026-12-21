<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { MathfieldElement } from 'mathlive'
import 'mathlive/fonts.css'
import { formatResult } from './formatResult'
import { parseEquation } from './math/converter'
import { solve } from './math/solve'

// null stops MathLive from fetching its own copies: fonts.css already loads the fonts, and no sounds are wanted.
MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null

const field = useTemplateRef<MathfieldElement>('field')
const answers = ref<string[]>([])
const error = ref('')

function submit() {
  answers.value = []
  error.value = ''
  try {
    answers.value = formatResult(solve(parseEquation(field.value?.getValue('ascii-math') ?? '')))
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
}
</script>

<template>
  <main>
    <h1>Polynomial Solver</h1>
    <form @submit.prevent="submit">
      <math-field
        ref="field"
        aria-label="Equation"
        @keydown.enter.prevent="submit"
      />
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

<style scoped>
math-field {
  display: block;
  max-width: 30rem;
  margin-bottom: 0.5rem;
  font-size: 1.5rem;
}
</style>
