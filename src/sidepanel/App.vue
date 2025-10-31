<script setup>
import HaloDock from "./HaloDock.vue";
import { useHalo } from "./hooks/useHalo.js";

const halo = useHalo();
</script>

<template>
  <HaloDock :halo="halo" />
</template>
