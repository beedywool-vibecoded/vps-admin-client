// The phone layout (bottom bar, one column), for the few components that change what they show
// on a phone rather than only how it is laid out (CSS does the rest at the same 760 px).
import { ref } from 'vue';

const query = typeof window !== 'undefined' ? window.matchMedia('(max-width: 760px)') : null;
export const phone = ref(query?.matches ?? false);
query?.addEventListener('change', (e) => (phone.value = e.matches));
