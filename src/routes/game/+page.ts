import { redirect } from '@sveltejs/kit';
import { base } from '$app/paths';
import type { PageLoad } from './$types';

// The crossword lived here in Project 1, so old links still work.
export const load: PageLoad = () => {
  redirect(308, `${base}/crossword/`);
};
