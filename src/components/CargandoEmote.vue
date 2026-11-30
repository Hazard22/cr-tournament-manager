<script setup>
defineProps({
  texto: {
    type: String,
    default: 'Cargando...'
  }
});

const EMOTES = [
  '/images/gifs/emotes/1649267412_260162_gif-url.gif',
  '/images/gifs/emotes/200w.gif',
  '/images/gifs/emotes/85bb92ddef7994a947f303564815f3ab.gif',
  '/images/gifs/emotes/9d772245853f9b0e013181845ebb2c1a.gif',
  '/images/gifs/emotes/a4d3ce7ff09e24bbc4cf265686e9becc.gif',
  '/images/gifs/emotes/b62f87da29cb11eaacfba2142b53aa8d.gif',
  '/images/gifs/emotes/source.gif'
];

const emoteSrc = EMOTES[Math.floor(Math.random() * EMOTES.length)];
</script>

<template>
  <div class="flex flex-col items-center justify-center py-16 px-4 text-center select-none">
    <img
      :src="emoteSrc"
      alt="Cargando"
      class="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]"
    >
    <p v-if="texto" class="sc-title text-xs sm:text-sm text-blue-200/90 mt-3 tracking-wide">
      {{ texto }}
    </p>
  </div>
</template>
