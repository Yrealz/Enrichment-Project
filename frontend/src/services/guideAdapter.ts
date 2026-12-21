import type {
  PanduanPageData,
  Topic1Data,
  Topic2Data,
  Topic3Data,
} from '../types/panduanPage.types';

import type {
  GuidePageResponse,
  GuideTopic,
  GuideBlock,
  GuideSource,
} from '../types/panduan.types';

function getTopic(
  guide: GuidePageResponse,
  slug: GuideTopic['slug']
): GuideTopic | undefined {
  return guide.topics.find(
    (topic) => topic.slug === slug
  );
}

function mergeBlockContent(
  topic?: GuideTopic
): Record<string, unknown> {
  if (!topic) return {};

  return [...(topic.blocks ?? [])]
    .sort((a, b) => a.position - b.position)
    .reduce<Record<string, unknown>>(
      (result, block) => ({
        ...result,
        ...(block.content ?? {}),
      }),
      {}
    );
}

function getSources(topic?: GuideTopic) {
  return [...(topic?.sources ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((source) => ({
      text: source.text,
      href: source.url ?? '',
    }));
}

export function guideToLegacyData(
  guide: GuidePageResponse,
  fallback: PanduanPageData
): PanduanPageData {
  const proses = getTopic(guide, 'proses');
  const aturan = getTopic(guide, 'aturan');
  const cfa = getTopic(guide, 'cfa');

  const prosesContent = mergeBlockContent(proses);
  const aturanContent = mergeBlockContent(aturan);
  const cfaContent = mergeBlockContent(cfa);

  const prosesSources = getSources(proses);
  const aturanSources = getSources(aturan);
  const cfaSources = getSources(cfa);

  return {
    ...fallback,

    pageTitle: guide.title || fallback.pageTitle,
    pageSubtitle: guide.subtitle || fallback.pageSubtitle,

    breadcrumbHome:
      guide.display_settings?.breadcrumbHome ??
      fallback.breadcrumbHome,

    breadcrumbCurrent:
      guide.display_settings?.breadcrumbCurrent ??
      fallback.breadcrumbCurrent,

    sidebarHeading:
      guide.display_settings?.sidebarHeading ??
      fallback.sidebarHeading,

    footerNote:
      guide.display_settings?.footerNote ??
      fallback.footerNote,

    topics: fallback.topics.map((item) => {
      const topic = guide.topics.find(
        (candidate) => candidate.slug === item.id
      );

      return topic
        ? {
            ...item,
            number: topic.number,
            title: topic.title,
            subtitle: topic.subtitle,
            badge: topic.badge ?? undefined,
          }
        : item;
    }),

    topic1: {
      ...fallback.topic1,
      ...prosesContent,
      source: prosesSources
        .map((source) => source.text)
        .join('\n'),
    } as PanduanPageData['topic1'],

    topic2: {
      ...fallback.topic2,
      ...aturanContent,
      source: aturanSources
        .map((source) => source.text)
        .join('\n'),
    } as PanduanPageData['topic2'],

    topic3: {
      ...fallback.topic3,
      ...cfaContent,
      sources: cfaSources.length
        ? cfaSources
        : fallback.topic3.sources,
    } as PanduanPageData['topic3'],
  };
}

function updateTopicBlocks(
  originalBlocks: GuideBlock[],
  content: Topic1Data | Topic2Data | Topic3Data
): GuideBlock[] {
  const blocks = [...(originalBlocks ?? [])];

  const customIndex = blocks.findIndex(
    (block) => block.block_type === 'custom'
  );

  if (customIndex >= 0) {
    const originalBlock = blocks[customIndex];

    blocks[customIndex] = {
      ...originalBlock,
      content: {
        ...(originalBlock.content ?? {}),
        ...content,
      },
    };
  } else {
    blocks.push({
      block_type: 'custom',
      title: content.title,
      content: { ...content },
      position: 0,
      is_published: true,
    } as GuideBlock);
  }

  return blocks;
}

function updateTextSources(
  originalSources: GuideSource[],
  sourceText: string
): GuideSource[] {
  const lines = sourceText
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);

  return lines.map((text, index) => {
    const original = originalSources[index];

    return {
      ...(original?.source_id
        ? { source_id: original.source_id }
        : {}),
      text,
      url: original?.url ?? "",
      position: index,
    } 
  });
}

function updateCfaSources(
  originalSources: GuideSource[],
  editedSources: Topic3Data['sources']
): GuideSource[] {
  return editedSources.map((source, index) => {
    const original = originalSources[index];

    return {
      ...(original?.source_id
        ? { source_id: original.source_id }
        : {}),
      text: source.text,
      url: source.href || original?.url || "",
      position: index,
    } as GuideSource;
  });
}

export function legacyDataToGuide(
  data: PanduanPageData,
  originalGuide: GuidePageResponse
): GuidePageResponse {
  const editedTopics = {
    proses: data.topic1,
    aturan: data.topic2,
    cfa: data.topic3,
  };

  const topics: GuideTopic[] = originalGuide.topics.map(
    (originalTopic) => {
      const slug = originalTopic.slug;

      if (slug === 'proses') {
        const edited = editedTopics.proses;

        return {
          ...originalTopic,
          number:
            data.topics.find((item) => item.id === slug)?.number ??
            originalTopic.number,
          title: edited.title,
          subtitle:
            data.topics.find((item) => item.id === slug)?.subtitle ??
            originalTopic.subtitle,
          blocks: updateTopicBlocks(
            originalTopic.blocks,
            edited
          ),
          sources: updateTextSources(
            originalTopic.sources,
            edited.source
          ),

          display_settings: {
            breadcrumbHome: data.breadcrumbHome,
            breadcrumbCurrent: data.breadcrumbCurrent,
            sidebarHeading: data.sidebarHeading,
            footerNote: data.footerNote,
          }
        };
      }

      if (slug === 'aturan') {
        const edited = editedTopics.aturan;

        return {
          ...originalTopic,
          number:
            data.topics.find((item) => item.id === slug)?.number ??
            originalTopic.number,
          title: edited.title,
          subtitle:
            data.topics.find((item) => item.id === slug)?.subtitle ??
            originalTopic.subtitle,
          blocks: updateTopicBlocks(
            originalTopic.blocks,
            edited
          ),
          sources: updateTextSources(
            originalTopic.sources,
            edited.source
          ),
        };
      }

      const edited = editedTopics.cfa;

      return {
        ...originalTopic,
        number:
          data.topics.find((item) => item.id === slug)?.number ??
          originalTopic.number,
        title: edited.title,
        subtitle:
          data.topics.find((item) => item.id === slug)?.subtitle ??
          originalTopic.subtitle,
        badge:
          data.topics.find((item) => item.id === slug)?.badge ??
          originalTopic.badge,
        blocks: updateTopicBlocks(
          originalTopic.blocks,
          edited
        ),
        sources: updateCfaSources(
          originalTopic.sources,
          edited.sources
        ),
      };
    }
  );

  return {
    ...originalGuide,
    title: data.pageTitle,
    subtitle: data.pageSubtitle,
    display_settings:{
      ...(originalGuide.display_settings ?? {}),
      breadcrumbHome: data.breadcrumbHome,

      breadcrumbCurrent: data.breadcrumbCurrent,

      sidebarHeading: data.sidebarHeading,

      footerNote: data.footerNote,
    },
    topics,
  };
}