import type { Chapter } from '$lib';

type ChapterMetadata = { title: string; part: Chapter };
export type ChapterSummary = { meta: ChapterMetadata; path: string };

export const fetchMarkdownPosts = async (): Promise<ChapterSummary[]> => {
	const allChapterFiles = import.meta.glob<{ metadata: ChapterMetadata }>(
		'/src/routes/chapters/*.md'
	);
	const chapters = await Promise.all(
		Object.entries(allChapterFiles)
			.filter((path) => {
				return !path[0].includes('00-introduction.md');
			})
			.map(async ([path, resolver]) => {
				const { metadata } = await resolver();
				const postPath = path.slice(path.lastIndexOf('/') + 1, -'.md'.length);

				return {
					meta: metadata,
					path: postPath
				};
			})
	);

	return chapters.sort((a, b) => {
		return a.path.localeCompare(b.path);
	});
};
