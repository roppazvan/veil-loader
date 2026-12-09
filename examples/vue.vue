<!--
  Vue 3. In vite.config.js tell the compiler the tag is a custom element:

    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'veil-loader' } } })
-->
<script setup>
import 'veil-loader';

defineProps({ src: { type: String, default: null }, alt: { type: String, default: '' } });
defineEmits(['revealed']);
</script>

<template>
  <veil-loader :phase="src ? 'done' : 'loading'" @veil-revealed="$emit('revealed')">
    <img :src="src || undefined" :alt="alt">
  </veil-loader>
</template>
