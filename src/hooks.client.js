import {startServices} from '#scripts/serviceCoordinator.svelte.js';

export async function init() {
  startServices();
}